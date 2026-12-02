import { ref, onValue, set, remove } from 'firebase/database';
import { db, isFirebaseConfigured } from '../firebase.js';

export interface BoardNote {
  id: string;
  author: string;
  text: string;
  color: string;
  createdAt: number;
}

export const NOTE_COLORS = ['#fde68a', '#fbcfe8', '#bbf7d0', '#bfdbfe', '#e9d5ff', '#fed7aa'];

export function subscribeNotes(cb: (notes: BoardNote[]) => void): () => void {
  if (!isFirebaseConfigured) {
    cb([]);
    return () => {};
  }
  return onValue(
    ref(db as import('firebase/database').Database, 'boardNotes'),
    (snap) => {
      const out: BoardNote[] = [];
      snap.forEach((child) => {
        const v = child.val();
        if (!v || typeof v.text !== 'string' || !v.text.trim()) return;
        out.push({
          id: child.key ?? String(v.createdAt),
          author: typeof v.author === 'string' ? v.author.slice(0, 20) : 'Guest',
          text: v.text.slice(0, 200),
          color: typeof v.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.color) ? v.color : NOTE_COLORS[0],
          createdAt: typeof v.createdAt === 'number' ? v.createdAt : 0,
        });
      });
      out.sort((a, b) => a.createdAt - b.createdAt);
      cb(out.slice(-12));
    },
    () => cb([]),
  );
}

export async function saveNote(note: BoardNote): Promise<void> {
  if (!isFirebaseConfigured) return;
  await set(ref(db as import('firebase/database').Database, `boardNotes/${note.id}`), note);
}

export async function deleteNote(id: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  await remove(ref(db as import('firebase/database').Database, `boardNotes/${id}`));
}

export function makeNote(author: string, text: string, color: string): BoardNote {
  return {
    id: 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    author: author.slice(0, 20),
    text: text.trim().slice(0, 200),
    color,
    createdAt: Date.now(),
  };
}
