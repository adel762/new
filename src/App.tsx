import { useCallback, useEffect, useRef, useState } from 'react';
import StartScreen from './components/StartScreen';
import Scene from './components/Scene';
import HUD from './components/HUD';
import { startMusic, stopMusic } from './lib/music';
import { useMemories, saveMemory } from './data/memories';
import { CHARACTERS, type CharacterId } from './lib/avatar';
import { isFirebaseConfigured } from './firebase.js';
import {
  getPlayerId,
  joinRoom,
  leaveRoom,
  sendChatMessage,
  subscribePlayers,
  subscribeChat,
  subscribeBalconyDoor,
  setBalconyDoor,
  type RemotePlayerState,
  type ChatMessage,
} from './lib/multiplayer';
import { subscribeNotes, saveNote, deleteNote, type BoardNote } from './lib/notes';
import type { BalconySeatId } from './lib/world';

export default function App() {
  const [character, setCharacter] = useState<CharacterId | null>(null);
  const [activeMemoryId, setActiveMemoryId] = useState<number | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [players, setPlayers] = useState<RemotePlayerState[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [notes, setNotes] = useState<BoardNote[]>([]);
  const [doorOpen, setDoorOpen] = useState(false);
  const [nearDoor, setNearDoor] = useState(false);
  const [mySeat, setMySeat] = useState<BalconySeatId | ''>('');
  const [seatNotice, setSeatNotice] = useState('');
  const [selfId, setSelfId] = useState('');
  const { memories } = useMemories();
  const heartsRef = useRef(0);
  const danceToggleRef = useRef<(() => void) | null>(null);
  const heartsSendRef = useRef<(() => void) | null>(null);

  const enterMuseum = useCallback((id: CharacterId) => {
    setCharacter(id);
    if (isFirebaseConfigured) {
      const pid = getPlayerId();
      setSelfId(pid);
      joinRoom(pid, CHARACTERS[id].name, id);
      subscribePlayers(pid, setPlayers);
      subscribeChat(setChat);
      subscribeNotes(setNotes);
      subscribeBalconyDoor(setDoorOpen);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (selfId) leaveRoom(selfId);
    };
  }, [selfId]);

  // which chairs the other visitors currently occupy (synced seat slots)
  const occupiedSeats = {
    left: players.some((p) => p.seat === 'left'),
    right: players.some((p) => p.seat === 'right'),
  };
  const notifySeatBlocked = useCallback((seat: BalconySeatId) => {
    setSeatNotice(seat === 'left' ? 'That chair is taken — try the one across the table' : 'That chair is taken — try the one across the table');
  }, []);
  useEffect(() => {
    if (!seatNotice) return;
    const t = setTimeout(() => setSeatNotice(''), 2200);
    return () => clearTimeout(t);
  }, [seatNotice]);

  const toggleMusic = () => {
    setMusicOn((on) => {
      if (on) stopMusic();
      else startMusic();
      return !on;
    });
  };

  const toggleBalconyDoor = useCallback(() => {
    setDoorOpen((open) => {
      setBalconyDoor(!open);
      return !open;
    });
  }, []);

  if (!character) {
    return <StartScreen onEnter={enterMuseum} />;
  }

  const activeMemory = activeMemoryId !== null ? memories.find((m) => m.id === activeMemoryId) ?? null : null;
  const modalOpen = activeMemory !== null || notesOpen;

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <Scene
        character={character}
        selfId={selfId}
        players={players}
        memories={memories}
        notes={notes}
        heartsRef={heartsRef}
        modalOpen={modalOpen}
        registerDanceToggle={(fn) => { danceToggleRef.current = fn; }}
        registerHeartsSend={(fn) => { heartsSendRef.current = fn; }}
        onOpenMemory={(id) => setActiveMemoryId(id)}
        onOpenNotes={() => setNotesOpen(true)}
        doorOpen={doorOpen}
        onToggleDoor={toggleBalconyDoor}
        onNearDoorChange={setNearDoor}
        occupiedSeats={occupiedSeats}
        mySeat={mySeat}
        onSeatChange={setMySeat}
        onSeatBlocked={notifySeatBlocked}
      />
      <div className="pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-[#fffaf3]/80 px-5 py-2 text-sm font-semibold text-[#7a5a48] shadow ring-1 ring-[#e5cfc0]/70 backdrop-blur">
        {CHARACTERS[character].name}&apos;s visit to Our Museum
        {players.length > 0 && (
          <span className="ml-2 text-[#c98a6a]">· {players.length + 1} exploring together</span>
        )}
      </div>
      {seatNotice && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 animate-[fadeIn_0.2s_ease-out] rounded-full bg-[#2a1c18]/80 px-4 py-1.5 text-xs font-medium text-[#ffe9c4] shadow-lg ring-1 ring-[#e5cfc0]/25 backdrop-blur">
          {seatNotice}
        </div>
      )}
      <HUD
        characterName={CHARACTERS[character].name}
        onHearts={() => {
          heartsRef.current += 1;
          heartsSendRef.current?.();
        }}
        onSendChat={(text) => sendChatMessage(CHARACTERS[character].name, text)}
        musicOn={musicOn}
        onToggleMusic={toggleMusic}
        chat={chat}
        activeMemory={activeMemory}
        notesOpen={notesOpen}
        notes={notes}
        onCloseMemory={() => setActiveMemoryId(null)}
        onCloseNotes={() => setNotesOpen(false)}
        onSaveMemory={saveMemory}
        onSaveNote={saveNote}
        onDeleteNote={deleteNote}
        doorOpen={doorOpen}
        nearDoor={nearDoor}
        onToggleDoor={toggleBalconyDoor}
      />
    </div>
  );
}
