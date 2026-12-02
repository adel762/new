import { useRef, useState } from 'react';
import { ImagePlus, Pencil, X } from 'lucide-react';
import { fileToCompressedDataUrl, type Memory } from '../data/memories';

interface Props {
  memory: Memory;
  onHome: () => void;
  onSave: (m: Memory) => Promise<void>;
}

const inputCls =
  'w-full rounded-xl border border-[#e5cfc0] bg-white/80 px-4 py-2.5 text-[#4a3226] placeholder-[#c9a896] outline-none transition focus:border-[#e66a7e] focus:ring-2 focus:ring-[#f3b5c5]/50';

export default function MemoryModal({ memory, onHome, onSave }: Props) {
  const filled = Boolean(memory.imageUrl);
  const [editing, setEditing] = useState(!filled);
  const [title, setTitle] = useState(memory.title);
  const [date, setDate] = useState(memory.date);
  const [message, setMessage] = useState(memory.message);
  const [image, setImage] = useState(memory.imageUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setTitle(memory.title);
    setDate(memory.date);
    setMessage(memory.message);
    setImage(memory.imageUrl);
    setError('');
    setEditing(true);
  };

  const pickFile = async (f: File | undefined) => {
    if (!f) return;
    setError('');
    try {
      setImage(await fileToCompressedDataUrl(f));
    } catch {
      setError('Could not read that image — try another file.');
    }
  };

  const save = async () => {
    if (!title.trim() && !message.trim() && !image) {
      setError('Add at least a photo, a title, or a message.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        id: memory.id,
        title: title.trim().slice(0, 80),
        date: date.trim().slice(0, 40),
        message: message.trim().slice(0, 600),
        imageUrl: image,
      });
      onHome();
    } catch {
      setError('Saving failed — check the connection and try again.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2a1a14]/60 p-4 backdrop-blur-sm" onClick={saving ? undefined : onHome}>
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[#fffaf3]/95 shadow-2xl ring-1 ring-[#e5cfc0]"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'modalIn 260ms ease-out' }}
      >
        {editing ? (
          <div className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#4a3226]">Memory {memory.id}</h2>
              <button
                onClick={filled ? startEdit : onHome}
                className="rounded-full bg-[#f3e2c8] p-2 text-[#7a5a48] transition hover:scale-105"
                aria-label={filled ? 'Back to photo' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>

            <button
              onClick={() => fileRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#e5cfc0] bg-[#fdf1e7]/60 transition hover:border-[#e66a7e]"
            >
              {image ? (
                <img src={image} alt="preview" className="w-full max-h-[55vh] object-contain" />
              ) : (
                <span className="flex flex-col items-center gap-2 py-16 text-[#a0785a]">
                  <ImagePlus size={28} />
                  <span className="text-sm font-medium">Upload a photo</span>
                  <span className="text-xs">JPG or PNG, resized automatically</span>
                </span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void pickFile(e.target.files?.[0])}
            />
            {image && (
              <button
                onClick={() => setImage('')}
                className="mt-2 text-xs font-semibold text-[#c98a6a] hover:text-[#e66a7e]"
              >
                Remove photo
              </button>
            )}

            <div className="mt-4 space-y-3">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. بداية حكايتنا)" maxLength={80} className={inputCls} dir="auto" />
              <input value={date} onChange={(e) => setDate(e.target.value)} placeholder="Date (e.g. June 2023)" maxLength={40} className={inputCls} dir="auto" />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your romantic message..." maxLength={600} rows={4} className={inputCls + ' resize-none'} dir="auto" />
            </div>

            {error && <p className="mt-2 text-xs font-semibold text-[#c0453f]">{error}</p>}

            <button
              onClick={save}
              disabled={saving}
              className={`mt-4 flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition ${
                saving ? 'cursor-wait bg-[#e5cfc0]/70 text-[#a08878]' : 'bg-gradient-to-b from-[#f28ea8] to-[#e66a7e] text-white hover:brightness-105 active:scale-[0.98]'
              }`}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        ) : (
          <div>
            <div className="relative flex items-center justify-center bg-[#fdf1e7]/70">
              <img src={memory.imageUrl} alt={memory.title} className="w-full max-h-[55vh] object-contain" />
              <button
                onClick={onHome}
                className="absolute right-3 top-3 rounded-full bg-[#fffaf3]/90 p-2 text-[#7a5a48] shadow transition hover:scale-105"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4">
              {memory.date && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c98a6a]">{memory.date}</p>}
              <h2 className="mt-1 text-2xl font-bold text-[#4a3226]" style={{ lineHeight: 1.2 }} dir="auto">{memory.title}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#7a5a48]" dir="auto">{memory.message}</p>
              <button
                onClick={startEdit}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5cfc0] bg-white/70 px-5 py-2.5 text-sm font-bold text-[#7a5a48] transition hover:bg-white active:scale-[0.98]"
              >
                <Pencil size={15} /> Edit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
