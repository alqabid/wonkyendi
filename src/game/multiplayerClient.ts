import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import {
  MultiplayerInputPacket,
  MultiplayerMatchSnapshot,
  MultiplayerRoomState,
  RoomPlayerInfo,
  TeamChoiceId,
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

export class WonkyendiMultiplayerClient {
  private playerId: string;
  private slot: 'p1' | 'p2' = 'p1';
  private roomCode: string | null = null;
  private roomState: MultiplayerRoomState | null = null;
  private callbacks: MultiplayerCallbacks;

  // Built-in WebSocket + SSE + HTTP transport
  private ws: WebSocket | null = null;
  private sse: EventSource | null = null;
  private pollTimer: number | null = null;

  // Optional Supabase Realtime transport (active if VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY are configured)
  private supabase: SupabaseClient | null = null;
  private supabaseChannel: RealtimeChannel | null = null;

  // BroadcastChannel for ultra-low-latency same-device multi-tab testing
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

  public async createRoom(
    playerName: string,
    teamId: TeamChoiceId
  ): Promise<{ slot: 'p1' | 'p2'; room: MultiplayerRoomState } | null> {
    this.disconnectTransports();
    const cleanName =
      playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${this.playerId.slice(3, 7).toUpperCase()}`;

    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: this.playerId,
          playerName: cleanName,
          teamId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.callbacks.onError(data.error || 'Could not create room.');
        return null;
      }

      this.slot = data.slot;
      this.roomCode = data.room.roomCode;
      this.roomState = data.room;
      this.connectTransports(data.room.roomCode, this.slot, cleanName, teamId);
      this.callbacks.onRoomState(data.room);
      return { slot: this.slot, room: data.room };
    } catch {
      // Fallback if running purely static with Supabase Realtime
      if (this.supabase) {
        const code = this.generateLocalCode();
        const fallbackRoom: MultiplayerRoomState = {
          roomCode: code,
          status: 'lobby',
          matchSeed: Math.floor(Math.random() * 1_000_000),
          p1: {
            playerId: this.playerId,
            slot: 'p1',
            name: cleanName,
            teamId,
            ready: false,
            online: true,
            rematchRequested: false,
          },
          p2: null,
        };
        this.slot = 'p1';
        this.roomCode = code;
        this.roomState = fallbackRoom;
        this.connectTransports(code, 'p1', cleanName, teamId);
        this.callbacks.onRoomState(fallbackRoom);
        return { slot: 'p1', room: fallbackRoom };
      }
      this.callbacks.onError('Network error while creating multiplayer room.');
      return null;
    }
  }

  public async joinRoom(
    rawRoomCode: string,
    playerName: string,
    teamId: TeamChoiceId
  ): Promise<{ slot: 'p1' | 'p2'; room: MultiplayerRoomState } | null> {
    this.disconnectTransports();
    const roomCode = rawRoomCode.trim().toUpperCase();
    if (!roomCode) {
      this.callbacks.onError('Please enter a valid 6-character room code.');
      return null;
    }
    const cleanName =
      playerName.trim().length > 0
        ? playerName.trim().slice(0, 22)
        : `Guest_${this.playerId.slice(3, 7).toUpperCase()}`;

    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          playerId: this.playerId,
          playerName: cleanName,
          teamId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.callbacks.onError(data.error || 'Could not join room.');
        return null;
      }

      this.slot = data.slot;
      this.roomCode = data.room.roomCode;
      this.roomState = data.room;
      this.connectTransports(data.room.roomCode, this.slot, cleanName, teamId);
      this.callbacks.onRoomState(data.room);
      return { slot: this.slot, room: data.room };
    } catch {
      if (this.supabase) {
        const fallbackRoom: MultiplayerRoomState = {
          roomCode,
          status: 'lobby',
          matchSeed: Math.floor(Math.random() * 1_000_000),
          p1: null,
          p2: {
            playerId: this.playerId,
            slot: 'p2',
            name: cleanName,
            teamId,
            ready: false,
            online: true,
            rematchRequested: false,
          },
        };
        this.slot = 'p2';
        this.roomCode = roomCode;
        this.roomState = fallbackRoom;
        this.connectTransports(roomCode, 'p2', cleanName, teamId);
        this.callbacks.onRoomState(fallbackRoom);
        return { slot: 'p2', room: fallbackRoom };
      }
      this.callbacks.onError('Network error while joining room.');
      return null;
    }
  }

  public updateLobby(teamId: TeamChoiceId, ready: boolean, name?: string) {
    if (!this.roomCode) return;
    const payload = {
      type: 'update_lobby',
      playerId: this.playerId,
      slot: this.slot,
      teamId,
      ready,
      name,
    };
    this.sendEvent(payload);
  }

  public forceStartMatch() {
    if (!this.roomCode) return;
    this.sendEvent({
      type: 'force_start_match',
      playerId: this.playerId,
      slot: this.slot,
    });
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
    this.sendEvent({
      type: 'request_rematch',
      playerId: this.playerId,
      slot: this.slot,
    });
  }

  public returnToLobby() {
    if (!this.roomCode) return;
    this.sendEvent({
      type: 'return_to_lobby',
      playerId: this.playerId,
      slot: this.slot,
    });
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

  private connectTransports(
    roomCode: string,
    slot: 'p1' | 'p2',
    playerName: string,
    teamId: TeamChoiceId
  ) {
    // 1. WebSocket connection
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

    // 2. Server-Sent Events (SSE) stream as resilient proxy fallback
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

    // 3. Same-origin BroadcastChannel for instant zero-latency multi-tab testing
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

    // 4. Optional Supabase Realtime Channel (Broadcast + Presence)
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
              ready: false,
              online: true,
            });
          }
        });

      this.supabaseChannel = channel;
    }

    // 5. Lightweight state sync poll (catches missed packets if WS is still connecting)
    this.pollTimer = window.setInterval(async () => {
      if (!this.roomCode) return;
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}`);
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
          this.callbacks.onMatchSnapshot(data.latestSnapshot);
        } else if (this.slot === 'p1' && data.latestP2Input) {
          this.callbacks.onRemoteP2Input(data.latestP2Input);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 850);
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
            ready: Boolean(item.ready),
            online: true,
            rematchRequested: Boolean(item.rematchRequested),
          });
        }
      }
    }
    const p1 = entries.find((e) => e.slot === 'p1') || this.roomState.p1;
    const p2 = entries.find((e) => e.slot === 'p2') || this.roomState.p2;
    this.roomState = {
      ...this.roomState,
      p1,
      p2,
    };
    this.callbacks.onRoomState(this.roomState);
  }

  private lastReceivedSnapshotSeq = -1;
  private lastReceivedInputSeq = -1;

  private handleIncomingPacket(msg: Record<string, unknown>) {
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'room_state': {
        const room = msg.room as MultiplayerRoomState;
        if (room) {
          const prevStatus = this.roomState?.status;
          this.roomState = room;
          // Update our slot if we were promoted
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
          this.callbacks.onRoomState(room);
          this.callbacks.onRematchStart(room);
        }
        break;
      }
      case 'p2_input': {
        if (this.slot !== 'p1') return;
        const input = msg.input as MultiplayerInputPacket;
        if (input && (input.seq >= this.lastReceivedInputSeq || input.action)) {
          this.lastReceivedInputSeq = input.seq;
          this.callbacks.onRemoteP2Input(input);
        }
        break;
      }
      case 'match_snapshot': {
        if (this.slot !== 'p2') return;
        const snapshot = msg.snapshot as MultiplayerMatchSnapshot;
        if (snapshot && snapshot.seq >= this.lastReceivedSnapshotSeq) {
          this.lastReceivedSnapshotSeq = snapshot.seq;
          this.callbacks.onMatchSnapshot(snapshot);
        }
        break;
      }
    }
  }

  private sendEvent(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {
        // Ignore
      }
    }
    if (this.localBroadcast) {
      try {
        this.localBroadcast.postMessage(payload);
      } catch {
        // Ignore
      }
    }
    if (this.supabaseChannel) {
      this.supabaseChannel.send({
        type: 'broadcast',
        event: 'mp_packet',
        payload,
      });
    }
    if (this.roomCode) {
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
    let sentOverWs = false;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        sentOverWs = true;
      } catch {
        // Ignore
      }
    }
    if (this.localBroadcast) {
      try {
        this.localBroadcast.postMessage(payload);
      } catch {
        // Ignore
      }
    }
    if (this.supabaseChannel) {
      this.supabaseChannel.send({
        type: 'broadcast',
        event: 'mp_packet',
        payload,
      });
    }

    // If WebSocket isn't open (or has a discrete action), also push via HTTP at up to ~12Hz
    const now = performance.now();
    const isDiscreteAction =
      payload.type === 'p2_input' &&
      Boolean((payload.input as MultiplayerInputPacket | undefined)?.action);

    if (
      this.roomCode &&
      (!sentOverWs || isDiscreteAction || now - this.httpFastSyncThrottle > 120)
    ) {
      this.httpFastSyncThrottle = now;
      fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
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
