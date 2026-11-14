import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type TeamChoiceId = 'ghana_stars' | 'kumasi_united';
export type JerseyPresetId =
  | 'green_accra'
  | 'black_stars_white'
  | 'gold_star'
  | 'red_kumasi';

function isValidJerseyPresetId(val: unknown): val is JerseyPresetId {
  return (
    val === 'green_accra' ||
    val === 'black_stars_white' ||
    val === 'gold_star' ||
    val === 'red_kumasi'
  );
}

function getDistinctJerseyId(
  preferred: unknown,
  defaultForTeam: JerseyPresetId,
  takenByOther?: JerseyPresetId | null
): JerseyPresetId {
  const candidate: JerseyPresetId = isValidJerseyPresetId(preferred)
    ? preferred
    : defaultForTeam;
  if (!takenByOther || candidate !== takenByOther) {
    return candidate;
  }
  const order: JerseyPresetId[] = [
    'red_kumasi',
    'green_accra',
    'black_stars_white',
    'gold_star',
  ];
  return order.find((id) => id !== takenByOther) || 'red_kumasi';
}

export interface RoomPlayerInfo {
  playerId: string;
  slot: 'p1' | 'p2';
  name: string;
  teamId: TeamChoiceId;
  jerseyId: JerseyPresetId;
  ready: boolean;
  online: boolean;
  rematchRequested: boolean;
  lastSeenAt: number;
}

export interface RoomSession {
  roomCode: string;
  createdAt: number;
  status: 'lobby' | 'playing' | 'finished';
  matchSeed: number;
  p1: RoomPlayerInfo | null;
  p2: RoomPlayerInfo | null;
  latestSnapshot: unknown | null;
  latestP2Input: unknown | null;
}

interface ConnectedClient {
  ws?: WebSocket;
  sseRes?: express.Response;
  roomCode: string;
  playerId: string;
  slot: 'p1' | 'p2';
}

const rooms = new Map<string, RoomSession>();
const roomClients = new Map<string, Set<ConnectedClient>>();

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return 'WK' + Math.floor(1000 + Math.random() * 9000).toString();
}

function sanitizeRoomState(room: RoomSession) {
  return {
    roomCode: room.roomCode,
    status: room.status,
    matchSeed: room.matchSeed,
    p1: room.p1,
    p2: room.p2,
  };
}

function broadcastToRoom(
  roomCode: string,
  payload: Record<string, unknown>,
  excludePlayerId?: string
) {
  const clients = roomClients.get(roomCode);
  if (!clients) return;
  const serialized = JSON.stringify(payload);
  for (const client of clients) {
    if (excludePlayerId && client.playerId === excludePlayerId) continue;
    if (client.ws && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(serialized);
      } catch {
        // Ignore broken socket
      }
    }
    if (client.sseRes && !client.sseRes.writableEnded) {
      try {
        client.sseRes.write(`data: ${serialized}\n\n`);
      } catch {
        // Ignore closed stream
      }
    }
  }
}

function registerClient(client: ConnectedClient) {
  let set = roomClients.get(client.roomCode);
  if (!set) {
    set = new Set();
    roomClients.set(client.roomCode, set);
  }
  set.add(client);
  const room = rooms.get(client.roomCode);
  if (room) {
    const target = client.slot === 'p1' ? room.p1 : room.p2;
    if (target && target.playerId === client.playerId) {
      target.online = true;
      target.lastSeenAt = Date.now();
    }
    broadcastToRoom(client.roomCode, {
      type: 'room_state',
      room: sanitizeRoomState(room),
    });
  }
}

function unregisterClient(client: ConnectedClient) {
  const set = roomClients.get(client.roomCode);
  if (set) {
    set.delete(client);
    if (set.size === 0) {
      roomClients.delete(client.roomCode);
    }
  }
  const room = rooms.get(client.roomCode);
  if (!room) return;

  // Check if player still has another active transport (e.g. both WS and SSE)
  const remainingForPlayer = Array.from(roomClients.get(client.roomCode) || []).some(
    (c) => c.playerId === client.playerId
  );
  if (!remainingForPlayer) {
    const target = client.slot === 'p1' ? room.p1 : room.p2;
    if (target && target.playerId === client.playerId) {
      target.online = false;
      target.ready = false;
      target.lastSeenAt = Date.now();
    }
    broadcastToRoom(client.roomCode, {
      type: 'room_state',
      room: sanitizeRoomState(room),
    });
  }
}

// Periodic cleanup of stale rooms (> 2 hours inactive)
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const p1Seen = room.p1?.lastSeenAt || room.createdAt;
    const p2Seen = room.p2?.lastSeenAt || room.createdAt;
    const latest = Math.max(p1Seen, p2Seen, room.createdAt);
    if (now - latest > 1000 * 60 * 120) {
      rooms.delete(code);
      roomClients.delete(code);
    }
  }
}, 60_000);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = 3000;

  app.use(express.json({ limit: '512kb' }));

  // 1. Create a new 2-player room
  app.post('/api/rooms/create', (req, res) => {
    const { playerId, playerName, teamId, jerseyId } = req.body || {};
    if (!playerId) {
      res.status(400).json({ error: 'Missing playerId' });
      return;
    }
    const cleanName =
      typeof playerName === 'string' && playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${String(playerId).slice(0, 4).toUpperCase()}`;
    const validTeam: TeamChoiceId =
      teamId === 'kumasi_united' ? 'kumasi_united' : 'ghana_stars';
    const defaultJersey: JerseyPresetId =
      validTeam === 'kumasi_united' ? 'red_kumasi' : 'green_accra';
    const validJersey = getDistinctJerseyId(jerseyId, defaultJersey, null);

    const roomCode = generateRoomCode();
    const room: RoomSession = {
      roomCode,
      createdAt: Date.now(),
      status: 'lobby',
      matchSeed: Math.floor(Math.random() * 1_000_000),
      p1: {
        playerId: String(playerId),
        slot: 'p1',
        name: cleanName,
        teamId: validTeam,
        jerseyId: validJersey,
        ready: false,
        online: true,
        rematchRequested: false,
        lastSeenAt: Date.now(),
      },
      p2: null,
      latestSnapshot: null,
      latestP2Input: null,
    };
    rooms.set(roomCode, room);

    res.json({
      slot: 'p1',
      room: sanitizeRoomState(room),
    });
  });

  // 2. Join an existing 2-player room
  app.post('/api/rooms/join', (req, res) => {
    const {
      roomCode: rawCode,
      playerId,
      playerName,
      teamId,
      jerseyId,
    } = req.body || {};
    const roomCode = String(rawCode || '')
      .trim()
      .toUpperCase();
    if (!roomCode || !playerId) {
      res.status(400).json({ error: 'Room code and player ID are required.' });
      return;
    }

    const room = rooms.get(roomCode);
    if (!room) {
      res.status(404).json({
        error: `Room "${roomCode}" was not found. Check the code and try again.`,
      });
      return;
    }

    const cleanName =
      typeof playerName === 'string' && playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${String(playerId).slice(0, 4).toUpperCase()}`;
    const validTeam: TeamChoiceId =
      teamId === 'kumasi_united' ? 'kumasi_united' : 'ghana_stars';
    const defaultJersey: JerseyPresetId =
      validTeam === 'kumasi_united' ? 'red_kumasi' : 'green_accra';

    // Rejoin if already P1
    if (room.p1 && room.p1.playerId === String(playerId)) {
      room.p1.name = cleanName;
      room.p1.online = true;
      room.p1.lastSeenAt = Date.now();
      broadcastToRoom(roomCode, {
        type: 'room_state',
        room: sanitizeRoomState(room),
      });
      res.json({ slot: 'p1', room: sanitizeRoomState(room) });
      return;
    }

    // Rejoin if already P2
    if (room.p2 && room.p2.playerId === String(playerId)) {
      room.p2.name = cleanName;
      room.p2.online = true;
      room.p2.lastSeenAt = Date.now();
      broadcastToRoom(roomCode, {
        type: 'room_state',
        room: sanitizeRoomState(room),
      });
      res.json({ slot: 'p2', room: sanitizeRoomState(room) });
      return;
    }

    // Check if P2 slot is available (or offline for > 25 seconds)
    if (
      room.p2 &&
      room.p2.online &&
      Date.now() - room.p2.lastSeenAt < 25_000
    ) {
      res.status(409).json({
        error: `Room "${roomCode}" already has 2 active players.`,
      });
      return;
    }

    const p2DistinctJersey = getDistinctJerseyId(
      jerseyId,
      defaultJersey,
      room.p1?.jerseyId || null
    );

    room.p2 = {
      playerId: String(playerId),
      slot: 'p2',
      name: cleanName,
      teamId: validTeam,
      jerseyId: p2DistinctJersey,
      ready: false,
      online: true,
      rematchRequested: false,
      lastSeenAt: Date.now(),
    };

    broadcastToRoom(roomCode, {
      type: 'room_state',
      room: sanitizeRoomState(room),
    });

    res.json({
      slot: 'p2',
      room: sanitizeRoomState(room),
    });
  });

  // 3. Get room state & latest snapshot (for polling fallback)
  app.get('/api/rooms/:roomCode', (req, res) => {
    const roomCode = String(req.params.roomCode || '')
      .trim()
      .toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({
      room: sanitizeRoomState(room),
      latestSnapshot: room.latestSnapshot,
      latestP2Input: room.latestP2Input,
    });
  });

  // 4. Server-Sent Events (SSE) real-time stream fallback
  app.get('/api/rooms/:roomCode/stream', (req, res) => {
    const roomCode = String(req.params.roomCode || '')
      .trim()
      .toUpperCase();
    const playerId = String(req.query.playerId || '');
    const slot = req.query.slot === 'p2' ? 'p2' : 'p1';
    const room = rooms.get(roomCode);
    if (!room || !playerId) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client: ConnectedClient = {
      sseRes: res,
      roomCode,
      playerId,
      slot,
    };
    registerClient(client);

    res.write(
      `data: ${JSON.stringify({
        type: 'room_state',
        room: sanitizeRoomState(room),
      })}\n\n`
    );

    const keepAlive = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': keep-alive\n\n');
      }
    }, 15_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unregisterClient(client);
    });
  });

  // 5. HTTP action endpoint (works seamlessly alongside WebSocket)
  app.post('/api/rooms/:roomCode/event', (req, res) => {
    const roomCode = String(req.params.roomCode || '')
      .trim()
      .toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    handleRoomMessage(room, req.body || {});
    res.json({ ok: true, room: sanitizeRoomState(room) });
  });

  function handleRoomMessage(room: RoomSession, msg: Record<string, unknown>) {
    const playerId = String(msg.playerId || '');
    const playerSlot: 'p1' | 'p2' | null =
      room.p1?.playerId === playerId
        ? 'p1'
        : room.p2?.playerId === playerId
        ? 'p2'
        : msg.slot === 'p2'
        ? 'p2'
        : msg.slot === 'p1'
        ? 'p1'
        : null;

    if (!playerSlot) return;
    const actor = playerSlot === 'p1' ? room.p1 : room.p2;
    if (actor) {
      actor.online = true;
      actor.lastSeenAt = Date.now();
    }

    switch (msg.type) {
      case 'update_lobby': {
        if (!actor) return;
        const otherPlayer = playerSlot === 'p1' ? room.p2 : room.p1;
        if (
          msg.teamId === 'ghana_stars' ||
          msg.teamId === 'kumasi_united'
        ) {
          actor.teamId = msg.teamId;
        }
        if (isValidJerseyPresetId(msg.jerseyId)) {
          // Disallow wearing the same jersey as the other player in the room
          if (!otherPlayer || otherPlayer.jerseyId !== msg.jerseyId) {
            actor.jerseyId = msg.jerseyId;
          }
        }
        // Guarantee no clash if both somehow ended up equal
        if (otherPlayer && actor.jerseyId === otherPlayer.jerseyId) {
          actor.jerseyId = getDistinctJerseyId(
            actor.jerseyId,
            actor.teamId === 'kumasi_united' ? 'red_kumasi' : 'green_accra',
            otherPlayer.jerseyId
          );
        }
        if (typeof msg.name === 'string' && msg.name.trim().length > 0) {
          actor.name = msg.name.trim().slice(0, 22);
        }
        if (typeof msg.ready === 'boolean') {
          actor.ready = msg.ready;
        }

        // Start match automatically when both players are present, online, and Ready
        if (
          room.status === 'lobby' &&
          room.p1 &&
          room.p2 &&
          room.p1.ready &&
          room.p2.ready
        ) {
          room.status = 'playing';
          room.matchSeed = Math.floor(Math.random() * 1_000_000);
          room.p1.rematchRequested = false;
          room.p2.rematchRequested = false;
          broadcastToRoom(room.roomCode, {
            type: 'match_start',
            room: sanitizeRoomState(room),
          });
        } else {
          broadcastToRoom(room.roomCode, {
            type: 'room_state',
            room: sanitizeRoomState(room),
          });
        }
        break;
      }

      case 'force_start_match': {
        if (room.p1 && room.p2 && room.p1.ready && room.p2.ready) {
          room.status = 'playing';
          room.matchSeed = Math.floor(Math.random() * 1_000_000);
          room.p1.rematchRequested = false;
          room.p2.rematchRequested = false;
          broadcastToRoom(room.roomCode, {
            type: 'match_start',
            room: sanitizeRoomState(room),
          });
        }
        break;
      }

      case 'p2_input': {
        room.latestP2Input = msg.input;
        broadcastToRoom(
          room.roomCode,
          {
            type: 'p2_input',
            input: msg.input,
          },
          playerId
        );
        break;
      }

      case 'match_snapshot': {
        room.latestSnapshot = msg.snapshot;
        const snap = msg.snapshot as { phase?: string } | undefined;
        if (snap && (snap.phase === 'victory' || snap.phase === 'gameover')) {
          room.status = 'finished';
        }
        broadcastToRoom(
          room.roomCode,
          {
            type: 'match_snapshot',
            snapshot: msg.snapshot,
          },
          playerId
        );
        break;
      }

      case 'request_rematch': {
        if (!actor) return;
        actor.rematchRequested = true;
        if (
          room.p1 &&
          room.p2 &&
          room.p1.rematchRequested &&
          room.p2.rematchRequested
        ) {
          room.status = 'playing';
          room.matchSeed = Math.floor(Math.random() * 1_000_000);
          room.p1.rematchRequested = false;
          room.p2.rematchRequested = false;
          room.p1.ready = true;
          room.p2.ready = true;
          room.latestSnapshot = null;
          broadcastToRoom(room.roomCode, {
            type: 'rematch_start',
            room: sanitizeRoomState(room),
          });
        } else {
          broadcastToRoom(room.roomCode, {
            type: 'room_state',
            room: sanitizeRoomState(room),
          });
        }
        break;
      }

      case 'return_to_lobby': {
        room.status = 'lobby';
        if (room.p1) {
          room.p1.ready = false;
          room.p1.rematchRequested = false;
        }
        if (room.p2) {
          room.p2.ready = false;
          room.p2.rematchRequested = false;
        }
        room.latestSnapshot = null;
        broadcastToRoom(room.roomCode, {
          type: 'room_state',
          room: sanitizeRoomState(room),
        });
        break;
      }

      case 'leave_room': {
        if (playerSlot === 'p2') {
          room.p2 = null;
          room.status = 'lobby';
          if (room.p1) {
            room.p1.ready = false;
            room.p1.rematchRequested = false;
          }
        } else if (playerSlot === 'p1') {
          // Promote P2 to P1 if P1 leaves in lobby, or reset
          if (room.p2) {
            room.p1 = {
              ...room.p2,
              slot: 'p1',
              ready: false,
              rematchRequested: false,
            };
            room.p2 = null;
            room.status = 'lobby';
          } else {
            rooms.delete(room.roomCode);
            roomClients.delete(room.roomCode);
            return;
          }
        }
        broadcastToRoom(room.roomCode, {
          type: 'room_state',
          room: sanitizeRoomState(room),
        });
        break;
      }
    }
  }

  // WebSocket Server mounted at /api/mp-ws
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    if (url.pathname === '/api/mp-ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws, request) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    const roomCode = String(url.searchParams.get('roomCode') || '')
      .trim()
      .toUpperCase();
    const playerId = String(url.searchParams.get('playerId') || '');
    const slot = url.searchParams.get('slot') === 'p2' ? 'p2' : 'p1';

    if (!roomCode || !playerId || !rooms.has(roomCode)) {
      ws.close();
      return;
    }

    const client: ConnectedClient = {
      ws,
      roomCode,
      playerId,
      slot,
    };
    registerClient(client);

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(String(raw));
        const room = rooms.get(roomCode);
        if (room) {
          handleRoomMessage(room, data);
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      unregisterClient(client);
    });
  });

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Wonkyendi Multiplayer Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
