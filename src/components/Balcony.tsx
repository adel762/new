import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { WALL_HEIGHT, FLOOR_HALF, DOORWAY, BALCONY, BALCONY_TABLE_Z, type BalconySeatId } from '../lib/world';
import { orbitState } from '../lib/orbit';
import { makeWallTexture } from '../lib/textures';

export interface BalconySeatProps {
  occupiedSeats: { left: boolean; right: boolean };
  mySeat: BalconySeatId | '';
  onChairClick: (seat: BalconySeatId) => void;
}

interface BalconyProps {
  doorOpen: boolean;
  onToggleDoor: () => void;
}

const DOOR_W = DOORWAY.w / 2; // one leaf width
const DOOR_H = DOORWAY.h;

function DoorLeaf({ side, onToggle }: { side: -1 | 1; onToggle: () => void }) {
  // side: -1 = left hinge (leaf spans hinge → +x), +1 = right hinge (leaf spans hinge → −x).
  // Every part of the leaf is a direct child of the hinge group, so nothing
  // can float detached. The hinge group itself is positioned on the outer
  // jamb by the parent; at rotation.y = 0 the leaf extends toward x = 0.
  // The doorway group has no parent rotation and the balcony deck extends
  // toward +z, so a negative Y angle on the left leaf (positive on the
  // right) swings both leaves OUTWARD (+z).
  const frame = '#3a281a';
  const cx = (-side * DOOR_W) / 2; // leaf center relative to the hinge
  return (
    <group
      onClick={(e) => { e.stopPropagation(); if (orbitState.wasDrag) return; onToggle(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
      {/* solid lower rail panel */}
      <mesh position={[cx, 0.5, 0]} castShadow>
        <boxGeometry args={[DOOR_W - 0.06, 1, 0.06]} />
        <meshStandardMaterial color={frame} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* solid top rail panel */}
      <mesh position={[cx, DOOR_H - 0.25, 0]} castShadow>
        <boxGeometry args={[DOOR_W - 0.06, 0.5, 0.06]} />
        <meshStandardMaterial color={frame} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* stiles */}
      <mesh position={[cx, DOOR_H / 2, 0]}>
        <boxGeometry args={[DOOR_W - 0.06, DOOR_H, 0.05]} />
        <meshStandardMaterial color={frame} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* translucent glass panes (two rows) */}
      {[1.4, 2.05].map((gy, i) => (
        <mesh key={`g${i}`} position={[cx, gy, 0]}>
          <boxGeometry args={[DOOR_W - 0.16, 0.56, 0.02]} />
          <meshPhysicalMaterial
            color="#cfe4ec"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.1}
            transmission={0.75}
            thickness={0.05}
            ior={1.4}
          />
        </mesh>
      ))}
      {/* glass muntins (dividers) */}
      {[1.4, 2.05].map((gy, i) => (
        <mesh key={`m${i}`} position={[cx, gy, 0.02]}>
          <boxGeometry args={[DOOR_W - 0.1, 0.045, 0.02]} />
          <meshStandardMaterial color="#c9a227" roughness={0.4} metalness={0.8} />
        </mesh>
      ))}
      {/* brass handles at the center meeting edge, front + back */}
      {[0.08, -0.08].map((hz, i) => (
        <mesh key={`h${i}`} position={[-side * (DOOR_W - 0.14), 1.05, hz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 10]} />
          <meshStandardMaterial color="#c9a227" roughness={0.3} metalness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function NightNile() {
  const water = useRef<THREE.Mesh>(null);
  const moonHalo = useRef<THREE.Mesh>(null);

  const waterTex = useMemo(() => {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#081626';
    ctx.fillRect(0, 0, S, S);
    // layered ripple streaks in midnight-blue tones
    for (let i = 0; i < 130; i++) {
      const a = 0.03 + Math.random() * 0.09;
      ctx.strokeStyle = `rgba(${90 + Math.random() * 60}, ${130 + Math.random() * 50}, ${190 + Math.random() * 40}, ${a})`;
      ctx.lineWidth = 1 + Math.random() * 2.2;
      const y = Math.random() * S;
      const x = Math.random() * S;
      const w = 24 + Math.random() * 110;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y + (Math.random() - 0.5) * 7, x + w, y);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    return t;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (water.current) {
      const mat = water.current.material as THREE.MeshStandardMaterial;
      if (mat.map) {
        mat.map.offset.set(Math.sin(t * 0.04) * 0.06, t * 0.012);
      }
    }
    if (moonHalo.current) {
      const s = 1 + Math.sin(t * 0.8) * 0.03;
      moonHalo.current.scale.set(s, s, s);
    }
  });

  return (
    <group>
      {/* deep-navy night sky dome section over the river */}
      <Stars radius={90} depth={30} count={2600} factor={3.2} saturation={0} fade speed={0.6} />

      {/* full moon — low enough to sit fully inside the balcony view */}
      <group position={[8, 8.5, 60]}>
        {/* layered warm-silver halo */}
        <mesh ref={moonHalo}>
          <sphereGeometry args={[5.2, 24, 24]} />
          <meshBasicMaterial color="#f2e2c4" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[3.8, 24, 24]} />
          <meshBasicMaterial color="#f4e3bd" transparent opacity={0.16} depthWrite={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[2.4, 24, 24]} />
          <meshBasicMaterial color="#f7ecd0" />
        </mesh>
        <pointLight intensity={400} distance={90} color="#f4e3bd" />
      </group>

      {/* wide dark Nile water — rich midnight blue */}
      <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.5, BALCONY.z1 + 26]}>
        <planeGeometry args={[220, 90]} />
        <meshStandardMaterial
          map={waterTex}
          color="#0e243d"
          roughness={0.28}
          metalness={0.6}
        />
      </mesh>

      {/* soft wide moonlit shimmer — layered drifting glints instead of a hard stripe */}
      {[
        { w: 14, o: 0.045, sp: 0.9, dx: 0.0 },
        { w: 9, o: 0.06, sp: 1.3, dx: 1.1 },
        { w: 5, o: 0.08, sp: 1.8, dx: -0.9 },
      ].map((l, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[8 + l.dx, -4.44 + i * 0.005, BALCONY.z1 + 22]}>
          <planeGeometry args={[l.w, 62]} />
          <meshBasicMaterial color="#e8d9ae" transparent opacity={l.o} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* horizon glow/mist line — separates the river from the night sky */}
      <mesh position={[0, 0.2, BALCONY.z1 + 66]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[240, 10]} />
        <meshBasicMaterial color="#28425e" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.4, BALCONY.z1 + 67]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[220, 3]} />
        <meshBasicMaterial color="#5e7ba0" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* distant Nile bank city lights along the far horizon */}
      {Array.from({ length: 46 }, (_, i) => {
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        const x = -95 + ((i * 4.3) % 190) + r * 2;
        const z = BALCONY.z1 + 66 + r * 8;
        const warm = ['#ffcf8a', '#ffb96e', '#ffe2b0'][i % 3];
        return (
          <mesh key={i} position={[x, 0.4 + r * 1.6, z]}>
            <sphereGeometry args={[0.28 + r * 0.3, 6, 6]} />
            <meshBasicMaterial color={warm} toneMapped={false} />
          </mesh>
        );
      })}
      {/* faint warm haze strip along the horizon */}
      <mesh position={[0, 0.6, BALCONY.z1 + 68]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 4]} />
        <meshBasicMaterial color="#3a2c1e" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
}

function CornerLantern({ position }: { position: [number, number, number] }) {
  const flame = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (flame.current) {
      flame.current.intensity = 7 + Math.sin(clock.getElapsedTime() * 5.3 + position[0]) * 1.4;
    }
  });
  return (
    <group position={position}>
      {/* dark post */}
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 1.5, 8]} />
        <meshStandardMaterial color="#241a12" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* lantern cage */}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[0.22, 0.34, 0.22]} />
        <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* glowing glass */}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[0.15, 0.26, 0.15]} />
        <meshStandardMaterial color="#fff1cd" emissive="#ffcf7e" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      {/* cap */}
      <mesh position={[0, 1.84, 0]}>
        <coneGeometry args={[0.17, 0.14, 4]} />
        <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.5} />
      </mesh>
      <pointLight ref={flame} position={[0, 1.62, 0]} intensity={7} distance={7} color="#ffc678" />
    </group>
  );
}

function RailingLights({ y, z, axis = 'x' }: { y: number; z: number; axis?: 'x' | 'z' }) {
  const bulbs = useMemo(() => {
    const out: { pos: [number, number, number]; phase: number }[] = [];
    const step = 0.85;
    if (axis === 'x') {
      for (let x = -BALCONY.halfW + 0.5; x <= BALCONY.halfW - 0.5; x += step) {
        out.push({ pos: [x, y, z], phase: (x + BALCONY.halfW) * 1.7 });
      }
    } else {
      for (let zz = BALCONY.z0 + 0.6; zz <= BALCONY.z1 - 0.5; zz += step) {
        out.push({ pos: [z, y, zz], phase: zz * 1.7 });
      }
    }
    return out;
  }, [y, z, axis]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    refs.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 2 + Math.sin(t * 1.4 + bulbs[i].phase) * 0.55;
    });
  });
  return (
    <group>
      {bulbs.map((b, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={b.pos}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#fff0c8" emissive="#ffd98e" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// Subtle marker floating over an occupied chair so visitors can see the
// seat is taken before walking over.
function OccupiedBadge({ position }: { position: [number, number, number] }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ring.current) {
      const t = clock.getElapsedTime();
      ring.current.position.y = position[1] + Math.sin(t * 2.2) * 0.04;
      const s = 1 + Math.sin(t * 2.2) * 0.08;
      ring.current.scale.set(s, s, s);
    }
  });
  return (
    <mesh ref={ring} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.09, 0.022, 8, 20]} />
      <meshBasicMaterial color="#e08a9a" transparent opacity={0.85} toneMapped={false} />
    </mesh>
  );
}

function BistroSet({ occupiedSeats, mySeat, onChairClick }: BalconySeatProps) {
  const flame = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (flame.current) {
      flame.current.intensity = 3.2 + Math.sin(clock.getElapsedTime() * 6.1) * 0.7;
    }
  });

  // Canonical chair frame: the sitter faces local +z, backrest sits behind at
  // local -z. The group rotation then turns each chair inward toward the
  // table with a ~15° tilt toward the Nile, so both backrests end up on the
  // outer sides and the seats face each other across the table.
  const chair = (side: -1 | 1) => {
    const seatId: BalconySeatId = side === -1 ? 'left' : 'right';
    const occupied = occupiedSeats[seatId];
    const mine = mySeat === seatId;
    return (
      <group
        position={[side * 0.82, 0, BALCONY_TABLE_Z]}
        rotation={[0, -side * (Math.PI / 2), 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (orbitState.wasDrag) return;
          onChairClick(seatId);
        }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
      {/* cushion seat */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.46, 0.08, 0.46]} />
        <meshStandardMaterial color={occupied && !mine ? '#8a6a70' : '#9a4a56'} roughness={0.85} />
      </mesh>
      {/* sleek backrest behind the sitter, tilted slightly outward */}
      <mesh position={[0, 0.76, -0.21]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.46, 0.56, 0.04]} />
        <meshStandardMaterial color="#5a3d24" roughness={0.6} />
      </mesh>
      {occupied && <OccupiedBadge position={[0, 1.42, 0]} />}
      {/* 4 legs flush with the deck */}
      {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.2, lz]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.4, 6]} />
          <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.35} />
        </mesh>
      ))}
      </group>
    );
  };

  return (
    <group>
      {/* round marble-top cafe table near the front railing */}
      <group position={[0, 0, BALCONY_TABLE_Z]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.04, 24]} />
          <meshStandardMaterial color="#e8ddd0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 0.7, 10]} />
          <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.22, 0.26, 0.04, 16]} />
          <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.4} />
        </mesh>

      {/* delicate vase of soft flowers */}
      <group position={[0.12, 0.74, 0.05]}>
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 0.18, 12]} />
          <meshStandardMaterial color="#d8c7b4" roughness={0.55} />
        </mesh>
        {[[0, 0, '#e8b4c2'], [0.04, 0.02, '#f3e6cf'], [-0.03, -0.02, '#f6efe3'], [0.02, -0.04, '#c98a9e']].map(([fx, fz, col], i) => (
          <group key={i} position={[fx as number, 0.24, fz as number]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.14, 5]} />
              <meshStandardMaterial color="#5a7d4e" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <sphereGeometry args={[0.035, 8, 8]} />
              <meshStandardMaterial color={col as string} roughness={0.55} />
            </mesh>
          </group>
        ))}
      </group>

      {/* warm glowing candle */}
      <group position={[-0.14, 0.74, -0.06]}>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.035, 0.038, 0.1, 12]} />
          <meshStandardMaterial color="#f5ecd8" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#ffdf9e" emissive="#ffb85e" emissiveIntensity={4} toneMapped={false} />
        </mesh>
        <pointLight ref={flame} position={[0, 0.16, 0]} intensity={3.2} distance={3.5} color="#ffc678" />
      </group>
      </group>

      {chair(-1)}
      {chair(1)}
    </group>
  );
}

export default function Balcony({ doorOpen, onToggleDoor, occupiedSeats, mySeat, onChairClick }: BalconyProps & BalconySeatProps) {
  const wallTex = useMemo(() => makeWallTexture(), []);

  // deck texture: warm wood boards with grain streaks and plank gaps
  const deckTex = useMemo(() => {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#54381f';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 220; i++) {
      ctx.strokeStyle = `rgba(${30 + Math.random() * 40}, ${20 + Math.random() * 25}, ${10 + Math.random() * 15}, ${0.12 + Math.random() * 0.18})`;
      ctx.lineWidth = 0.6 + Math.random() * 1.4;
      const y = Math.random() * S;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(S * 0.3, y + (Math.random() - 0.5) * 8, S * 0.7, y + (Math.random() - 0.5) * 8, S, y);
      ctx.stroke();
    }
    // plank gaps every 64px
    ctx.strokeStyle = 'rgba(15, 9, 5, 0.85)';
    ctx.lineWidth = 3;
    for (let y = 0; y <= S; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    // staggered butt joints
    ctx.lineWidth = 2.4;
    for (let row = 0; row < 8; row++) {
      const jx = ((row * 211) % S + S) % S;
      ctx.beginPath();
      ctx.moveTo(jx, row * 64);
      ctx.lineTo(jx, row * 64 + 64);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.anisotropy = 8;
    return t;
  }, []);

  const leftAngle = useRef<THREE.Group>(null);
  const rightAngle = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    // Balcony deck extends toward local +z from the doorway (no parent
    // rotation): outwardSign = +1. Left hinge at −doorWidth/2 needs a
    // NEGATIVE Y angle to swing its +x-spanning leaf outward; right hinge
    // mirrors with positive.
    const outwardSign = 1;
    const openY = 1.83; // ~105°
    const leftTargetY = doorOpen ? -outwardSign * openY : 0;
    const rightTargetY = doorOpen ? outwardSign * openY : 0;
    const k = Math.min(1, delta * 2.4);
    if (leftAngle.current) {
      leftAngle.current.rotation.y = THREE.MathUtils.lerp(leftAngle.current.rotation.y, leftTargetY, k);
    }
    if (rightAngle.current) {
      rightAngle.current.rotation.y = THREE.MathUtils.lerp(rightAngle.current.rotation.y, rightTargetY, k);
    }
  });

  const wallMat = (
    <meshStandardMaterial map={wallTex} roughness={0.95} />
  );

  // South wall split into left / right / transom around the doorway.
  const sideW = FLOOR_HALF - DOORWAY.w / 2;
  const transomH = WALL_HEIGHT - DOORWAY.h;

  return (
    <group>
      {/* south wall segments (replaces the solid wall behind the bench) */}
      <mesh position={[-(DOORWAY.w / 2 + sideW / 2), WALL_HEIGHT / 2, FLOOR_HALF]} receiveShadow>
        <boxGeometry args={[sideW, WALL_HEIGHT, 0.2]} />
        {wallMat}
      </mesh>
      <mesh position={[DOORWAY.w / 2 + sideW / 2, WALL_HEIGHT / 2, FLOOR_HALF]} receiveShadow>
        <boxGeometry args={[sideW, WALL_HEIGHT, 0.2]} />
        {wallMat}
      </mesh>
      <mesh position={[0, DOORWAY.h + transomH / 2, FLOOR_HALF]} receiveShadow>
        <boxGeometry args={[DOORWAY.w, transomH, 0.2]} />
        {wallMat}
      </mesh>

      {/* door frame trim */}
      <mesh position={[0, DOORWAY.h + 0.06, FLOOR_HALF + 0.02]}>
        <boxGeometry args={[DOORWAY.w + 0.2, 0.12, 0.26]} />
        <meshStandardMaterial color="#3a281a" roughness={0.55} />
      </mesh>
      {[-DOORWAY.w / 2 - 0.06, DOORWAY.w / 2 + 0.06].map((x, i) => (
        <mesh key={i} position={[x, DOORWAY.h / 2, FLOOR_HALF + 0.02]}>
          <boxGeometry args={[0.12, DOORWAY.h + 0.12, 0.26]} />
          <meshStandardMaterial color="#3a281a" roughness={0.55} />
        </mesh>
      ))}

      {/* French double doors — hinge groups on the outer jambs, animated in useFrame */}
      <group position={[0, 0, FLOOR_HALF + 0.12]}>
        <group ref={leftAngle} position={[-DOORWAY.w / 2, 0, 0]}>
          <DoorLeaf side={-1} onToggle={onToggleDoor} />
        </group>
        <group ref={rightAngle} position={[DOORWAY.w / 2, 0, 0]}>
          <DoorLeaf side={1} onToggle={onToggleDoor} />
        </group>
      </group>

      {/* balcony deck — warm wood with plank lines and a soft inner border */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, (BALCONY.z0 + BALCONY.z1) / 2]}
        receiveShadow
      >
        <planeGeometry args={[BALCONY.halfW * 2, BALCONY.z1 - BALCONY.z0]} />
        <meshStandardMaterial map={deckTex} roughness={0.62} metalness={0.08} />
      </mesh>
      {/* subtle warm ambient bounce over the deck */}
      <pointLight position={[0, 0.5, (BALCONY.z0 + BALCONY.z1) / 2]} intensity={5} distance={7} color="#ffce8e" />

      {/* railing: outer 3 edges (back + two sides) */}
      {[
        // back rail
        { p: [0, 0.55, BALCONY.z1] as const, w: BALCONY.halfW * 2, d: 0.07 },
        // left rail
        { p: [-BALCONY.halfW, 0.55, (BALCONY.z0 + BALCONY.z1) / 2] as const, w: 0.07, d: BALCONY.z1 - BALCONY.z0 },
        // right rail
        { p: [BALCONY.halfW, 0.55, (BALCONY.z0 + BALCONY.z1) / 2] as const, w: 0.07, d: BALCONY.z1 - BALCONY.z0 },
      ].map((r, i) => (
        <group key={i}>
          {/* top rail */}
          <mesh position={[r.p[0], 1.05, r.p[2]]} castShadow>
            <boxGeometry args={[Math.max(r.w, 0.09), 0.09, Math.max(r.d, 0.09)]} />
            <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.3} />
          </mesh>
          {/* bottom rail */}
          <mesh position={[r.p[0], 0.35, r.p[2]]}>
            <boxGeometry args={[Math.max(r.w, 0.06), 0.06, Math.max(r.d, 0.06)]} />
            <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      ))}
      {/* balusters along back + sides */}
      {Array.from({ length: 23 }, (_, i) => {
        const backCount = 11;
        const sideCount = 6;
        if (i < backCount) {
          const x = -BALCONY.halfW + 0.5 + (i * (BALCONY.halfW * 2 - 1)) / (backCount - 1);
          return (
            <mesh key={`b${i}`} position={[x, 0.7, BALCONY.z1]} castShadow>
              <cylinderGeometry args={[0.022, 0.022, 0.7, 6]} />
              <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.35} />
            </mesh>
          );
        }
        const side = i < backCount + sideCount ? -1 : 1;
        const idx = i < backCount + sideCount ? i - backCount : i - backCount - sideCount;
        const z = BALCONY.z0 + 0.6 + (idx * (BALCONY.z1 - BALCONY.z0 - 1.2)) / (sideCount - 1);
        return (
          <mesh key={`b${i}`} position={[side * BALCONY.halfW, 0.7, z]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.7, 6]} />
            <meshStandardMaterial color="#2e2016" roughness={0.5} metalness={0.35} />
          </mesh>
        );
      })}

      {/* warm string lights on the 3 outer railings only (never near the doorway) */}
      <RailingLights y={0.92} z={BALCONY.z1} />
      <RailingLights y={0.92} z={-BALCONY.halfW + 0.08} axis="z" />
      <RailingLights y={0.92} z={BALCONY.halfW - 0.08} axis="z" />

      {/* corner lanterns */}
      <CornerLantern position={[-BALCONY.halfW + 0.4, 0, BALCONY.z1 - 0.4]} />
      <CornerLantern position={[BALCONY.halfW - 0.4, 0, BALCONY.z1 - 0.4]} />
      <CornerLantern position={[-BALCONY.halfW + 0.4, 0, BALCONY.z0 + 1.2]} />
      <CornerLantern position={[BALCONY.halfW - 0.4, 0, BALCONY.z0 + 1.2]} />

      {/* soft warm glow over the balcony so it is not pitch dark */}
      <pointLight position={[0, 3.4, BALCONY.z0 + 2]} intensity={16} distance={12} color="#ffd9a0" />

      {/* single bistro set, centered near the front railing */}
      <BistroSet occupiedSeats={occupiedSeats} mySeat={mySeat} onChairClick={onChairClick} />

      {/* the night scene beyond the railing */}
      <NightNile />
    </group>
  );
}
