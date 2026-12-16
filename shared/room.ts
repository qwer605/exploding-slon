import type { GameAction, GameView } from './game';

export const MAX_PLAYERS = 5;
export const MIN_PLAYERS = 2;
export const ROOM_PROTOCOL = 'exploding-slon';

export function isRoomKey(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

export interface PlayerView {
  id: string;
  online: boolean;
  handCount?: number;
  eliminated?: boolean;
}

export interface RoomView {
  players: PlayerView[];
  you: string;
  host: string;
  turn: string | null;
  turnNumber: number;
  revision: number;
  game?: GameView;
}

export type RoomCommand = { type: 'start' } | { type: 'rematch' } | GameAction;
export type RoomAction = RoomCommand & { revision: number };

export type RoomError =
  | 'missing' | 'full' | 'started' | 'invalid' | 'stale' | 'notHost' | 'notReady' | 'notYourTurn'
  | 'blockedCard' | 'resolveScout' | 'gameOver';

export type RoomEvent =
  | { type: 'state'; room: RoomView }
  | { type: 'error'; error: RoomError };
