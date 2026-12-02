import { useEffect, useRef, useState } from 'react';
import { Heart, Maximize, MessageCircle, Minimize, Minus, Music, Pause, Send, X, DoorOpen } from 'lucide-react';
import type { Memory } from '../data/memories';
import type { BoardNote } from '../lib/notes';
import type { ChatMessage } from '../lib/multiplayer';
import MemoryModal from './MemoryModal';
import NotesModal from './NotesModal';

interface Props {
  characterName: string;
  onHearts: () => void;
  onSendChat: (text: string) => void;
  musicOn: boolean;
  onToggleMusic: () => void;
  chat: ChatMessage[];
  activeMemory: Memory | null;
  notesOpen: boolean;
  notes: BoardNote[];
  onCloseMemory: () => void;
  onCloseNotes: () => void;
  onSaveMemory: (m: Memory) => Promise<void>;
  onSaveNote: (n: BoardNote) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  doorOpen: boolean;
  nearDoor: boolean;
  onToggleDoor: () => void;
}

export default function HUD(props: Props) {
  const {
    characterName, onHearts, onSendChat, musicOn, onToggleMusic,
    chat, activeMemory, notesOpen, notes,
    onCloseMemory, onCloseNotes, onSaveMemory, onSaveNote, onDeleteNote,
    doorOpen, nearDoor, onToggleDoor,
  } = props;
  const [draft, setDraft] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  };

  // Ignore the messages already loaded on first mount, then count arrivals while collapsed.
  useEffect(() => {
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(chat.map((m) => m.id));
      return;
    }
    if (!chatOpen) {
      const fresh = chat.filter((m) => !seenIdsRef.current!.has(m.id)).length;
      if (fresh > 0) setUnread((u) => u + fresh);
    }
    for (const m of chat) seenIdsRef.current.add(m.id);
  }, [chat, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      setUnread(0);
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    }
  }, [chatOpen]);

  useEffect(() => {
    if (chatOpen && listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [chat.length, chatOpen]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onSendChat(t);
    setDraft('');
  };

  if (activeMemory) {
    return <MemoryModal memory={activeMemory} onHome={onCloseMemory} onSave={onSaveMemory} />;
  }

  if (notesOpen) {
    return (
      <NotesModal
        notes={notes}
        me={characterName}
        onHome={onCloseNotes}
        onSave={onSaveNote}
        onDelete={onDeleteNote}
      />
    );
  }

  return (
    <>
      {/* fullscreen toggle — top right */}
      <button
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        className="fixed right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-white/60 bg-[#fffaf3]/70 text-[#7a5a48] shadow-lg ring-1 ring-[#e5cfc0]/50 backdrop-blur-xl transition hover:bg-white/90 active:scale-95"
      >
        {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
      </button>

      {/* chat: compact floating button, expands into the panel above it */}
      <div className="fixed bottom-6 left-6 z-20 flex flex-col items-start gap-2">
        {chatOpen && (
          <div className="chat-panel pointer-events-auto flex w-72 flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/45 shadow-xl ring-1 ring-[#e5cfc0]/50 backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/50 px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#7a5a48]">
                <MessageCircle size={13} /> Chat
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setChatOpen(false)}
                  aria-label="Minimize chat"
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-[#a0785a] transition hover:bg-white/70 hover:text-[#4a3226] active:scale-90"
                >
                  <Minus size={13} />
                </button>
                <button
                  onClick={() => { setChatOpen(false); setDraft(''); }}
                  aria-label="Close chat"
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-[#a0785a] transition hover:bg-white/70 hover:text-[#4a3226] active:scale-90"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
            <div ref={listRef} className="max-h-56 overflow-y-auto flex flex-col gap-2 p-3">
              {chat.length === 0 ? (
                <p className="px-1 py-1 text-xs text-[#a0785a]">Say hello to {characterName === 'Wesal' ? 'Youssef' : 'Wesal'}...</p>
              ) : (
                chat.map((m) => (
                  <div key={m.id} className="max-w-[92%] rounded-2xl rounded-bl-sm bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-[#e5cfc0]/60">
                    <span className="mr-1.5 text-[11px] font-bold text-[#c98a6a]">{m.author}</span>
                    <span className="text-[13px] leading-relaxed text-[#4a3226]" dir="auto">{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center gap-2 border-t border-white/50 p-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit();
                  e.stopPropagation();
                }}
                placeholder="Say something sweet..."
                maxLength={240}
                dir="auto"
                className="w-full rounded-xl bg-white/70 px-3 py-2 text-sm text-[#4a3226] placeholder-[#c9a896] outline-none ring-1 ring-[#e5cfc0]/60 focus:ring-[#e6a8b8]"
              />
              <button
                onClick={submit}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#f28ea8] to-[#e66a7e] text-white shadow-md transition hover:brightness-105 active:scale-95"
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        )}

        <button
          onClick={() => setChatOpen((o) => !o)}
          className="pointer-events-auto relative flex items-center gap-2 rounded-2xl border border-white/60 bg-[#fffaf3]/70 px-4 py-2.5 text-sm font-semibold text-[#7a5a48] shadow-xl ring-1 ring-[#e5cfc0]/50 backdrop-blur-xl transition hover:bg-white/90 active:scale-95"
        >
          <MessageCircle size={16} />
          Chat
          {unread > 0 && (
            <span className="chat-badge absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#f0567e] to-[#e03a63] px-1.5 text-[11px] font-bold text-white shadow-md">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </div>

      {/* bottom-center HUD */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 pb-6">
        {nearDoor && (
          <button
            onClick={onToggleDoor}
            className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/60 bg-[#1c2733]/75 px-5 py-2.5 text-sm font-semibold text-[#ffe9c4] shadow-xl ring-1 ring-[#e5cfc0]/30 backdrop-blur-xl transition hover:bg-[#1c2733]/90 active:scale-95"
          >
            <DoorOpen size={16} />
            {doorOpen ? 'Close Balcony' : 'Open Balcony'}
          </button>
        )}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/60 bg-[#fffaf3]/70 p-2 shadow-xl ring-1 ring-[#e5cfc0]/50 backdrop-blur-xl">
          <button
            onClick={onHearts}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#f7a8bc] to-[#ef7fa0] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-105 hover:shadow-lg active:scale-95"
          >
            <Heart size={16} fill="currentColor" /> Send Hearts
          </button>
          <button
            onClick={onToggleMusic}
            aria-label={musicOn ? 'Turn music off' : 'Turn music on'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition active:scale-95 ${
              musicOn
                ? 'border-[#e5cfc0] bg-[#f3e2c8] text-[#8a5a3a]'
                : 'border-[#e5cfc0] bg-white/80 text-[#a0785a] hover:bg-white'
            }`}
          >
            {musicOn ? <Pause size={16} /> : <Music size={16} />}
          </button>
        </div>
      </div>
    </>
  );
}
