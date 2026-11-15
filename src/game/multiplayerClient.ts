import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import Peer, { DataConnection } from 'peerjs';
import {
  MultiplayerInputPacket,
  MultiplayerMatchSnapshot,
  MultiplayerRoomState,
  RoomPlayerInfo,
  TeamChoiceId,
  JerseyPresetId,
  isValidJerseyPresetId,
  getDistinctJerseyId,
} from './types';

export interface MultiplayerCallbacks {
  onRoomState: (room: MultiplayerRoomState) => void;
  onMatchStart: (room: MultiplayerRoomState) => void;
  onRematchStart: (room: MultiplayerRoomState) => void;
  onRemoteP2Input: (input: MultiplayerInputPacket) => void;
  onMatchSnapshot: (snapshot: MultiplayerMatchSnapshot) => void;
  onError: (message: string) => void;
}

function getOrCreatePlayerId(): string {
  try {
    const key = 'wonkyendi_mp_player_id';
    let existing = sessionStorage.getItem(key);
    if (!existing) {
      existing =
        'wk_' +
        Math.random().toString(36).slice(2, 8) +
        '_' +
        Date.now().toString(36).slice(-4);
      sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'wk_' + Math.random().toString(36).slice(2, 10);
  }
}

function getPeerIdForRoomHost(roomCode: string): string {
  return `wonkyendi-rm-v2-${roomCode.trim().toUpperCase()}-host`;
}

const RTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
  {
    urls: 'turn:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
  {
    urls: 'turn:openrelay.metered.ca:443?transport=tcp',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

export class WonkyendiMultiplayerClient {
  private playerId: string;
  private slot: 'p1' | 'p2' = 'p1';
  private roomCode: string | null = null;
  private roomState: MultiplayerRoomState | null = null;
  private callbacks: MultiplayerCallbacks;

  // Tracks whether the Node/Express /api/rooms backend is reachable (false on static Vercel hosting)
  private hasBackendApi = false;

  // Built-in WebSocket + SSE + HTTP transport (when running with server.ts)
  private ws: WebSocket | null = null;
  private sse: EventSource | null = null;
  private pollTimer: number | null = null;

  // Cross-device Serverless WebRTC P2P transport (works out-of-the-box on Vercel, Netlify, etc.)
  private peer: Peer | null = null;
  private peerConnections: Set<DataConnection> = new Set();
  private heartbeatTimer: number | null = null;

  // Optional Supabase Realtime transport (active if VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY are configured)
  private supabase: SupabaseClient | null = null;
  private supabaseChannel: RealtimeChannel | null = null;

  // BroadcastChannel for instant same-device multi-tab testing
  private localBroadcast: BroadcastChannel | null = null;

  constructor(callbacks: MultiplayerCallbacks) {
    this.playerId = getOrCreatePlayerId();
    this.callbacks = callbacks;

    const sbUrl = import.meta.env.VITE_SUPABASE_URL;
    const sbKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (
      typeof sbUrl === 'string' &&
      sbUrl.startsWith('http') &&
      typeof sbKey === 'string' &&
      sbKey.length > 10
    ) {
      try {
        this.supabase = createClient(sbUrl, sbKey, {
          realtime: { params: { eventsPerSecond: 40 } },
        });
      } catch {
        this.supabase = null;
      }
    }
  }

  public getPlayerId(): string {
    return this.playerId;
  }

  public getSlot(): 'p1' | 'p2' {
    return this.slot;
  }

  public getRoomCode(): string | null {
    return this.roomCode;
  }

  public isSupabaseConfigured(): boolean {
    return this.supabase !== null;
  }

  private async tryBackendJsonPost(
    url: string,
    body: Record<string, unknown>,
    timeoutMs = 1800
  ): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return { ok: false, status: res.status, data: null };
      }
      const data = (await res.json()) as Record<string, unknown>;
      return { ok: res.ok, status: res.status, data };
    } catch {
      clearTimeout(timer);
      return { ok: false, status: 0, data: null };
    }
  }

  public async createRoom(
    playerName: string,
    teamId: TeamChoiceId,
    jerseyId: JerseyPresetId = 'green_accra'
  ): Promise<{ slot: 'p1' | 'p2'; room: MultiplayerRoomState } | null> {
    this.disconnectTransports();
    const cleanName =
      playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${this.playerId.slice(3, 7).toUpperCase()}`;

    // 1. Try Express backend API first (active in AI Studio / Cloud Run / Node server)
    const apiRes = await this.tryBackendJsonPost('/api/rooms/create', {
      playerId: this.playerId,
      playerName: cleanName,
      teamId,
      jerseyId,
    });

    if (apiRes.ok && apiRes.data && apiRes.data.room) {
      this.hasBackendApi = true;
      const room = apiRes.data.room as MultiplayerRoomState;
      this.slot = (apiRes.data.slot as 'p1' | 'p2') || 'p1';
      this.roomCode = room.roomCode;
      this.roomState = room;
      const resolvedJersey = room.p1?.jerseyId || jerseyId;
      this.connectTransports(room.roomCode, this.slot, cleanName, teamId, resolvedJersey);
      this.callbacks.onRoomState(room);
      return { slot: this.slot, room };
    }

    // 2. Static / Serverless deployment (e.g. Vercel): create authoritative P2P / Realtime room directly
    this.hasBackendApi = false;
    const code = this.generateLocalCode();
    const initialRoom: MultiplayerRoomState = {
      roomCode: code,
      status: 'lobby',
      matchSeed: Math.floor(Math.random() * 1_000_000),
      p1: {
        playerId: this.playerId,
        slot: 'p1',
        name: cleanName,
        teamId,
        jerseyId,
        ready: false,
        online: true,
        rematchRequested: false,
      },
      p2: null,
    };

    this.slot = 'p1';
    this.roomCode = code;
    this.roomState = initialRoom;

    // Initialize WebRTC Host Peer + BroadcastChannel + Supabase
    await this.setupServerlessHostPeer(code);
    this.connectTransports(this.roomCode, 'p1', cleanName, teamId, jerseyId);
    this.callbacks.onRoomState(this.roomState);
    return { slot: 'p1', room: this.roomState };
  }

  public async joinRoom(
    rawRoomCode: string,
    playerName: string,
    teamId: TeamChoiceId,
    jerseyId: JerseyPresetId = 'red_kumasi'
  ): Promise<{ slot: 'p1' | 'p2'; room: MultiplayerRoomState } | null> {
    this.disconnectTransports();
    const roomCode = rawRoomCode.trim().toUpperCase();
    if (!roomCode || roomCode.length < 4) {
      this.callbacks.onError('Please enter a valid 6-character room code.');
      return null;
    }
    const cleanName =
      playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${this.playerId.slice(3, 7).toUpperCase()}`;

    // 1. Try Express backend API first
    const apiRes = await this.tryBackendJsonPost('/api/rooms/join', {
      roomCode,
      playerId: this.playerId,
      playerName: cleanName,
      teamId,
      jerseyId,
    });

    if (apiRes.data && apiRes.data.error && apiRes.status >= 400 && apiRes.status < 500 && apiRes.status !== 404 && apiRes.status !== 405) {
      this.callbacks.onError(String(apiRes.data.error));
      return null;
    }

    if (apiRes.ok && apiRes.data && apiRes.data.room) {
      this.hasBackendApi = true;
      const room = apiRes.data.room as MultiplayerRoomState;
      this.slot = (apiRes.data.slot as 'p1' | 'p2') || 'p2';
      this.roomCode = room.roomCode;
      this.roomState = room;
      const resolvedJersey =
        (this.slot === 'p2' ? room.p2?.jerseyId : room.p1?.jerseyId) || jerseyId;
      this.connectTransports(room.roomCode, this.slot, cleanName, teamId, resolvedJersey);
      this.callbacks.onRoomState(room);
      return { slot: this.slot, room };
    }

    // 2. Static / Serverless deployment (e.g. Vercel): join room over WebRTC PeerJS / BroadcastChannel / Supabase
    this.hasBackendApi = false;
    const optimisticRoom: MultiplayerRoomState = {
      roomCode,
      status: 'lobby',
      matchSeed: Math.floor(Math.random() * 1_000_000),
      p1: null,
      p2: {
        playerId: this.playerId,
        slot: 'p2',
        name: cleanName,
        teamId,
        jerseyId,
        ready: false,
        online: true,
        rematchRequested: false,
      },
    };

    this.slot = 'p2';
    this.roomCode = roomCode;
    this.roomState = optimisticRoom;
    this.connectTransports(roomCode, 'p2', cleanName, teamId, jerseyId);

    const joinedRoom = await this.connectServerlessGuestPeer(
      roomCode,
      cleanName,
      teamId,
      jerseyId
    );

    if (!joinedRoom) {
      this.disconnectTransports();
      this.roomCode = null;
      this.roomState = null;
      this.callbacks.onError(
        `Room "${roomCode}" not found or host is offline. Check the 6-character code and try again.`
      );
      return null;
    }

    this.callbacks.onRoomState(joinedRoom);
    return { slot: 'p2', room: joinedRoom };
  }

  private setupServerlessHostPeer(initialCode: string): Promise<void> {
    return new Promise((resolve) => {
      let resolved = false;
      const finish = () => {
        if (!resolved) {
          resolved = true;
          resolve();
        }
      };

      const timeout = window.setTimeout(finish, 1800);

      try {
        const peerId = getPeerIdForRoomHost(initialCode);
        const peer = new Peer(peerId, {
          config: { iceServers: RTC_ICE_SERVERS },
        });
        this.peer = peer;

        peer.on('open', () => {
          clearTimeout(timeout);
          finish();
        });

        peer.on('connection', (conn) => {
          this.registerPeerConnection(conn);
        });

        peer.on('error', (err: { type?: string }) => {
          if (err?.type === 'unavailable-id' && this.roomState) {
            // Regenerate code if collision occurs
            const nextCode = this.generateLocalCode();
            this.roomCode = nextCode;
            this.roomState.roomCode = nextCode;
            try {
              peer.destroy();
            } catch {
              // Ignore
            }
            const retryPeer = new Peer(getPeerIdForRoomHost(nextCode), {
              config: { iceServers: RTC_ICE_SERVERS },
            });
            this.peer = retryPeer;
            retryPeer.on('open', () => {
              clearTimeout(timeout);
              finish();
            });
            retryPeer.on('connection', (c) => this.registerPeerConnection(c));
            retryPeer.on('error', () => {
              clearTimeout(timeout);
              finish();
            });
            return;
          }
          clearTimeout(timeout);
          finish();
        });
      } catch {
        clearTimeout(timeout);
        finish();
      }
    });
  }

  private connectServerlessGuestPeer(
    roomCode: string,
    playerName: string,
    teamId: TeamChoiceId,
    jerseyId: JerseyPresetId
  ): Promise<MultiplayerRoomState | null> {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (room: MultiplayerRoomState | null) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(room);
        }
      };

      // Also broadcast join_request over BroadcastChannel / Supabase immediately
      const joinPacket = {
        type: 'join_request',
        roomCode,
        playerId: this.playerId,
        name: playerName,
        teamId,
        jerseyId,
      };
      this.broadcastRawPacket(joinPacket);

      // Check if BroadcastChannel or Supabase already populated p1
      const checkInterval = window.setInterval(() => {
        if (this.roomState?.p1) {
          clearInterval(checkInterval);
          finish(this.roomState);
        }
      }, 80);

      const timer = window.setTimeout(() => {
        clearInterval(checkInterval);
        if (this.roomState?.p1 || this.supabase) {
          finish(this.roomState);
        } else {
          finish(null);
        }
      }, 6500);

      try {
        const peer = new Peer({
          config: { iceServers: RTC_ICE_SERVERS },
        });
        this.peer = peer;

        peer.on('open', () => {
          const hostPeerId = getPeerIdForRoomHost(roomCode);
          const conn = peer.connect(hostPeerId, {
            reliable: true,
            metadata: {
              playerId: this.playerId,
              name: playerName,
              teamId,
              jerseyId,
            },
          });

          this.registerPeerConnection(conn, () => {
            conn.send(joinPacket);
          });
        });

        peer.on('error', (err: { type?: string }) => {
          if (err?.type === 'peer-unavailable') {
            // Wait briefly in case BroadcastChannel or Supabase connects on same browser/project
            window.setTimeout(() => {
              clearInterval(checkInterval);
              if (this.roomState?.p1) {
                finish(this.roomState);
              } else {
                finish(null);
              }
            }, 450);
          }
        });
      } catch {
        clearInterval(checkInterval);
        finish(this.roomState?.p1 ? this.roomState : null);
      }
    });
  }

  private registerPeerConnection(conn: DataConnection, onOpenCallback?: () => void) {
    this.peerConnections.add(conn);

    conn.on('open', () => {
      if (onOpenCallback) onOpenCallback();
      // If we are Host (P1) and Guest connected with metadata, register Guest immediately
      if (this.slot === 'p1' && conn.metadata) {
        const meta = conn.metadata as {
          playerId?: string;
          name?: string;
          teamId?: TeamChoiceId;
          jerseyId?: JerseyPresetId;
        };
        if (meta.playerId && meta.name && meta.teamId) {
          this.handleHostJoinRequest(
            meta.playerId,
            meta.name,
            meta.teamId,
            meta.jerseyId || 'red_kumasi'
          );
        }
      }
    });

    conn.on('data', (raw) => {
      try {
        const msg =
          typeof raw === 'string'
            ? (JSON.parse(raw) as Record<string, unknown>)
            : (raw as Record<string, unknown>);
        this.handleIncomingPacket(msg);
      } catch {
        // Ignore malformed packets
      }
    });

    conn.on('close', () => {
      this.peerConnections.delete(conn);
      if (this.slot === 'p1' && this.roomState?.p2) {
        this.roomState = {
          ...this.roomState,
          p2: {
            ...this.roomState.p2,
            online: false,
            ready: false,
          },
        };
        this.callbacks.onRoomState(this.roomState);
        this.broadcastRawPacket({ type: 'room_state', room: this.roomState });
      }
    });

    conn.on('error', () => {
      this.peerConnections.delete(conn);
    });
  }

  private handleHostJoinRequest(
    guestPlayerId: string,
    guestName: string,
    guestTeamId: TeamChoiceId,
    guestJerseyId: JerseyPresetId
  ) {
    if (this.slot !== 'p1' || !this.roomState) return;
    const validTeam: TeamChoiceId =
      guestTeamId === 'kumasi_united' ? 'kumasi_united' : 'ghana_stars';

    const p1Jersey = this.roomState.p1?.jerseyId || 'green_accra';
    const distinctGuestJersey = getDistinctJerseyId(guestJerseyId, p1Jersey);

    const existingP2 = this.roomState.p2;
    this.roomState = {
      ...this.roomState,
      p2: {
        playerId: guestPlayerId,
        slot: 'p2',
        name: guestName.slice(0, 22),
        teamId: validTeam,
        jerseyId: distinctGuestJersey,
        ready: existingP2?.playerId === guestPlayerId ? existingP2.ready : false,
        online: true,
        rematchRequested: false,
      },
    };

    this.callbacks.onRoomState(this.roomState);
    this.broadcastRawPacket({
      type: 'room_state',
      room: this.roomState,
    });
  }

  public updateLobby(
    teamId: TeamChoiceId,
    jerseyId: JerseyPresetId,
    ready: boolean,
    name?: string
  ) {
    if (!this.roomCode) return;
    const otherPlayer =
      this.slot === 'p1' ? this.roomState?.p2 : this.roomState?.p1;
    const safeJerseyId = getDistinctJerseyId(
      jerseyId,
      otherPlayer?.jerseyId || null
    );

    const payload = {
      type: 'update_lobby',
      playerId: this.playerId,
      slot: this.slot,
      teamId,
      jerseyId: safeJerseyId,
      ready,
      name,
    };

    // If Host in serverless/P2P mode, process authoritatively right away
    if (!this.hasBackendApi && this.slot === 'p1') {
      this.processHostAuthoritativeEvent(payload);
    } else if (!this.hasBackendApi && this.slot === 'p2' && this.roomState?.p2) {
      // Optimistic local update for P2 while sending to Host P1
      this.roomState = {
        ...this.roomState,
        p2: {
          ...this.roomState.p2,
          teamId,
          jerseyId: safeJerseyId,
          ready,
          name: name ? name.slice(0, 22) : this.roomState.p2.name,
        },
      };
      this.callbacks.onRoomState(this.roomState);
    }

    this.sendEvent(payload);
  }

  public forceStartMatch() {
    if (!this.roomCode) return;
    const payload = {
      type: 'force_start_match',
      playerId: this.playerId,
      slot: this.slot,
    };
    if (!this.hasBackendApi && this.slot === 'p1') {
      this.processHostAuthoritativeEvent(payload);
    }
    this.sendEvent(payload);
  }

  public sendPlayer2Input(input: MultiplayerInputPacket) {
    if (!this.roomCode) return;
    const payload = {
      type: 'p2_input',
      playerId: this.playerId,
      slot: this.slot,
      input,
    };
    this.sendFastPacket(payload);
  }

  public sendMatchSnapshot(snapshot: MultiplayerMatchSnapshot) {
    if (!this.roomCode) return;
    const payload = {
      type: 'match_snapshot',
      playerId: this.playerId,
      slot: this.slot,
      snapshot,
    };
    this.sendFastPacket(payload);
  }

  public requestRematch() {
    if (!this.roomCode) return;
    const payload = {
      type: 'request_rematch',
      playerId: this.playerId,
      slot: this.slot,
    };
    if (!this.hasBackendApi && this.slot === 'p1') {
      this.processHostAuthoritativeEvent(payload);
    } else if (!this.hasBackendApi && this.slot === 'p2' && this.roomState?.p2) {
      this.roomState = {
        ...this.roomState,
        p2: {
          ...this.roomState.p2,
          rematchRequested: true,
        },
      };
      this.callbacks.onRoomState(this.roomState);
    }
    this.sendEvent(payload);
  }

  public returnToLobby() {
    if (!this.roomCode) return;
    const payload = {
      type: 'return_to_lobby',
      playerId: this.playerId,
      slot: this.slot,
    };
    if (!this.hasBackendApi && this.slot === 'p1') {
      this.processHostAuthoritativeEvent(payload);
    }
    this.sendEvent(payload);
  }

  public leaveRoom() {
    if (this.roomCode) {
      this.sendEvent({
        type: 'leave_room',
        playerId: this.playerId,
        slot: this.slot,
      });
    }
    this.disconnectTransports();
    this.roomCode = null;
    this.roomState = null;
  }

  private processHostAuthoritativeEvent(msg: Record<string, unknown>) {
    if (this.slot !== 'p1' || !this.roomState) return;
    const type = String(msg.type || '');
    const slot = (msg.slot as 'p1' | 'p2') || 'p2';

    switch (type) {
      case 'join_request': {
        const guestId = String(msg.playerId || '');
        const guestName = String(msg.name || 'Player 2');
        const guestTeam = (msg.teamId as TeamChoiceId) || 'kumasi_united';
        const guestJersey = isValidJerseyPresetId(msg.jerseyId)
          ? msg.jerseyId
          : 'red_kumasi';
        if (guestId) {
          this.handleHostJoinRequest(
            guestId,
            guestName,
            guestTeam,
            guestJersey
          );
        }
        break;
      }

      case 'update_lobby': {
        const target = slot === 'p1' ? this.roomState.p1 : this.roomState.p2;
        const otherPlayer = slot === 'p1' ? this.roomState.p2 : this.roomState.p1;
        if (!target) return;
        const requestedJersey = isValidJerseyPresetId(msg.jerseyId)
          ? msg.jerseyId
          : target.jerseyId;
        const nonClashingJersey =
          otherPlayer && requestedJersey === otherPlayer.jerseyId
            ? target.jerseyId !== otherPlayer.jerseyId
              ? target.jerseyId
              : getDistinctJerseyId(requestedJersey, otherPlayer.jerseyId)
            : requestedJersey;

        const updatedPlayer: RoomPlayerInfo = {
          ...target,
          teamId:
            msg.teamId === 'ghana_stars' || msg.teamId === 'kumasi_united'
              ? (msg.teamId as TeamChoiceId)
              : target.teamId,
          jerseyId: nonClashingJersey,
          ready: typeof msg.ready === 'boolean' ? msg.ready : target.ready,
          name:
            typeof msg.name === 'string' && msg.name.trim().length > 0
              ? msg.name.trim().slice(0, 22)
              : target.name,
          online: true,
        };

        this.roomState = {
          ...this.roomState,
          p1: slot === 'p1' ? updatedPlayer : this.roomState.p1,
          p2: slot === 'p2' ? updatedPlayer : this.roomState.p2,
        };

        if (
          this.roomState.status === 'lobby' &&
          this.roomState.p1 &&
          this.roomState.p2 &&
          this.roomState.p1.ready &&
          this.roomState.p2.ready
        ) {
          this.roomState = {
            ...this.roomState,
            status: 'playing',
            matchSeed: Math.floor(Math.random() * 1_000_000),
          };
          const startPacket = { type: 'match_start', room: this.roomState };
          this.broadcastRawPacket(startPacket);
          this.handleIncomingPacket(startPacket);
        } else {
          const statePacket = { type: 'room_state', room: this.roomState };
          this.broadcastRawPacket(statePacket);
          this.callbacks.onRoomState(this.roomState);
        }
        break;
      }

      case 'force_start_match': {
        if (this.roomState.p1 && this.roomState.p2) {
          this.roomState = {
            ...this.roomState,
            status: 'playing',
            matchSeed: Math.floor(Math.random() * 1_000_000),
          };
          const startPacket = { type: 'match_start', room: this.roomState };
          this.broadcastRawPacket(startPacket);
          this.handleIncomingPacket(startPacket);
        }
        break;
      }

      case 'request_rematch': {
        const target = slot === 'p1' ? this.roomState.p1 : this.roomState.p2;
        if (!target) return;
        const updatedPlayer: RoomPlayerInfo = {
          ...target,
          rematchRequested: true,
          online: true,
        };
        this.roomState = {
          ...this.roomState,
          p1: slot === 'p1' ? updatedPlayer : this.roomState.p1,
          p2: slot === 'p2' ? updatedPlayer : this.roomState.p2,
        };

        if (
          this.roomState.p1?.rematchRequested &&
          this.roomState.p2?.rematchRequested
        ) {
          this.roomState = {
            ...this.roomState,
            status: 'playing',
            matchSeed: Math.floor(Math.random() * 1_000_000),
            p1: { ...this.roomState.p1, rematchRequested: false, ready: true },
            p2: { ...this.roomState.p2, rematchRequested: false, ready: true },
          };
          const rematchPacket = { type: 'rematch_start', room: this.roomState };
          this.broadcastRawPacket(rematchPacket);
          this.handleIncomingPacket(rematchPacket);
        } else {
          const statePacket = { type: 'room_state', room: this.roomState };
          this.broadcastRawPacket(statePacket);
          this.callbacks.onRoomState(this.roomState);
        }
        break;
      }

      case 'return_to_lobby': {
        this.roomState = {
          ...this.roomState,
          status: 'lobby',
          p1: this.roomState.p1
            ? { ...this.roomState.p1, ready: false, rematchRequested: false }
            : null,
          p2: this.roomState.p2
            ? { ...this.roomState.p2, ready: false, rematchRequested: false }
            : null,
        };
        const statePacket = { type: 'room_state', room: this.roomState };
        this.broadcastRawPacket(statePacket);
        this.callbacks.onRoomState(this.roomState);
        break;
      }

      case 'leave_room': {
        if (slot === 'p2') {
          this.roomState = {
            ...this.roomState,
            status: 'lobby',
            p2: null,
          };
          const statePacket = { type: 'room_state', room: this.roomState };
          this.broadcastRawPacket(statePacket);
          this.callbacks.onRoomState(this.roomState);
        }
        break;
      }
    }
  }

  private connectTransports(
    roomCode: string,
    slot: 'p1' | 'p2',
    playerName: string,
    teamId: TeamChoiceId,
    jerseyId: JerseyPresetId
  ) {
    // 1. WebSocket + SSE + HTTP Poll ONLY if Express backend API is present
    if (this.hasBackendApi) {
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${proto}//${window.location.host}/api/mp-ws?roomCode=${encodeURIComponent(
          roomCode
        )}&playerId=${encodeURIComponent(this.playerId)}&slot=${slot}`;
        const ws = new WebSocket(wsUrl);
        this.ws = ws;

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data));
            this.handleIncomingPacket(msg);
          } catch {
            // Ignore
          }
        };
      } catch {
        this.ws = null;
      }

      try {
        const sseUrl = `/api/rooms/${encodeURIComponent(
          roomCode
        )}/stream?playerId=${encodeURIComponent(this.playerId)}&slot=${slot}`;
        const sse = new EventSource(sseUrl);
        this.sse = sse;
        sse.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data));
            this.handleIncomingPacket(msg);
          } catch {
            // Ignore
          }
        };
      } catch {
        this.sse = null;
      }

      this.pollTimer = window.setInterval(async () => {
        if (!this.roomCode || !this.hasBackendApi) return;
        // Skip HTTP polling during active gameplay if WebSocket or WebRTC is already connected
        const wsOpen = this.ws && this.ws.readyState === WebSocket.OPEN;
        let rtcOpen = false;
        this.peerConnections.forEach((c) => {
          if (c.open) rtcOpen = true;
        });
        if (this.roomState?.status === 'playing' && (wsOpen || rtcOpen)) {
          return;
        }
        try {
          const res = await fetch(
            `/api/rooms/${encodeURIComponent(this.roomCode)}`
          );
          if (!res.ok) return;
          const data = await res.json();
          if (data.room) {
            const prevStatus = this.roomState?.status;
            this.roomState = data.room;
            this.callbacks.onRoomState(data.room);
            if (prevStatus === 'lobby' && data.room.status === 'playing') {
              this.callbacks.onMatchStart(data.room);
            }
          }
          if (this.slot === 'p2' && data.latestSnapshot) {
            this.handleIncomingPacket({
              type: 'match_snapshot',
              snapshot: data.latestSnapshot,
            });
          } else if (this.slot === 'p1' && data.latestP2Input) {
            this.handleIncomingPacket({
              type: 'p2_input',
              input: data.latestP2Input,
            });
          }
        } catch {
          // Ignore transient poll errors
        }
      }, 1000);
    }

    // 2. Same-origin BroadcastChannel for instant multi-tab synchronization
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(`wonkyendi_room_${roomCode}`);
        this.localBroadcast = bc;
        bc.onmessage = (ev) => {
          if (ev.data && ev.data.playerId !== this.playerId) {
            this.handleIncomingPacket(ev.data);
          }
        };
      }
    } catch {
      this.localBroadcast = null;
    }

    // 3. Optional Supabase Realtime Channel (Broadcast + Presence)
    if (this.supabase) {
      const channel = this.supabase.channel(`wonkyendi_room_${roomCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: this.playerId },
        },
      });

      channel
        .on('broadcast', { event: 'mp_packet' }, ({ payload }) => {
          if (payload && payload.playerId !== this.playerId) {
            this.handleIncomingPacket(payload);
          }
        })
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          this.reconcileSupabasePresence(roomCode, state);
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({
              playerId: this.playerId,
              slot,
              name: playerName,
              teamId,
              jerseyId,
              ready: false,
              online: true,
            });
          }
        });

      this.supabaseChannel = channel;
    }

    // 4. Periodic Lobby State Heartbeat from Host (P1) in serverless mode
    if (!this.hasBackendApi && this.slot === 'p1') {
      this.heartbeatTimer = window.setInterval(() => {
        if (this.roomState && this.roomState.status === 'lobby') {
          this.broadcastRawPacket({
            type: 'room_state',
            room: this.roomState,
          });
        }
      }, 1000);
    }
  }

  private reconcileSupabasePresence(
    roomCode: string,
    presenceState: Record<string, unknown[]>
  ) {
    if (!this.roomState || this.roomState.roomCode !== roomCode) return;
    const entries: RoomPlayerInfo[] = [];
    for (const key of Object.keys(presenceState)) {
      const list = presenceState[key] as Array<Partial<RoomPlayerInfo>>;
      if (list && list.length > 0) {
        const item = list[0];
        if (item.playerId && item.slot && item.name && item.teamId) {
          entries.push({
            playerId: item.playerId,
            slot: item.slot,
            name: item.name,
            teamId: item.teamId,
            jerseyId: isValidJerseyPresetId(item.jerseyId)
              ? item.jerseyId
              : item.slot === 'p2'
              ? 'red_kumasi'
              : 'green_accra',
            ready: Boolean(item.ready),
            online: true,
            rematchRequested: Boolean(item.rematchRequested),
          });
        }
      }
    }
    const p1 = entries.find((e) => e.slot === 'p1') || this.roomState.p1;
    let p2 = entries.find((e) => e.slot === 'p2') || this.roomState.p2;
    if (p1 && p2 && p1.jerseyId === p2.jerseyId) {
      p2 = {
        ...p2,
        jerseyId: getDistinctJerseyId(p2.jerseyId, p1.jerseyId),
      };
    }
    this.roomState = {
      ...this.roomState,
      p1,
      p2,
    };
    this.callbacks.onRoomState(this.roomState);
  }

  private lastReceivedSnapshotSeq = -1;
  private lastReceivedInputSeq = -1;
  private lastReceivedActionSeq = -1;

  private handleIncomingPacket(msg: Record<string, unknown>) {
    if (!msg || typeof msg.type !== 'string') return;

    // If we are Host (P1) in serverless mode, handle guest coordination requests
    if (
      !this.hasBackendApi &&
      this.slot === 'p1' &&
      (msg.type === 'join_request' ||
        (msg.slot === 'p2' &&
          (msg.type === 'update_lobby' ||
            msg.type === 'request_rematch' ||
            msg.type === 'return_to_lobby' ||
            msg.type === 'leave_room')))
    ) {
      this.processHostAuthoritativeEvent(msg);
      return;
    }

    switch (msg.type) {
      case 'room_state': {
        const room = msg.room as MultiplayerRoomState;
        if (room) {
          const prevStatus = this.roomState?.status;
          this.roomState = room;
          if (room.p1?.playerId === this.playerId) this.slot = 'p1';
          if (room.p2?.playerId === this.playerId) this.slot = 'p2';
          this.callbacks.onRoomState(room);
          if (prevStatus === 'lobby' && room.status === 'playing') {
            this.callbacks.onMatchStart(room);
          }
        }
        break;
      }
      case 'match_start': {
        const room = msg.room as MultiplayerRoomState;
        if (room) {
          this.roomState = room;
          this.lastReceivedSnapshotSeq = -1;
          this.lastReceivedInputSeq = -1;
          this.lastReceivedActionSeq = -1;
          this.callbacks.onRoomState(room);
          this.callbacks.onMatchStart(room);
        }
        break;
      }
      case 'rematch_start': {
        const room = msg.room as MultiplayerRoomState;
        if (room) {
          this.roomState = room;
          this.lastReceivedSnapshotSeq = -1;
          this.lastReceivedInputSeq = -1;
          this.lastReceivedActionSeq = -1;
          this.callbacks.onRoomState(room);
          this.callbacks.onRematchStart(room);
        }
        break;
      }
      case 'p2_input': {
        if (this.slot !== 'p1') return;
        const input = msg.input as MultiplayerInputPacket;
        if (!input) return;
        if (input.action) {
          if (input.seq > this.lastReceivedActionSeq) {
            this.lastReceivedActionSeq = input.seq;
            this.lastReceivedInputSeq = Math.max(this.lastReceivedInputSeq, input.seq);
            this.callbacks.onRemoteP2Input(input);
          }
        } else if (input.seq > this.lastReceivedInputSeq) {
          this.lastReceivedInputSeq = input.seq;
          this.callbacks.onRemoteP2Input(input);
        }
        break;
      }
      case 'match_snapshot': {
        if (this.slot !== 'p2') return;
        const snapshot = msg.snapshot as MultiplayerMatchSnapshot;
        if (snapshot && snapshot.seq > this.lastReceivedSnapshotSeq) {
          this.lastReceivedSnapshotSeq = snapshot.seq;
          this.callbacks.onMatchSnapshot(snapshot);
        }
        break;
      }
    }
  }

  private broadcastRawPacket(payload: Record<string, unknown>) {
    // 1. Send over all active WebRTC DataConnections (Vercel / cross-device P2P)
    this.peerConnections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignore
        }
      }
    });

    // 2. Send over WebSocket if connected
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {
        // Ignore
      }
    }

    // 3. Send over same-browser BroadcastChannel
    if (this.localBroadcast) {
      try {
        this.localBroadcast.postMessage({
          ...payload,
          playerId: payload.playerId || this.playerId,
        });
      } catch {
        // Ignore
      }
    }

    // 4. Send over Supabase Realtime if configured
    if (this.supabaseChannel) {
      this.supabaseChannel.send({
        type: 'broadcast',
        event: 'mp_packet',
        payload: {
          ...payload,
          playerId: payload.playerId || this.playerId,
        },
      });
    }
  }

  private sendEvent(payload: Record<string, unknown>) {
    this.broadcastRawPacket(payload);

    if (this.hasBackendApi && this.roomCode) {
      fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.room) {
            this.handleIncomingPacket({ type: 'room_state', room: data.room });
          }
        })
        .catch(() => {});
    }
  }

  private httpFastSyncThrottle = 0;

  private sendFastPacket(payload: Record<string, unknown>) {
    let sentOverRealtime = false;

    // 1. WebRTC DataChannel
    this.peerConnections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
          sentOverRealtime = true;
        } catch {
          // Ignore
        }
      }
    });

    // 2. WebSocket
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        sentOverRealtime = true;
      } catch {
        // Ignore
      }
    }

    // 3. BroadcastChannel
    if (this.localBroadcast) {
      try {
        this.localBroadcast.postMessage(payload);
      } catch {
        // Ignore
      }
    }

    // 4. Supabase Realtime
    if (this.supabaseChannel) {
      this.supabaseChannel.send({
        type: 'broadcast',
        event: 'mp_packet',
        payload,
      });
      sentOverRealtime = true;
    }

    // 5. HTTP fallback ONLY when neither WebSocket nor WebRTC is open (or for discrete actions as backup)
    if (this.hasBackendApi && this.roomCode && !sentOverRealtime) {
      const now = performance.now();
      const isDiscreteAction =
        payload.type === 'p2_input' &&
        Boolean((payload.input as MultiplayerInputPacket | undefined)?.action);

      if (isDiscreteAction || now - this.httpFastSyncThrottle > 120) {
        this.httpFastSyncThrottle = now;
        fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }
    }
  }

  private generateLocalCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  public disconnectTransports() {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.peerConnections.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    this.peerConnections.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    if (this.sse) {
      try {
        this.sse.close();
      } catch {
        // Ignore
      }
      this.sse = null;
    }
    if (this.localBroadcast) {
      try {
        this.localBroadcast.close();
      } catch {
        // Ignore
      }
      this.localBroadcast = null;
    }
    if (this.supabaseChannel && this.supabase) {
      try {
        this.supabase.removeChannel(this.supabaseChannel);
      } catch {
        // Ignore
      }
      this.supabaseChannel = null;
    }
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
