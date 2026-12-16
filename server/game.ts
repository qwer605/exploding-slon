import type { ActionCard, Card, GameAction, GameNotice, GameView, HandCard } from '../shared/game';
import { isActionCard } from '../shared/game';
import type { RoomError } from '../shared/room';

export interface GameState {
  order: string[];
  hands: Record<string, HandCard[]>;
  deck: Card[];
  discard: Card[];
  eliminated: string[];
  turnIndex: number;
  turnNumber: number;
  drawsLeft: number;
  doubleNext: boolean;
  scouting: boolean;
  winner: string | null;
  notice: GameNotice;
}

const actionCounts: Record<ActionCard, number> = {
  scout: 6, sidestep: 6, drumbeat: 5, carousel: 6, trade: 6, salvage: 6,
};

function randomBelow(limit: number): number {
  const range = 2 ** 32;
  const cutoff = range - range % limit;
  const sample = new Uint32Array(1);
  do crypto.getRandomValues(sample); while (sample[0] >= cutoff);
  return sample[0] % limit;
}

function shuffle<T>(cards: T[]): T[] {
  for (let index = cards.length - 1; index > 0; index--) {
    const other = randomBelow(index + 1);
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return cards;
}

export function createGame(order: string[], startingIndex = 0): GameState {
  const actions = shuffle(Object.entries(actionCounts).flatMap(([card, count]) =>
    Array<ActionCard>(count).fill(card as ActionCard)));
  const hands: Record<string, HandCard[]> = {};
  for (const id of order) hands[id] = ['shelter', ...actions.splice(0, 5)];

  return {
    order, hands,
    deck: shuffle<Card>([...actions, 'shelter', 'shelter', ...Array<Card>(order.length - 1).fill('stampede')]),
    discard: [], eliminated: [], turnIndex: startingIndex, turnNumber: 1,
    drawsLeft: 1, doubleNext: false, scouting: false, winner: null, notice: { type: 'dealt' },
  };
}

export function activePlayer(game: GameState): string | null {
  return game.winner ? null : game.order[game.turnIndex];
}

export function gameView(game: GameState, player: string): GameView {
  return {
    hand: game.hands[player],
    deckCount: game.deck.length,
    discardCount: game.discard.length,
    discardTop: game.discard.at(-1) ?? null,
    drawsLeft: game.drawsLeft,
    doubleNext: game.doubleNext,
    waitingForScout: game.scouting,
    scoutCards: game.scouting && activePlayer(game) === player ? game.deck.slice(0, 2) : [],
    winner: game.winner,
    notice: game.notice,
  };
}

function advance(game: GameState): void {
  do game.turnIndex = (game.turnIndex + 1) % game.order.length;
  while (game.eliminated.includes(game.order[game.turnIndex]));
  game.turnNumber++;
  game.drawsLeft = game.doubleNext ? 2 : 1;
  game.doubleNext = false;
}

function draw(game: GameState, player: string): RoomError | undefined {
  const card = game.deck.shift();
  if (!card) return 'invalid';

  const hand = game.hands[player];
  if (card !== 'stampede') {
    hand.push(card);
    game.notice = { type: 'drawn', player };
  } else {
    const shield = hand.indexOf('shelter');
    if (shield === -1) {
      game.eliminated.push(player);
      game.discard.push(...hand.splice(0), card);
      game.notice = { type: 'eliminated', player };
      if (game.eliminated.length === game.order.length - 1) {
        game.winner = game.order.find((id) => !game.eliminated.includes(id)) ?? null;
        game.drawsLeft = 0;
        game.doubleNext = false;
      } else {
        advance(game);
      }
      return;
    }

    hand.splice(shield, 1);
    game.discard.push('shelter');
    const lowerHalf = Math.ceil(game.deck.length / 2);
    const position = lowerHalf + randomBelow(game.deck.length - lowerHalf + 1);
    game.deck.splice(position, 0, card);
    game.notice = { type: 'sheltered', player };
  }

  if (--game.drawsLeft === 0) advance(game);
}

function play(game: GameState, player: string, card: ActionCard, target?: string): RoomError | undefined {
  const hand = game.hands[player];
  const index = hand.indexOf(card);
  if (index === -1) return 'blockedCard';

  switch (card) {
    case 'scout':
      if (game.deck.length < 2) return 'blockedCard';
      game.scouting = true;
      break;
    case 'sidestep':
      advance(game);
      break;
    case 'drumbeat':
      if (game.doubleNext) return 'blockedCard';
      game.doubleNext = true;
      break;
    case 'carousel':
      if (game.deck.length < 2) return 'blockedCard';
      game.deck.unshift(...shuffle(game.deck.splice(0, 5)));
      break;
    case 'trade': {
      if (!target || target === player || game.eliminated.includes(target) ||
          !game.order.includes(target) || !game.hands[target].length || hand.length < 2) return 'blockedCard';
      const partnerHand = game.hands[target];
      const choice = randomBelow(hand.length - 1);
      const own = choice >= index ? choice + 1 : choice;
      const other = randomBelow(partnerHand.length);
      [hand[own], partnerHand[other]] = [partnerHand[other], hand[own]];
      break;
    }
    case 'salvage': {
      let previous = game.discard.length - 1;
      while (previous >= 0 && (!isActionCard(game.discard[previous]) || game.discard[previous] === 'salvage')) previous--;
      if (previous === -1) return 'blockedCard';
      hand.push(game.discard.splice(previous, 1)[0] as ActionCard);
      break;
    }
  }

  hand.splice(index, 1);
  game.discard.push(card);
  game.notice = { type: 'played', player, card, target: card === 'trade' ? target : undefined };
}

export function applyAction(game: GameState, player: string, action: GameAction): RoomError | undefined {
  if (game.winner) return 'gameOver';
  if (player !== activePlayer(game)) return 'notYourTurn';

  if (game.scouting) {
    if (action.type === 'bury') game.deck.push(game.deck.splice(action.index, 1)[0]);
    else if (action.type !== 'keep') return 'resolveScout';
    game.scouting = false;
    return;
  }

  if (action.type === 'draw') return draw(game, player);
  if (action.type === 'play') return play(game, player, action.card, action.target);
  return 'invalid';
}
