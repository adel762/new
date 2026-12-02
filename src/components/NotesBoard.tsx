import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { FLOOR_HALF } from '../lib/world';
import { orbitState } from '../lib/orbit';
import type { BoardNote } from '../lib/notes';

interface Props {
  notes: BoardNote[];
  onOpen: () => void;
}

const BOARD_W = 6.4;
const BOARD_H = 3.4;

function isRtl(text: string) {
  return /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F]/.test(text);
}

function NoteCard({ note, x, y }: { note: BoardNote; x: number; y: number }) {
  const rtl = isRtl(note.text);

  const lines = useMemo(() => {
    const words = note.text.split(/\s+/).filter(Boolean);
    const out: string[] = [];
    let line = '';
    for (const w of words) {
      const next = line ? line + ' ' + w : w;
      // Arabic glyphs are denser; allow slightly longer lines in RTL.
      if (next.length > (rtl ? 30 : 22)) {
        out.push(line);
        line = w;
      } else {
        line = next;
      }
      if (out.length >= 4) break;
    }
    if (out.length < 4 && line) out.push(line);
    return out.filter(Boolean).slice(0, 4);
  }, [note.text, rtl]);

  return (
    <group position={[x, y, 0.09]}>
      <mesh>
        <planeGeometry args={[1.15, 1.05]} />
        <meshStandardMaterial color={note.color} roughness={0.9} />
      </mesh>
      <Text
        position={[0, 0.3, 0.01]}
        fontSize={0.105}
        color="#2b1d14"
        fontWeight={700}
        anchorX="center"
        anchorY="top"
        maxWidth={1.02}
        lineHeight={1.28}
      >
        {lines.join('\n')}
      </Text>
      <Text
        position={[0, -0.36, 0.01]}
        fontSize={0.085}
        color="#2b1d14"
        fontWeight={700}
        anchorX="center"
      >
        — {note.author}
      </Text>
    </group>
  );
}

export default function NotesBoard({ notes, onOpen }: Props) {
  const shown = notes.slice(0, 8);
  const cols = 4;
  const cardW = 1.3;
  const cardH = 1.2;
  const startX = -((Math.min(shown.length, cols) - 1) * cardW) / 2;

  const open = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (orbitState.wasDrag) return;
    onOpen();
  };

  return (
    <group position={[0, 2.35, -FLOOR_HALF + 0.1]}>
      {/* linen-style board */}
      <mesh onClick={open}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <boxGeometry args={[BOARD_W, BOARD_H, 0.12]} />
        <meshStandardMaterial color="#e8ddc8" roughness={1} />
      </mesh>
      {/* wooden frame */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[BOARD_W + 0.24, BOARD_H + 0.24, 0.1]} />
        <meshStandardMaterial color="#8a5a3a" roughness={0.7} />
      </mesh>
      <Text position={[0, BOARD_H / 2 - 0.3, 0.1]} fontSize={0.3} color="#6b4a2f" anchorX="center">
        Our Notes
      </Text>

      {shown.map((n, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = startX + col * cardW;
        const y = 0.25 - row * cardH;
        return <NoteCard key={n.id} note={n} x={x} y={y} />;
      })}

      {shown.length === 0 && (
        <Text position={[0, -0.2, 0.1]} fontSize={0.16} color="#a08a6a" anchorX="center">
          Click to leave a note
        </Text>
      )}
    </group>
  );
}
