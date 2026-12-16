export const CARD_TYPES = ['stampede', 'shelter', 'scout', 'sidestep', 'drumbeat', 'carousel', 'trade', 'salvage'] as const;
export type Card = (typeof CARD_TYPES)[number];
export type ActionCard = Exclude<Card, 'stampede' | 'shelter'>;
export type HandCard = Exclude<Card, 'stampede'>;

export function isActionCard(value: unknown): value is ActionCard {
  return CARD_TYPES.some((card) => card === value && card !== 'stampede' && card !== 'shelter');
}

export type GameAction =
  | { type: 'draw' | 'keep' }
  | { type: 'bury'; index: 0 | 1 }
  | { type: 'play'; card: ActionCard; target?: string };

export type GameNotice =
  | { type: 'dealt' }
  | { type: 'drawn' | 'sheltered' | 'eliminated'; player: string }
  | { type: 'played'; player: string; card: ActionCard; target?: string };

export interface GameView {
  hand: HandCard[];
  deckCount: number;
  discardCount: number;
  discardTop: Card | null;
  drawsLeft: number;
  doubleNext: boolean;
  waitingForScout: boolean;
  scoutCards: Card[];
  winner: string | null;
  notice: GameNotice;
}
