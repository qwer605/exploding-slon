import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { CARD_TYPES, isActionCard } from '../shared/game';
import type { ActionCard, Card, GameAction, GameView } from '../shared/game';
import type { RoomView } from '../shared/room';
import { gameCopy } from './game-copy';
import { translations } from './translations';
import type { Language } from './translations';

@Component({
  selector: 'app-game-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './game-table.html',
  styleUrl: './game-table.css',
})
export class GameTable {
  readonly room = input.required<RoomView>();
  readonly game = input.required<GameView>();
  readonly language = input.required<Language>();
  readonly enabled = input.required<boolean>();
  readonly command = output<GameAction>();
  readonly copy = computed(() => gameCopy[this.language()]);
  readonly text = computed(() => translations[this.language()]);
  readonly active = computed(() => this.enabled() && this.room().turn === this.room().you && !this.game().waitingForScout);
  readonly selected = signal<{ card: Card; fromHand: boolean } | null>(null);
  readonly target = signal<string | null>(null);
  readonly isActionCard = isActionCard;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('cardDialog');

  readonly hand = computed(() => {
    const cards = this.game().hand;
    return CARD_TYPES.flatMap((card) => {
      const count = cards.filter((held) => held === card).length;
      return count ? [{ card, count }] : [];
    });
  });

  readonly tradeTargets = computed(() => {
    const room = this.room();
    if (this.game().hand.length < 2) return [];
    return room.players.filter((seat) => seat.id !== room.you && !seat.eliminated && seat.handCount);
  });

  readonly lastAction = computed(() => {
    const notice = this.game().notice;
    const words = this.copy();
    if (notice.type === 'dealt') return words.dealt;
    const player = this.playerName(notice.player);
    if (notice.type === 'played') {
      return notice.target ? words.traded(player, this.playerName(notice.target)) : words.played(player, words.cards[notice.card].name);
    }
    return words[notice.type](player);
  });

  playerName(id: string): string {
    return this.text().player(this.room().players.findIndex((player) => player.id === id) + 1);
  }

  openCard(card: Card, fromHand: boolean): void {
    this.selected.set({ card, fromHand });
    this.target.set(null);
    this.dialog().nativeElement.showModal();
  }

  closeCard(): void {
    this.dialog().nativeElement.close();
  }

  play(card: ActionCard): void {
    const target = this.target();
    if (!this.active() || (card === 'trade' && !target)) return;
    this.command.emit({ type: 'play', card, target: target ?? undefined });
    this.closeCard();
  }
}
