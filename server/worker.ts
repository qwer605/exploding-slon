import { DurableObject } from 'cloudflare:workers';
import { isActionCard } from '../shared/game';
import { isRoomKey, MAX_PLAYERS, MIN_PLAYERS, ROOM_PROTOCOL } from '../shared/room';
import type { RoomAction, RoomError, RoomEvent } from '../shared/room';
import { activePlayer, applyAction, createGame, gameView } from './game';
import type { GameState } from './game';

interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  WEB_ORIGIN: string;
}

interface Seat {
  id: string;
  token: string;
}

interface RoomState {
  players: Seat[];
  turnNumber: number;
  revision: number;
  game?: GameState;
}

const roomPath = /^\/rooms\/([^/]+)\/(create|join|socket)$/;
const roomLifetime = 24 * 60 * 60 * 1000;

function roomError(error: RoomError, status: number): Response {
  return Response.json({ error }, { status });
}

function parseAction(message: string | ArrayBuffer): RoomAction | undefined {
  if (typeof message !== 'string' || message.length > 250) return;

  try {
    const data = JSON.parse(message) as {
      type?: unknown; revision?: unknown; card?: unknown; target?: unknown; index?: unknown;
    } | null;
    if (!data || typeof data.revision !== 'number' || !Number.isSafeInteger(data.revision)) return;

    const { type, revision, card, target, index } = data;
    switch (type) {
      case 'start':
      case 'rematch':
      case 'draw':
      case 'keep':
        return { type, revision };
      case 'play':
        if (isActionCard(card) && (target === undefined || isRoomKey(target))) return { type, revision, card, target };
        return;
      case 'bury':
        if (index === 0 || index === 1) return { type, revision, index };
        return;
    }
  } catch {
    return;
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const route = roomPath.exec(new URL(request.url).pathname);
    if (!route || !isRoomKey(route[1])) return roomError('missing', 404);
    if (request.headers.get('Origin') !== env.WEB_ORIGIN) return new Response(null, { status: 403 });

    const cors = {
      'Access-Control-Allow-Origin': env.WEB_ORIGIN,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const response = await env.ROOMS.getByName(route[1]).fetch(request);
    if (response.status === 101) return response;

    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
    return new Response(response.body, { status: response.status, headers });
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  override async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path.endsWith('/socket')) return this.openSocket(request);
    if (request.method !== 'POST') return roomError('invalid', 405);

    const body = await request.json<{ token?: unknown } | null>().catch(() => null);
    if (!isRoomKey(body?.token)) return roomError('invalid', 400);

    const create = path.endsWith('/create');
    const room = this.readRoom();
    if (!room && !create) return roomError('missing', 404);

    const state = room ?? { players: [], turnNumber: 0, revision: 0 };
    if (state.players.some((seat) => seat.token === body.token)) return new Response(null, { status: 204 });
    if (state.turnNumber || (room && create)) return roomError('started', 409);
    if (state.players.length >= MAX_PLAYERS) return roomError('full', 409);

    state.players.push({ id: crypto.randomUUID(), token: body.token });
    state.revision++;
    this.ctx.storage.kv.put('room', state);
    await this.ctx.storage.setAlarm(Date.now() + roomLifetime);
    this.broadcast();
    return new Response(null, { status: 204 });
  }

  private openSocket(request: Request): Response {
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response(null, { status: 426 });
    }

    const [protocol, session] = request.headers.get('Sec-WebSocket-Protocol')?.split(',').map((part) => part.trim()) ?? [];
    const token = session?.startsWith('session.') ? session.slice('session.'.length) : undefined;
    const room = this.readRoom();
    const player = room?.players.find((seat) => seat.token === token);
    if (protocol !== ROOM_PROTOCOL || !player) return new Response(null, { status: 401 });

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(player.id);
    this.broadcast();
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': ROOM_PROTOCOL },
    });
  }

  override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const action = parseAction(message);
    const room = this.readRoom();
    const player = socket.deserializeAttachment() as string;
    const error = !action || !room ? 'invalid' : this.applyRoomAction(action, room, player);
    if (error || !room) {
      socket.send(JSON.stringify({ type: 'error', error: error ?? 'missing' } satisfies RoomEvent));
      if (error === 'stale') this.broadcast();
      return;
    }

    room.revision++;
    this.ctx.storage.kv.put('room', room);
    await this.ctx.storage.setAlarm(Date.now() + roomLifetime);
    this.broadcast();
  }

  private applyRoomAction(action: RoomAction, room: RoomState, player: string): RoomError | undefined {
    if (action.revision !== room.revision) return 'stale';
    if (action.type !== 'start' && action.type !== 'rematch') {
      return room.game ? applyAction(room.game, player, action) : 'notReady';
    }

    if (room.players[0].id !== player) return 'notHost';
    if (action.type === 'start' && room.game) return 'started';
    if (action.type === 'rematch' && !room.game?.winner) return 'notReady';
    const online = this.onlinePlayers();
    if (room.players.length < MIN_PLAYERS || room.players.some((seat) => !online.has(seat.id))) return 'notReady';

    const startingIndex = action.type === 'rematch' && room.game
      ? (room.game.turnIndex + 1) % room.players.length : 0;
    room.game = createGame(room.players.map(({ id }) => id), startingIndex);
    room.turnNumber = 1;
  }

  private readRoom(): RoomState | undefined {
    const room = this.ctx.storage.kv.get<RoomState>('room');
    if (room && room.turnNumber && !room.game) {
      room.game = createGame(room.players.map(({ id }) => id), (room.turnNumber - 1) % room.players.length);
      room.revision++;
      this.ctx.storage.kv.put('room', room);
    }
    return room;
  }

  override webSocketClose(socket: WebSocket): void {
    this.broadcast(socket);
  }

  override webSocketError(socket: WebSocket): void {
    this.broadcast(socket);
  }

  override async alarm(): Promise<void> {
    if (this.onlinePlayers().size) {
      await this.ctx.storage.setAlarm(Date.now() + roomLifetime);
      return;
    }
    await this.ctx.storage.deleteAll();
  }

  private openSockets(exclude?: WebSocket): WebSocket[] {
    return this.ctx.getWebSockets().filter((socket) => socket !== exclude && socket.readyState === WebSocket.OPEN);
  }

  private onlinePlayers(sockets = this.openSockets()): Set<string> {
    return new Set(sockets.map((socket) => socket.deserializeAttachment() as string));
  }

  private broadcast(exclude?: WebSocket): void {
    const room = this.readRoom();
    if (!room) return;

    const sockets = this.openSockets(exclude);
    const online = this.onlinePlayers(sockets);
    const game = room.game;
    const players = room.players.map(({ id }) => ({
      id, online: online.has(id), handCount: game?.hands[id].length, eliminated: game?.eliminated.includes(id),
    }));
    for (const socket of sockets) {
      const you = socket.deserializeAttachment() as string;
      const event: RoomEvent = {
        type: 'state',
        room: {
          players,
          you,
          host: players[0].id,
          turn: game ? activePlayer(game) : null,
          turnNumber: game?.turnNumber ?? 0,
          revision: room.revision,
          game: game ? gameView(game, you) : undefined,
        },
      };
      socket.send(JSON.stringify(event));
    }
  }
}
