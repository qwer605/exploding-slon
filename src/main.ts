import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { MAX_PLAYERS, MIN_PLAYERS } from '../shared/room';
import { RoomClient } from './room-client';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
class App {
  readonly room = inject(RoomClient);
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
  readonly canStart = computed(() => {
    const state = this.room.state();
    return Boolean(state && state.you === state.host && state.players.length >= MIN_PLAYERS &&
      state.players.every((player) => player.online) && this.canAct());
  });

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
