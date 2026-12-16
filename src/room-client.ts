import { Injectable, computed, signal } from '@angular/core';
import { isRoomKey, ROOM_PROTOCOL } from '../shared/room';
import type { RoomAction, RoomCommand, RoomError, RoomEvent, RoomView } from '../shared/room';

declare const ROOM_API_URL: string | undefined;

export type RoomClientError = RoomError | 'serverUnreachable' | 'roomDisconnected';

const storageKey = (roomId: string) => `exploding-slon.room.${roomId}`;

function apiUrl(): string | undefined {
  if (typeof ROOM_API_URL === 'string' && ROOM_API_URL) return ROOM_API_URL;
  if (location.hostname === 'localhost') return 'http://localhost:8787';
}

@Injectable({ providedIn: 'root' })
export class RoomClient {
  readonly api = apiUrl();
  readonly id = signal<string | null>(null);
  readonly state = signal<RoomView | null>(null);
  readonly status = signal<'idle' | 'joining' | 'connecting' | 'connected' | 'reconnecting'>('idle');
  readonly error = signal<RoomClientError | null>(null);
  readonly pendingRevision = signal<number | null>(null);
  readonly busy = computed(() => this.status() !== 'idle' && this.status() !== 'connected');

  private socket?: WebSocket;

  constructor() {
    const id = new URL(location.href).searchParams.get('room');
    if (isRoomKey(id)) {
      this.id.set(id);
      if (this.api && this.savedToken(id)) void this.enter(id, 'join');
    } else if (id !== null) {
      this.error.set('missing');
    }
  }

  create(): void {
    void this.enter(crypto.randomUUID(), 'create');
  }

  join(): void {
    const id = this.id();
    if (id) void this.enter(id, 'join');
  }

  action(command: RoomCommand): void {
    const state = this.state();
    if (!state || this.socket?.readyState !== WebSocket.OPEN || this.pendingRevision() !== null) return;

    this.error.set(null);
    this.pendingRevision.set(state.revision);
    this.socket.send(JSON.stringify({ ...command, revision: state.revision } satisfies RoomAction));
  }

  private async enter(id: string, mode: 'create' | 'join'): Promise<void> {
    if (!this.api || this.busy()) return;

    this.status.set('joining');
    this.error.set(null);
    const token = this.savedToken(id) ?? crypto.randomUUID();

    try {
      localStorage.setItem(storageKey(id), token);
      const response = await fetch(new URL(`/rooms/${id}/${mode}`, this.api), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        const { error } = await response.json() as { error?: RoomError };
        localStorage.removeItem(storageKey(id));
        this.error.set(error ?? 'invalid');
        this.status.set('idle');
        return;
      }

      this.id.set(id);
      const url = new URL(location.href);
      url.searchParams.set('room', id);
      history.replaceState(null, '', url);
      this.status.set('connecting');
      this.connect(id, token);
    } catch {
      this.error.set('serverUnreachable');
      this.status.set('idle');
    }
  }

  private savedToken(id: string): string | null {
    try {
      return localStorage.getItem(storageKey(id));
    } catch {
      return null;
    }
  }

  private connect(id: string, token: string, attempt = 0): void {
    const url = new URL(`/rooms/${id}/socket`, this.api);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(url, [ROOM_PROTOCOL, `session.${token}`]);
    this.socket = socket;
    let lastMessage = Date.now();
    let ready = false;

    const handshake = window.setTimeout(() => socket.close(), 8_000);
    const heartbeat = window.setInterval(() => {
      if (Date.now() - lastMessage > 45_000) socket.close();
      else if (socket.readyState === WebSocket.OPEN) socket.send('ping');
    }, 15_000);

    socket.addEventListener('message', ({ data }) => {
      lastMessage = Date.now();
      if (data === 'pong') return;
      const event = JSON.parse(data) as RoomEvent;
      if (event.type === 'error') {
        this.error.set(event.error);
        this.pendingRevision.set(null);
        return;
      }

      ready = true;
      window.clearTimeout(handshake);
      this.state.set(event.room);
      this.status.set('connected');
      if (this.pendingRevision() !== event.room.revision) this.pendingRevision.set(null);
    });

    socket.addEventListener('close', () => {
      window.clearTimeout(handshake);
      window.clearInterval(heartbeat);
      this.pendingRevision.set(null);
      if (!ready && attempt >= 5) {
        this.status.set('idle');
        this.error.set('roomDisconnected');
        return;
      }

      this.status.set('reconnecting');
      const nextAttempt = ready ? 0 : attempt + 1;
      const delay = Math.min(1_000 * 2 ** nextAttempt, 8_000);
      window.setTimeout(() => this.connect(id, token, nextAttempt), delay);
    });
  }
}
