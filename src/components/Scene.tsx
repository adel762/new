import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import Museum from './Museum';
import GlbAvatar from './GlbAvatar';
import CameraRig from './CameraRig';
import FloatingHearts from './FloatingHearts';
import RemotePlayers from './RemotePlayers';
import MultiplayerSync from './MultiplayerSync';
import { InputState, type CharacterController } from '../lib/input';
import { updatePlayer, type RemotePlayerState } from '../lib/multiplayer';
import { BALCONY_CHAIR_SEATS, type BalconySeatId } from '../lib/world';
import { type CharacterId } from '../lib/avatar';
import type { Memory } from '../data/memories';
import type { BoardNote } from '../lib/notes';

interface Props {
  character: CharacterId;
  selfId: string;
  players: RemotePlayerState[];
  memories: Memory[];
  notes: BoardNote[];
  heartsRef: React.MutableRefObject<number>;
  registerDanceToggle: (fn: () => void) => void;
  registerHeartsSend: (fn: () => void) => void;
  onOpenMemory: (id: number) => void;
  onOpenNotes: () => void;
  modalOpen: boolean;
  doorOpen: boolean;
  onToggleDoor: () => void;
  onNearDoorChange: (near: boolean) => void;
  occupiedSeats: { left: boolean; right: boolean };
  mySeat: BalconySeatId | '';
  onSeatChange: (seat: BalconySeatId | '') => void;
  onSeatBlocked: (seat: BalconySeatId) => void;
}

export default function Scene({ character, selfId, players, memories, notes, heartsRef, registerDanceToggle, registerHeartsSend, onOpenMemory, onOpenNotes, modalOpen, doorOpen, onToggleDoor, onNearDoorChange, occupiedSeats, mySeat, onSeatChange, onSeatBlocked }: Props) {
  const input = useRef(new InputState()).current;
  const controller = useRef<CharacterController>({
    position: new THREE.Vector3(0, 0, 10),
    heading: Math.PI,
    mode: 'walk',
    danceTime: 0,
  }).current;
  const playerGroupRef = useRef<THREE.Group | null>(null);
  const speedRef = useRef(0);
  const sittingRef = useRef(false);
  // chair occupancy — refs so the sit handlers never read stale props
  const occupiedRef = useRef(occupiedSeats);
  occupiedRef.current = occupiedSeats;
  const mySeatRef = useRef(mySeat);
  mySeatRef.current = mySeat;
  const seatChangeRef = useRef(onSeatChange);
  seatChangeRef.current = onSeatChange;
  const seatBlockedRef = useRef(onSeatBlocked);
  seatBlockedRef.current = onSeatBlocked;
  // set by a chair click on the player's own chair; CameraRig runs the stand-up
  const standSignalRef = useRef(false);
  const avatarPosRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 10 });
  const localHearts = useRef(0);

  useEffect(() => input.attach(() => modalOpen), [input, modalOpen]);

  registerDanceToggle(() => {
    input.dancePressed = true;
  });

  registerHeartsSend(() => {
    localHearts.current += 1;
    updatePlayer(selfId, { hearts: localHearts.current });
  });

  // Claim a free chair: sync the seat slot, then seat the avatar on it.
  const claimChair = (seat: BalconySeatId) => {
    const s = BALCONY_CHAIR_SEATS[seat];
    sittingRef.current = true;
    controller.mode = 'sit';
    controller.position.x = s.x;
    controller.position.z = s.z;
    controller.position.y = s.y;
    controller.heading = s.heading;
    controller.danceTime = 0;
    speedRef.current = 0;
    mySeatRef.current = seat;
    seatChangeRef.current(seat);
    updatePlayer(selfId, { seat });
  };

  // Try to sit on a balcony chair (click or E near the table). Falls back to
  // the chair across the table when the preferred one is taken; reports a
  // block when both are occupied.
  const tryChairSit = (preferred: BalconySeatId): boolean => {
    const other: BalconySeatId = preferred === 'left' ? 'right' : 'left';
    if (!occupiedRef.current[preferred]) {
      claimChair(preferred);
      return true;
    }
    if (!occupiedRef.current[other]) {
      claimChair(other);
      return true;
    }
    seatBlockedRef.current(preferred);
    return false;
  };

  const handleChairClick = (seat: BalconySeatId) => {
    if (mySeatRef.current === seat) {
      standSignalRef.current = true;
    } else if (occupiedRef.current[seat]) {
      seatBlockedRef.current(seat);
    } else {
      claimChair(seat);
    }
  };

  return (
    <Canvas shadows camera={{ position: [0, 6, 16], fov: 55 }} dpr={[1, 2]}>
      <color attach="background" args={['#2a1f18']} />
      <fog attach="fog" args={['#3a2c22', 26, 60]} />
      <ambientLight intensity={0.3} color="#ffe4c8" />
      <directionalLight position={[8, 14, 6]} intensity={0.5} color="#fff1dc" castShadow />
      <pointLight position={[0, 5, 8]} intensity={30} color="#ffd9b0" distance={22} />

      <Museum
        memories={memories}
        notes={notes}
        onOpenNotes={onOpenNotes}
        onSelect={(m) => onOpenMemory(m.id)}
        doorOpen={doorOpen}
        onToggleDoor={onToggleDoor}
        occupiedSeats={occupiedSeats}
        mySeat={mySeat}
        onChairClick={handleChairClick}
      />
      <group ref={playerGroupRef}>
        <GlbAvatar character={character} controller={controller} speedRef={speedRef} groupRef={playerGroupRef} />
      </group>
      <CameraRig
        input={input}
        controller={controller}
        sittingRef={sittingRef}
        speedRef={speedRef}
        character={character}
        orbitEnabled={() => !modalOpen}
        doorOpen={doorOpen}
        onToggleDoor={onToggleDoor}
        onNearDoorChange={onNearDoorChange}
        onChairSit={tryChairSit}
        onSeatRelease={() => {
          mySeatRef.current = '';
          seatChangeRef.current('');
          updatePlayer(selfId, { seat: null });
        }}
        standSignalRef={standSignalRef}
        onMove={(x, z) => { avatarPosRef.current.x = x; avatarPosRef.current.z = z; }}
      />
      <MultiplayerSync selfId={selfId} controller={controller} speedRef={speedRef} mySeat={mySeat} />
      <RemotePlayers players={players} />
      <FloatingHearts spawnSignalRef={heartsRef} avatarPosRef={avatarPosRef} />
    </Canvas>
  );
}
