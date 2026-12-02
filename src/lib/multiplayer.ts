import { ref, onValue, onDisconnect, set, update, remove } from 'firebase/database';import { db } from '../firebase.js';
import { sanitizeCharacter, type CharacterId } from './avatar';
import type { BalconySeatId } from './world';


export type AnimState = 'idle' | 'walking' | 'sitting' | 'dancing';

export interface RemotePlayerState {
  id: string;
  name: string;
  character: CharacterId;
  x: number;
  y: number;
  z: number;
  rot: number;
  anim: AnimState;
  chatText: string;
  chatTs: number;
  hearts: number;
  // balcony cafe chair this player occupies; '' when standing
  seat: BalconySeatId | '';
}

const TOP = 'players';

export function getPlayerId(): string {
  let id = sessionStorage.getItem('museum-player-id');
  if (!id) {
    id = 'p_' + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem('museum-player-id', id);
  }
  return id;
}

export function joinRoom(playerId: string, name: string, character: CharacterId): void {
  if (!db) return;
  const r = ref(db, `${TOP}/${playerId}`);
  set(r, {
    name: name,
    character: character,
    x: 0,
    y: 0,
    z: 10,
    rot: Math.PI,
    anim: 'idle' as AnimState,
    chatText: '',
    chatTs: 0,
    hearts: 0,
  });
  onDisconnect(r).remove();
}

export function leaveRoom(playerId: string): void {
  if (!db) return;
  remove(ref(db, `${TOP}/${playerId}`));
}

export interface PlayerPatch {
  x?: number;
  y?: number;
  z?: number;
  rot?: number;
  anim?: AnimState;
  chatText?: string;
  chatTs?: number;
  hearts?: number;
  // set to a seat id to claim a chair, null to release it
  seat?: BalconySeatId | null;
}

export function updatePlayer(playerId: string, patch: PlayerPatch): void {
  if (!db) return;
  update(ref(db, `${TOP}/${playerId}`), patch);
}

export function sendMessage(playerId: string, text: string): void {
  updatePlayer(playerId, {
    chatText: text.trim().slice(0, 120),
    chatTs: Math.floor(Date.now() / 1000),
  });
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function normalize(id: string, v: Record<string, unknown>): RemotePlayerState {
  return {
    id,
    name: typeof v.name === 'string' && v.name.trim() ? v.name.slice(0, 20) : 'Guest',
    character: sanitizeCharacter(v.character),
    x: num(v.x, 0),
    y: num(v.y, 0),
    z: num(v.z, 10),
    rot: num(v.rot, 0),
    anim: v.anim === 'walking' || v.anim === 'sitting' || v.anim === 'dancing' ? v.anim : 'idle',
    chatText: typeof v.chatText === 'string' ? v.chatText : '',
    chatTs: num(v.chatTs, 0),
    hearts: num(v.hearts, 0),
    seat: v.seat === 'left' || v.seat === 'right' ? v.seat : '',
  };
}

export function subscribePlayers(selfId: string, cb: (players: RemotePlayerState[]) => void): () => void {
  if (!db) {
    cb([]);
    return () => {};
  }
  return onValue(
    ref(db, TOP),
    (snap) => {
      const out: RemotePlayerState[] = [];
      snap.forEach((child) => {
        const v = child.val();
        if (!v || child.key === selfId) return;
        out.push(normalize(child.key as string, v));
      });
      cb(out);
    },
    () => cb([]),
  );
}

export function subscribeBalconyDoor(cb: (open: boolean) => void): () => void {
  if (!db) {
    cb(false);
    return () => {};
  }
  return onValue(
    ref(db, 'balconyDoorOpen'),
    (snap) => cb(snap.val() === true),
    () => cb(false),
  );
}

export function setBalconyDoor(open: boolean): void {
  if (!db) return;
  void set(ref(db, 'balconyDoorOpen'), open);
}

export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  at: number;
}

export function sendChatMessage(author: string, text: string): void {
  if (!db) return;
  const trimmed = text.trim().slice(0, 240);
  if (!trimmed) return;
  const msg = { author: author.slice(0, 20), text: trimmed, at: Date.now() };
  const id = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  void set(ref(db, `chat/${id}`), msg);
}

export function subscribeChat(cb: (messages: ChatMessage[]) => void): () => void {
  if (!db) {
    cb([]);
    return () => {};
  }
  return onValue(
    ref(db, 'chat'),
    (snap) => {
      const out: ChatMessage[] = [];
      snap.forEach((child) => {
        const v = child.val();
        if (v && typeof v.text === 'string') {
          out.push({
            id: child.key ?? String(v.at),
            author: typeof v.author === 'string' ? v.author : 'Guest',
            text: v.text.slice(0, 240),
            at: typeof v.at === 'number' ? v.at : 0,
          });
        }
      });
      out.sort((a, b) => a.at - b.at);
      cb(out.slice(-30));
    },
    () => cb([]),
  );
}

