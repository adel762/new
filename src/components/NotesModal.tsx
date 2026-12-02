import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { NOTE_COLORS, type BoardNote } from '../lib/notes';

interface Props {
  notes: BoardNote[];
  me: string;
  onHome: () => void;
  onSave: (note: BoardNote) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function NotesModal({ notes, me, onHome, onSave, onDelete }: Props) {
  const [text, setText] = useState('');
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!text.trim()) return;
    setSaving(true);
    try {
      const { makeNote } = await import('../lib/notes');
      await onSave(makeNote(me, text, color));
      setText('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2a1a14]/60 p-4 backdrop-blur-sm" onClick={onHome}>
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#fffaf3]/95 shadow-2xl ring-1 ring-[#e5cfc0]"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'modalIn 260ms ease-out' }}
      >
        <div className="flex items-center justify-between border-b border-[#e5cfc0] px-6 py-4">
          <h2 className="text-xl font-bold text-[#4a3226]">Our Notes</h2>
          <button onClick={onHome} className="rounded-full bg-[#f3e2c8] p-2 text-[#7a5a48] transition hover:scale-105" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {notes.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#a0785a]">No notes yet — leave the first one.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {notes.slice().reverse().map((n) => (
                <div
                  key={n.id}
                  className="relative rounded-xl p-3 shadow-md"
                  style={{ backgroundColor: n.color, minHeight: '84px' }}
                >
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#4a3226]" dir="auto">{n.text}</p>
                  <p className="mt-2 text-[11px] font-semibold text-[#8a6a50]">— {n.author}</p>
                  {n.author === me && (
                    <button
                      onClick={() => void onDelete(n.id)}
                      aria-label="Delete note"
                      className="absolute right-2 top-2 rounded-full bg-white/70 p-1 text-[#a0785a] transition hover:scale-110 hover:text-[#c0453f]"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[#e5cfc0] px-6 py-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a little note..."
            maxLength={200}
            rows={2}
            dir="auto"
            className="w-full resize-none rounded-xl border border-[#e5cfc0] bg-white/80 px-4 py-2.5 text-[#4a3226] placeholder-[#c9a896] outline-none transition focus:border-[#e66a7e] focus:ring-2 focus:ring-[#f3b5c5]/50"
          />
          <div className="mt-3 flex items-center justify-between">
            <div className="flex gap-2">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  aria-label={`Pick color ${c}`}
                  className={`h-7 w-7 rounded-full transition ${color === c ? 'ring-2 ring-[#e66a7e] ring-offset-2' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              onClick={() => void add()}
              disabled={saving || !text.trim()}
              className={`rounded-xl px-5 py-2 text-sm font-bold shadow transition ${
                saving || !text.trim()
                  ? 'cursor-not-allowed bg-[#e5cfc0]/70 text-[#a08878]'
                  : 'bg-gradient-to-b from-[#f28ea8] to-[#e66a7e] text-white hover:brightness-105 active:scale-95'
              }`}
            >
              {saving ? 'Saving...' : 'Pin Note'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
