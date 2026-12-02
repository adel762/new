import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Memory } from '../data/memories';
import type { BoardNote } from '../lib/notes';
import NotesBoard from './NotesBoard';
import Balcony from './Balcony';
import { orbitState } from '../lib/orbit';
import { FLOOR_HALF, WALL_HEIGHT, type BalconySeatId } from '../lib/world';
import { makeParquetTexture, makeWallTexture } from '../lib/textures';

interface Props {
  memories: Memory[];
  notes: BoardNote[];
  onOpenNotes: () => void;
  onSelect: (memory: Memory) => void;
  doorOpen: boolean;
  onToggleDoor: () => void;
  occupiedSeats: { left: boolean; right: boolean };
  mySeat: BalconySeatId | '';
  onChairClick: (seat: BalconySeatId) => void;
}

function LuxuryFrame({ memory, position, rotationY, onSelect }: { memory: Memory; position: [number, number, number]; rotationY: number; onSelect: () => void }) {
  const [hovered, setHovered] = useState(false);
  const filled = Boolean(memory.imageUrl);
  const texture = useMemo(
    () => (filled ? new THREE.TextureLoader().load(memory.imageUrl) : null),
    [filled, memory.imageUrl],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* warm gallery spotlight aimed at the frame */}
      <spotLight
        position={[0, 2.85, 1.5]}
        angle={0.62}
        penumbra={0.5}
        intensity={26}
        distance={8}
        color="#ffdfae"
      />
      <group
        position={[0, 2, 0.02]}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
        onClick={(e) => { e.stopPropagation(); if (orbitState.wasDrag) return; onSelect(); }}
      >
        {/* dark walnut outer frame (scaled up ~25%) */}
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[2.7, 2.14, 0.11]} />
          <meshStandardMaterial color={hovered ? '#5a3a22' : '#3e2a1a'} roughness={0.45} metalness={0.15} />
        </mesh>
        {/* brushed gold inner border */}
        <mesh position={[0, 0, 0.082]}>
          <boxGeometry args={[2.42, 1.86, 0.012]} />
          <meshStandardMaterial color="#c9a227" roughness={0.3} metalness={0.85} />
        </mesh>
        {filled && texture ? (
          <mesh position={[0, 0, 0.095]}>
            <boxGeometry args={[2.25, 1.69, 0.02]} />
            <meshStandardMaterial map={texture} toneMapped={false} roughness={0.35} />
          </mesh>
        ) : (
          <group position={[0, 0, 0.095]}>
            <mesh>
              <boxGeometry args={[2.25, 1.69, 0.02]} />
              <meshStandardMaterial color={hovered ? '#f7ece0' : '#efe3d2'} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.22, 0.02]} rotation={[0, 0, 0.35]}>
              <boxGeometry args={[0.45, 0.06, 0.01]} />
              <meshStandardMaterial color="#c9a886" />
            </mesh>
            <mesh position={[-0.06, 0.07, 0.02]} rotation={[0, 0, -0.4]}>
              <boxGeometry args={[0.45, 0.06, 0.01]} />
              <meshStandardMaterial color="#c9a886" />
            </mesh>
            <mesh position={[0.05, -0.07, 0.02]} rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.45, 0.06, 0.01]} />
              <meshStandardMaterial color="#c9a886" />
            </mesh>
          </group>
        )}
        {/* bright champagne plaque — emissive keeps it readable in shadow */}
        <mesh position={[0, -1.42, 0.05]}>
          <boxGeometry args={[1.32, 0.32, 0.03]} />
          <meshStandardMaterial color="#f3e4c2" emissive="#e8cf9a" emissiveIntensity={0.55} roughness={0.35} metalness={0.25} toneMapped={false} />
        </mesh>
        <Text position={[0, -1.42, 0.075]} fontSize={0.115} color="#2b1d14" anchorX="center" maxWidth={1.22}>
          {memory.title || 'Add a memory'}
        </Text>
      </group>
    </group>
  );
}

function Bench() {
  const wood = '#4a3527';
  return (
    <group position={[0, 0, 5.2]} rotation={[0, Math.PI, 0]} scale={1.3}>
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[2.7, 0.12, 0.62]} />
        <meshStandardMaterial color={wood} roughness={0.4} metalness={0.1} />
      </mesh>
      {/* tufted velvet cushion */}
      <mesh position={[0, 0.53, 0]} castShadow>
        <boxGeometry args={[2.5, 0.09, 0.54]} />
        <meshStandardMaterial color="#9a4a56" roughness={0.85} />
      </mesh>
      {[-0.62, 0, 0.62].map((x, i) => (
        <mesh key={i} position={[x, 0.575, 0]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#d4b46a" roughness={0.3} metalness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, -0.29]} rotation={[-0.16, 0, 0]} castShadow>
        <boxGeometry args={[2.7, 0.52, 0.09]} />
        <meshStandardMaterial color={wood} roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.84, -0.23]} rotation={[-0.16, 0, 0]} castShadow>
        <boxGeometry args={[2.5, 0.42, 0.06]} />
        <meshStandardMaterial color="#9a4a56" roughness={0.85} />
      </mesh>
      {/* tapered legs */}
      {[-1.2, 1.2].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.035, 0.4, 10]} />
            <meshStandardMaterial color="#33241a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Rug() {
  const tex = useMemo(() => {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e6d9c3';
    ctx.fillRect(0, 0, S, S);
    // woven weave lines
    ctx.strokeStyle = 'rgba(160, 130, 95, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= S; i += 9) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
    }
    // border
    ctx.strokeStyle = '#b89e6d';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, S - 40, S - 40);
    ctx.strokeStyle = '#c9a886';
    ctx.lineWidth = 5;
    ctx.strokeRect(38, 38, S - 76, S - 76);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 5.2]} scale={1.3} receiveShadow>
      <planeGeometry args={[5.4, 3.4]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

// soft mixed romantic palette for the blooms
// muted romantic palette — warm white, cream, soft blush, dusty rose
const FLOWER_COLORS = ['#f6efe3', '#f3e6cf', '#e8b4c2', '#c98a9e'];
const FLOWER_LEAF_GREENS = ['#5a7d4e', '#4a6b3e'];

function Flower({ x, z, h, tilt, color, leaf }: { x: number; z: number; h: number; tilt: number; color: string; leaf: string }) {
  return (
    <group position={[x, 0.68, z]} rotation={[tilt * Math.cos(x * 3), 0, tilt * Math.sin(z * 3)]}>
      {/* thin green stem */}
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.016, h, 6]} />
        <meshStandardMaterial color={leaf} roughness={0.8} />
      </mesh>
      {/* small leaves along the stem base */}
      <mesh position={[0.06, h * 0.22, 0]} rotation={[0, 0, -0.7]} scale={[1, 1, 0.35]} castShadow>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color={leaf} roughness={0.8} />
      </mesh>
      <mesh position={[-0.06, h * 0.38, 0]} rotation={[0, 0, 0.7]} scale={[1, 1, 0.35]} castShadow>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshStandardMaterial color={leaf} roughness={0.8} />
      </mesh>
      {/* layered rose blossom head */}
      <group position={[0, h + 0.045, 0]}>
        {/* outer petals */}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.035, 0, Math.sin(a) * 0.035]} rotation={[0.5, a, 0]} castShadow>
              <sphereGeometry args={[0.045, 8, 6]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
          );
        })}
        {/* inner petal bud */}
        <mesh castShadow>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        {/* warm center dot */}
        <mesh position={[0, 0.035, 0]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <meshStandardMaterial color="#e9c46a" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function Planter({ position, seed = 0 }: { position: [number, number, number]; seed?: number }) {
  const bouquet = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (bouquet.current) {
      const t = clock.getElapsedTime();
      bouquet.current.rotation.z = Math.sin(t * 0.6 + position[0]) * 0.012;
    }
  });
  // deterministic pseudo-random arrangement, varied per planter by seed
  const rand = (i: number) => {
    const v = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const STEMS = 9;
  return (
    <group position={position}>
      {/* cream ceramic planter pot */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.24, 0.64, 24]} />
        <meshStandardMaterial color="#e8ddc9" roughness={0.9} />
      </mesh>
      {/* rim */}
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.06, 24]} />
        <meshStandardMaterial color="#d8ccb4" roughness={0.9} />
      </mesh>
      {/* dark soil */}
      <mesh position={[0, 0.68, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.03, 24]} />
        <meshStandardMaterial color="#3a2c20" roughness={1} />
      </mesh>
      <group ref={bouquet}>
        {[...Array(STEMS)].map((_, i) => {
          const a = (i / STEMS) * Math.PI * 2 + rand(i) * 0.8;
          const r = 0.06 + rand(i + 40) * 0.18;
          const h = 0.45 + rand(i + 80) * 0.3;
          const tilt = 0.05 + rand(i + 120) * 0.22;
          return (
            <Flower
              key={i}
              x={Math.cos(a) * r}
              z={Math.sin(a) * r}
              h={h}
              tilt={tilt}
              color={FLOWER_COLORS[(i + seed) % FLOWER_COLORS.length]}
              leaf={FLOWER_LEAF_GREENS[i % FLOWER_LEAF_GREENS.length]}
            />
          );
        })}
        {/* small green foliage tufts at the base to fill the pot */}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2 + 0.5;
          return (
            <mesh key={`leaf-${i}`} position={[Math.cos(a) * 0.2, 0.74, Math.sin(a) * 0.2]} rotation={[0.4 * Math.cos(a), -a, 0.4 * Math.sin(a)]} scale={[1, 1, 0.3]} castShadow>
              <sphereGeometry args={[0.07, 8, 6]} />
              <meshStandardMaterial color="#4a6b3e" roughness={0.8} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function TrackLight({ x, z, targetX, targetZ }: { x: number; z: number; targetX: number; targetZ: number }) {
  const dirX = targetX - x;
  const dirZ = targetZ - z;
  const angle = Math.atan2(dirX, dirZ);
  return (
    <group position={[x, WALL_HEIGHT - 0.35, z]}>
      {/* track rail segment */}
      <mesh rotation={[0, angle, 0]} position={[0, 0.05, 0]}>
        <boxGeometry args={[0.08, 0.06, 3.7]} />
        <meshStandardMaterial color="#2b2119" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* light heads */}
      {[-1.2, 0, 1.2].map((o, i) => {
        const px = dirX * 0 + 0;
        void px;
        return (
          <group key={i} position={[Math.sin(angle) * o, 0, Math.cos(angle) * o]} rotation={[0.6, angle, 0]}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.09, 0.26, 12]} />
              <meshStandardMaterial color="#1e1712" roughness={0.4} metalness={0.5} />
            </mesh>
            <spotLight
              position={[0, -0.15, 0]}
              angle={0.5}
              penumbra={0.55}
              intensity={20}
              distance={11}
              color="#ffe2b8"
              target-position={[0, -6, 0]}
            />
            <mesh position={[0, -0.16, 0]}>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshStandardMaterial color="#fff2d0" emissive="#ffdfae" emissiveIntensity={2.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Pilaster({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  const stone = '#ece4d6';
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* shaft */}
      <mesh position={[0, WALL_HEIGHT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, WALL_HEIGHT, 0.4]} />
        <meshStandardMaterial color={stone} roughness={0.85} />
      </mesh>
      {/* base block */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.62, 0.3, 0.52]} />
        <meshStandardMaterial color="#e0d7c6" roughness={0.8} />
      </mesh>
      {/* capital block */}
      <mesh position={[0, WALL_HEIGHT - 0.15, 0]} castShadow>
        <boxGeometry args={[0.62, 0.3, 0.52]} />
        <meshStandardMaterial color="#e0d7c6" roughness={0.8} />
      </mesh>
      {/* fluted detail lines */}
      {[-0.12, 0, 0.12].map((x, i) => (
        <mesh key={i} position={[x, WALL_HEIGHT / 2, 0.21]}>
          <boxGeometry args={[0.04, WALL_HEIGHT - 0.6, 0.02]} />
          <meshStandardMaterial color="#d8cebc" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function PendantLight() {
  const globes: [number, number, number][] = [
    [0, -1.6, 0],
    [-0.55, -2.1, 0.2],
    [0.55, -2.1, 0.2],
    [0, -2.15, -0.5],
  ];
  const HUB_Y = -1.45;
  return (
    <group position={[0, WALL_HEIGHT, 5.2]}>
      {/* ceiling canopy */}
      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[0.09, 0.12, 0.1, 16]} />
        <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.85} />
      </mesh>
      {/* central brass stem */}
      <mesh position={[0, -0.85, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.6, 10]} />
        <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.85} />
      </mesh>
      {/* small horizontal brass hub at the stem's foot */}
      <mesh position={[0, HUB_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.016, 8, 24]} />
        <meshStandardMaterial color="#b8944a" roughness={0.4} metalness={0.8} />
      </mesh>
      {/* short arms drop from the hub to the tops of the three lower globes */}
      {globes.slice(1).map((g, i) => {
        const from: [number, number, number] = [0, HUB_Y, 0];
        const to: [number, number, number] = [g[0], g[1] + 0.19, g[2]];
        const mid: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
        const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const euler = new THREE.Euler().setFromQuaternion(quat);
        return (
          <mesh key={i} position={mid} rotation={[euler.x, euler.y, euler.z]}>
            <cylinderGeometry args={[0.012, 0.012, len, 8]} />
            <meshStandardMaterial color="#b8944a" roughness={0.4} metalness={0.8} />
          </mesh>
        );
      })}
      {/* warm glowing glass globes */}
      {globes.map((g, i) => (
        <group key={`g${i}`} position={g}>
          <mesh>
            <sphereGeometry args={[i === 0 ? 0.22 : 0.15, 20, 16]} />
            <meshStandardMaterial color="#fff6e2" emissive="#ffdf9e" emissiveIntensity={2.2} roughness={0.3} toneMapped={false} />
          </mesh>
          <pointLight intensity={i === 0 ? 26 : 14} distance={11} color="#ffd9a0" />
        </group>
      ))}
      {/* gentle warm pool over the bench area */}
      <spotLight position={[0, -1.7, 0]} angle={0.85} penumbra={0.7} intensity={30} distance={9} color="#ffe2b0" />
    </group>
  );
}

function WelcomeWall() {
  return (
    <group position={[0, 3.4, FLOOR_HALF - 0.05]} rotation={[0, Math.PI, 0]}>
      <Text fontSize={1.1} color="#b0563f" anchorX="center">
        Our Museum
      </Text>
    </group>
  );
}

export default function Museum({ memories, notes, onOpenNotes, onSelect, doorOpen, onToggleDoor, occupiedSeats, mySeat, onChairClick }: Props) {
  const parquet = useMemo(() => makeParquetTexture(), []);
  const wallTex = useMemo(() => makeWallTexture(), []);

  // 14 slots: 4 on north wall (flanking the notes board), 4 on south wall, 3 per side wall
  const framePositions: { pos: [number, number, number]; rot: number }[] = [
    // north wall — notes board stays alone in the center
    { pos: [-12, 0, -FLOOR_HALF + 0.06], rot: 0 },
    { pos: [-8, 0, -FLOOR_HALF + 0.06], rot: 0 },
    { pos: [8, 0, -FLOOR_HALF + 0.06], rot: 0 },
    { pos: [12, 0, -FLOOR_HALF + 0.06], rot: 0 },
    // south wall — 4 frames pushed outward, clear of the balcony doorway
    { pos: [-12.5, 0, FLOOR_HALF - 0.06], rot: Math.PI },
    { pos: [-7.5, 0, FLOOR_HALF - 0.06], rot: Math.PI },
    { pos: [7.5, 0, FLOOR_HALF - 0.06], rot: Math.PI },
    { pos: [12.5, 0, FLOOR_HALF - 0.06], rot: Math.PI },
    // left wall — 3
    { pos: [-FLOOR_HALF + 0.06, 0, -7], rot: Math.PI / 2 },
    { pos: [-FLOOR_HALF + 0.06, 0, -0.5], rot: Math.PI / 2 },
    { pos: [-FLOOR_HALF + 0.06, 0, 6], rot: Math.PI / 2 },
    // right wall — 3
    { pos: [FLOOR_HALF - 0.06, 0, -7], rot: -Math.PI / 2 },
    { pos: [FLOOR_HALF - 0.06, 0, -0.5], rot: -Math.PI / 2 },
    { pos: [FLOOR_HALF - 0.06, 0, 6], rot: -Math.PI / 2 },
  ];

  const baseW = WALL_HEIGHT - 0.55;
  const crownY = WALL_HEIGHT - 0.22;

  return (
    <group>
      {/* parquet floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_HALF * 2, FLOOR_HALF * 2]} />
        <meshStandardMaterial map={parquet} roughness={0.55} metalness={0.08} />
      </mesh>
      <Rug />

      {/* cozy floating dust motes / warm sparkles */}
      <Sparkles count={40} scale={[FLOOR_HALF * 1.4, WALL_HEIGHT * 0.8, FLOOR_HALF * 1.4]} position={[0, WALL_HEIGHT / 2, 0]} speed={0.3} opacity={0.35} size={3} color="#ffe8b6" />

      {/* walls — the south wall is replaced by Balcony's doorway segments */}
      {[
        { p: [0, WALL_HEIGHT / 2, -FLOOR_HALF] as const, r: 0 },
        { p: [-FLOOR_HALF, WALL_HEIGHT / 2, 0] as const, r: Math.PI / 2 },
        { p: [FLOOR_HALF, WALL_HEIGHT / 2, 0] as const, r: Math.PI / 2 },
      ].map((w, i) => (
        <mesh key={i} position={w.p} rotation={[0, w.r, 0]} receiveShadow>
          <boxGeometry args={[FLOOR_HALF * 2, WALL_HEIGHT, 0.2]} />
          <meshStandardMaterial map={wallTex} roughness={0.95} />
        </mesh>
      ))}

      {/* ceiling */}
      <mesh position={[0, WALL_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[FLOOR_HALF * 2, FLOOR_HALF * 2]} />
        <meshStandardMaterial color="#efe6d4" roughness={1} />
      </mesh>

      {/* recessed warm skylight glow panel in the ceiling center */}
      <mesh position={[0, WALL_HEIGHT - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial color="#fff3dc" emissive="#ffe8c4" emissiveIntensity={0.85} />
      </mesh>
      <rectAreaLight position={[0, WALL_HEIGHT - 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} intensity={12} width={7} height={7} color="#ffe8c4" />
      <pointLight position={[0, WALL_HEIGHT - 1.2, 0]} intensity={70} distance={30} color="#ffe8c4" />
      {/* extra warm key glow over the central seating area */}
      <pointLight position={[0, 4, 5.2]} intensity={30} distance={14} color="#ffd9a8" />

      {/* baseboards — south wall is split around the doorway by Balcony */}
      {[
        { p: [0, baseW / 2, -FLOOR_HALF + 0.11] as const, r: 0 },
        { p: [-FLOOR_HALF + 0.11, baseW / 2, 0] as const, r: Math.PI / 2 },
        { p: [FLOOR_HALF - 0.11, baseW / 2, 0] as const, r: Math.PI / 2 },
      ].map((b, i) => (
        <mesh key={i} position={b.p} rotation={[0, b.r, 0]}>
          <boxGeometry args={[FLOOR_HALF * 2, 0.55, 0.06]} />
          <meshStandardMaterial color="#faf5ea" roughness={0.6} />
        </mesh>
      ))}

      {/* crown molding — south wall handled by Balcony's doorway trim */}
      {[
        { p: [0, crownY, -FLOOR_HALF + 0.12] as const, r: 0 },
        { p: [-FLOOR_HALF + 0.12, crownY, 0] as const, r: Math.PI / 2 },
        { p: [FLOOR_HALF - 0.12, crownY, 0] as const, r: Math.PI / 2 },
      ].map((m, i) => (
        <group key={i} position={m.p} rotation={[0, m.r, 0]}>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[FLOOR_HALF * 2, 0.16, 0.14]} />
            <meshStandardMaterial color="#faf5ea" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[FLOOR_HALF * 2, 0.05, 0.08]} />
            <meshStandardMaterial color="#efe6d2" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* wainscoting — south wall skipped (doorway there) */}
      {[
        { p: [0, 0, -FLOOR_HALF + 0.1] as const, r: 0, len: FLOOR_HALF * 2 },
        { p: [-FLOOR_HALF + 0.1, 0, 0] as const, r: Math.PI / 2, len: FLOOR_HALF * 2 },
        { p: [FLOOR_HALF - 0.1, 0, 0] as const, r: Math.PI / 2, len: FLOOR_HALF * 2 },
      ].map((w, wi) => (
        <group key={wi} position={w.p} rotation={[0, w.r, 0]}>
          {[...Array(7)].map((_, i) => {
            const x = -FLOOR_HALF + 2 + (i * (FLOOR_HALF * 2 - 4)) / 6;
            return (
              <group key={i} position={[x, 1.55, 0.01]}>
                <mesh>
                  <boxGeometry args={[1.7, 1.7, 0.05]} />
                  <meshStandardMaterial color="#ece2cc" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0, 0.028]}>
                  <boxGeometry args={[1.56, 1.56, 0.02]} />
                  <meshStandardMaterial color={wallTex ? '#f3ecdd' : '#f3ecdd'} roughness={0.9} />
                </mesh>
                <mesh position={[0, 0, 0.04]}>
                  <boxGeometry args={[1.7, 0.05, 0.02]} />
                  <meshStandardMaterial color="#e2d6bc" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.85, 0.04]}>
                  <boxGeometry args={[1.7, 0.05, 0.02]} />
                  <meshStandardMaterial color="#e2d6bc" roughness={0.8} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* ceiling track lights aimed at each wall's frames */}
      <TrackLight x={-9} z={-FLOOR_HALF + 2.4} targetX={-9} targetZ={-FLOOR_HALF} />
      <TrackLight x={9} z={-FLOOR_HALF + 2.4} targetX={9} targetZ={-FLOOR_HALF} />
      <TrackLight x={-9} z={FLOOR_HALF - 2.4} targetX={-9} targetZ={FLOOR_HALF} />
      <TrackLight x={9} z={FLOOR_HALF - 2.4} targetX={9} targetZ={FLOOR_HALF} />
      <TrackLight x={-FLOOR_HALF + 2.4} z={-4} targetX={-FLOOR_HALF} targetZ={-4} />
      <TrackLight x={-FLOOR_HALF + 2.4} z={4} targetX={-FLOOR_HALF} targetZ={4} />
      <TrackLight x={FLOOR_HALF - 2.4} z={-4} targetX={FLOOR_HALF} targetZ={-4} />
      <TrackLight x={FLOOR_HALF - 2.4} z={4} targetX={FLOOR_HALF} targetZ={4} />

      {framePositions.map((f, i) =>
        memories[i] ? (
          <LuxuryFrame key={i} memory={memories[i]} position={f.pos} rotationY={f.rot} onSelect={() => onSelect(memories[i])} />
        ) : null,
      )}

      <WelcomeWall />
      <PendantLight />
      <NotesBoard notes={notes} onOpen={onOpenNotes} />
      <Bench />
      {/* corner pilasters for architectural depth */}
      <Pilaster position={[-FLOOR_HALF + 0.3, 0, -FLOOR_HALF + 0.3]} rotationY={Math.PI / 4} />
      <Pilaster position={[FLOOR_HALF - 0.3, 0, -FLOOR_HALF + 0.3]} rotationY={-Math.PI / 4} />
      <Pilaster position={[-FLOOR_HALF + 0.3, 0, FLOOR_HALF - 0.3]} rotationY={Math.PI * 0.75} />
      <Pilaster position={[FLOOR_HALF - 0.3, 0, FLOOR_HALF - 0.3]} rotationY={-Math.PI * 0.75} />
      <Planter position={[-FLOOR_HALF + 1.2, 0, -FLOOR_HALF + 1.2]} seed={0} />
      <Planter position={[FLOOR_HALF - 1.2, 0, -FLOOR_HALF + 1.2]} seed={1} />
      <Planter position={[-FLOOR_HALF + 1.2, 0, FLOOR_HALF - 1.2]} seed={2} />
      <Planter position={[FLOOR_HALF - 1.2, 0, FLOOR_HALF - 1.2]} seed={3} />
      <Planter position={[-2.6, 0, 5.2]} seed={4} />
      <Planter position={[2.6, 0, 5.2]} seed={5} />

      {/* south wall doorway + balcony + Nile night view */}
      <Balcony doorOpen={doorOpen} onToggleDoor={onToggleDoor} occupiedSeats={occupiedSeats} mySeat={mySeat} onChairClick={onChairClick} />
    </group>
  );
}
