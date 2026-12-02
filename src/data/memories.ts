import { useEffect, useRef, useState } from 'react';
import { ref, onValue, set, get } from 'firebase/database';
import { db, isFirebaseConfigured } from '../firebase.js';

export interface Memory {
  id: number;
  title: string;
  date: string;
  message: string;
  imageUrl: string;
}

export const MEMORY_SLOTS = 14;

// Original gallery content, used to seed Firebase the first time.
export const seedMemories: Memory[] = [
  { id: 1, title: 'بداية حكايتنا', date: '2026', message: 'اكتب هنا الكلام اللي عايزه يظهر لما تضغط على الصورة الأولى.', imageUrl: '/photos/1.jpeg' },
  { id: 2, title: 'أحلى ذكرى', date: '2026', message: 'اكتب هنا الكلام بتاع الصورة التانية.', imageUrl: '/photos/2.jpg' },
  { id: 3, title: 'Our Little Picnic', date: 'June 2023', message: 'Strawberries, a checkered blanket, and you laughing with your mouth full. Perfect.', imageUrl: '' },
  { id: 4, title: 'Dancing in the Rain', date: 'Autumn 2023', message: 'No music, no plan, just rain and us. I would dance in every storm with you.', imageUrl: '' },
  { id: 5, title: 'Morning Light', date: 'Winter 2024', message: 'The first morning we woke up and it already felt like home. It still does.', imageUrl: '' },
  { id: 6, title: 'The Road Trip', date: 'Spring 2024', message: 'Two thousand miles, one playlist, and the best company I could ever ask for.', imageUrl: '' },
  { id: 7, title: 'Anniversary Dinner', date: 'Summer 2024', message: 'Candles, candlelight, and the way you looked at me across the table. Unforgettable.', imageUrl: '' },
  { id: 8, title: 'Today and Always', date: 'Every Day', message: 'Every moment with you becomes my favorite one. Here is to all the ones still coming.', imageUrl: '' },
  { id: 9, title: '', date: '', message: '', imageUrl: '' },
  { id: 10, title: '', date: '', message: '', imageUrl: '' },
  { id: 11, title: '', date: '', message: '', imageUrl: '' },
  { id: 12, title: '', date: '', message: '', imageUrl: '' },
  { id: 13, title: '', date: '', message: '', imageUrl: '' },
  { id: 14, title: '', date: '', message: '', imageUrl: '' },
];

function sanitize(raw: unknown): Memory | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  const id = typeof v.id === 'number' ? v.id : Number(v.id);
  if (!Number.isFinite(id)) return null;
  return {
    id,
    title: typeof v.title === 'string' ? v.title.slice(0, 80) : '',
    date: typeof v.date === 'string' ? v.date.slice(0, 40) : '',
    message: typeof v.message === 'string' ? v.message.slice(0, 600) : '',
    imageUrl: typeof v.imageUrl === 'string' ? v.imageUrl : '',
  };
}

export async function saveMemory(memory: Memory): Promise<void> {
  if (!db) return;
  await set(ref(db, `memories/${memory.id}`), memory);
}

// Resizes/compresses an image file to fit 800px, returns a JPEG data URL.
export function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('could not read image'));
    };
    img.src = url;
  });
}

export function useMemories(): { memories: Memory[]; loading: boolean; offline: boolean } {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const seeded = useRef(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setMemories(seedMemories.map((m) => ({ ...m })));
      setLoading(false);
      return;
    }
    const node = ref(db as import('firebase/database').Database, 'memories');
    get(node)
      .then((snap) => {
        if (!snap.exists() && !seeded.current) {
          seeded.current = true;
          for (const m of seedMemories) {
            void set(ref(db as import('firebase/database').Database, `memories/${m.id}`), m);
          }
        }
      })
      .catch(() => {});
    const unsub = onValue(
      node,
      (snapshot) => {
        const byId = new Map<number, Memory>();
        snapshot.forEach((child) => {
          const m = sanitize(child.val());
          if (m) byId.set(m.id, m);
        });
        const list: Memory[] = [];
        for (let i = 1; i <= MEMORY_SLOTS; i++) {
          list.push(byId.get(i) ?? { id: i, title: '', date: '', message: '', imageUrl: '' });
        }
        setMemories(list);
        setLoading(false);
      },
      () => {
        setMemories(seedMemories.map((m) => ({ ...m })));
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  return { memories, loading, offline: !isFirebaseConfigured };
}
