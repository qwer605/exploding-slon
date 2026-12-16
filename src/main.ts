import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { MAX_PLAYERS, MIN_PLAYERS } from '../shared/room';
import { GameTable } from './game-table';
import { gameCopy } from './game-copy';
import { RoomClient } from './room-client';
import { languages, readLanguage, saveLanguage, translations } from './translations';
import type { Language } from './translations';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameTable],
  templateUrl: './app.html',
})
class App {
  readonly room = inject(RoomClient);
  readonly languages = languages;
  readonly language = signal(readLanguage());
  readonly messages = computed(() => translations[this.language()]);
  readonly gameMessages = computed(() => gameCopy[this.language()]);
  readonly minPlayers = MIN_PLAYERS;
  readonly slots = Array.from({ length: MAX_PLAYERS }, (_, index) => index);
  readonly copied = signal(false);
  readonly invite = computed(() => {
    const url = new URL(document.baseURI);
    const id = this.room.id();
    if (id) url.searchParams.set('room', id);
    return url.href;
  });
  readonly turnPlayerNumber = computed(() => {
    const state = this.room.state();
    return state ? state.players.findIndex((player) => player.id === state.turn) + 1 : 0;
  });
  readonly outOfRound = computed(() => {
    const state = this.room.state();
    return state?.players.some((player) => player.id === state.you && player.eliminated) ?? false;
  });
  readonly canStart = computed(() => {
    const state = this.room.state();
    return Boolean(state && state.you === state.host && state.players.length >= MIN_PLAYERS &&
      state.players.every((player) => player.online) && this.canAct());
  });

  constructor() {
    effect(() => {
      document.documentElement.lang = this.language();
    });
  }

  setLanguage(language: Language): void {
    this.language.set(language);
    saveLanguage(language);
  }

  playerNumber(id: string): number {
    return (this.room.state()?.players.findIndex((player) => player.id === id) ?? -1) + 1;
  }

  canAct(): boolean {
    return this.room.status() === 'connected' && this.room.pendingRevision() === null;
  }

  async copyInvite(input: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(input.value);
      this.copied.set(true);
    } catch {
      input.focus();
      input.select();
    }
  }
}

bootstrapApplication(App).catch((error: unknown) => console.error(error));
