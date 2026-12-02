import { useEffect, useState } from 'react';
import { Heart, ArrowRight, Check } from 'lucide-react';
import AvatarPreview from './AvatarPreview';
import { CHARACTER_LIST, sanitizeCharacter, type CharacterId } from '../lib/avatar';

interface Props {
  onEnter: (character: CharacterId) => void;
}

const STORAGE_KEY = 'our-museum-character';

export default function StartScreen({ onEnter }: Props) {
  const [character, setCharacter] = useState<CharacterId | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setCharacter(sanitizeCharacter(JSON.parse(saved).character));
    } catch {
      // corrupted save — start with nothing selected
    }
  }, []);

  const pick = (id: CharacterId) => {
    setCharacter(id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ character: id }));
    } catch {
      // storage unavailable — continue without saving
    }
  };

  const active = CHARACTER_LIST.find((c) => c.id === character) ?? null;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-auto bg-gradient-to-br from-[#f7e2d8] via-[#f2e7dc] to-[#efd9cf] p-4">
      <Heart className="absolute left-[8%] top-[12%] text-[#f3b5c5]/50" size={40} fill="currentColor" />
      <Heart className="absolute right-[10%] top-[20%] text-[#e8a0a8]/40" size={28} fill="currentColor" />
      <Heart className="absolute bottom-[14%] left-[16%] text-[#e8a0a8]/35" size={24} fill="currentColor" />
      <Heart className="absolute bottom-[20%] right-[14%] text-[#f3b5c5]/45" size={34} fill="currentColor" />

      <div className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-white/60 bg-white/45 shadow-[0_20px_60px_rgba(150,100,80,0.25)] backdrop-blur-2xl md:flex-row">
        {/* preview */}
        <div className="relative h-80 md:h-auto md:w-1/2 bg-gradient-to-b from-[#fdf1e7]/60 to-[#f6ddd2]/60">
          {active && (
            <>
              <AvatarPreview key={active.id} character={active.id} />
              <div className="absolute bottom-3 left-0 right-0 text-center text-sm font-semibold text-[#7a5a48]">
                {active.name} · <span dir="rtl">{active.arabic}</span>
              </div>
            </>
          )}
        </div>

        {/* panel */}
        <div className="flex-1 p-7 md:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c98a6a]">Welcome to Our Museum</p>
          <h1 className="mt-1 text-3xl font-bold text-[#4a3226]" style={{ lineHeight: 1.15 }}>Youssef &amp; Wesal</h1>
          <p className="mt-2 text-sm text-[#7a5a48]">Who's visiting today? Pick your character and step inside.</p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CHARACTER_LIST.map((c) => {
              const selected = character === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => pick(c.id)}
                  className={`relative rounded-2xl border p-5 text-center transition ${
                    selected
                      ? 'border-[#e66a7e] bg-white/85 shadow-lg ring-2 ring-[#f3b5c5]/60'
                      : 'border-[#e5cfc0] bg-white/50 hover:bg-white/75 hover:shadow-md'
                  }`}
                >
                  {selected && (
                    <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#e66a7e] text-white shadow">
                      <Check size={14} />
                    </span>
                  )}
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-lg font-bold text-[#4a3226]">{c.name}</span>
                    <span className="text-xl text-[#c98a6a]" dir="rtl">{c.arabic}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            disabled={!active}
            onClick={() => active && onEnter(active.id)}
            className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition ${
              active
                ? 'bg-gradient-to-b from-[#f28ea8] to-[#e66a7e] text-white hover:brightness-105 hover:shadow-xl active:scale-[0.98]'
                : 'cursor-not-allowed bg-[#e5cfc0]/70 text-[#a08878]'
            }`}
          >
            Enter Our Museum <ArrowRight size={16} />
          </button>
          {!active && (
            <p className="mt-2 text-center text-xs text-[#a0785a]">Pick a character to unlock the door</p>
          )}
        </div>
      </div>
    </div>
  );
}
