import * as THREE from 'three';

export const FLOOR_HALF = 18;
export const WALL_HEIGHT = 6;

export interface AvatarState {
  position: THREE.Vector3;
  heading: number;
  mode: 'walk' | 'sit' | 'dance';
}

export function clampToRoom(x: number, z: number, margin = 1): [number, number] {
  const lim = FLOOR_HALF - margin;
  return [Math.max(-lim, Math.min(lim, x)), Math.max(-lim, Math.min(lim, z))];
}

// Doorway cut into the south wall (behind the bench), centered on x=0.
export const DOORWAY = { x: 0, w: 2.4, h: 2.8, z: FLOOR_HALF } as const;

// Balcony deck extending outward from the south wall.
export const BALCONY = { halfW: 5, z0: FLOOR_HALF, z1: FLOOR_HALF + 5 } as const;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// Player bounds: inside the museum by default; through the doorway and onto
// the balcony only when the doors are open (or if already outside).
export function clampToBounds(x: number, z: number, doorOpen: boolean): [number, number] {
  const lim = FLOOR_HALF - 1;
  const doorHalf = DOORWAY.w / 2 - 0.3;

  // already out on the balcony (deck runs wider than the doorway)
  if (z > BALCONY.z0 + 0.3) {
    return [
      clamp(x, -(BALCONY.halfW - 0.4), BALCONY.halfW - 0.4),
      clamp(z, BALCONY.z0 + 0.3, BALCONY.z1 - 0.4),
    ];
  }

  // in the doorway corridor: free passage between museum and balcony
  if (doorOpen && Math.abs(x) <= doorHalf) {
    return [clamp(x, -doorHalf, doorHalf), clamp(z, -lim, BALCONY.z1 - 0.4)];
  }

  // inside the museum
  return [clamp(x, -lim, lim), Math.min(z, lim)];
}

export function angleLerp(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export const BENCH_SPOT = { x: 0, z: 5.2, rotation: Math.PI };

// Two side-by-side seats on the bench cushion, facing the notes board.
// Bench scale is 1.3: cushion top ≈ 0.575 × 1.3 ≈ 0.75 world Y. Seated hips
// (~0.78 on the standing model) land right on the cushion at y ≈ -0.03.
// z is pulled 0.3 toward the front edge so legs drape in front of the bench.
export const BENCH_SEATS = {
  youssef: { x: BENCH_SPOT.x + 0.55, y: -0.03, z: BENCH_SPOT.z - 0.3 },
  wesal: { x: BENCH_SPOT.x - 0.55, y: -0.03, z: BENCH_SPOT.z - 0.3 },
} as const;

// Seating spots on the two balcony cafe chairs, keyed by seat slot ID so
// each chair can be claimed independently in Firebase. 'left' is the −X
// chair, 'right' the +X chair. Chair cushion top ≈ 0.48, so seated hips
// land at y ≈ -0.26. Headings point exactly at the table center (0,
// BALCONY_TABLE_Z): atan2(0 - seatX, BALCONY_TABLE_Z - seatZ), matching the
// chair meshes at exactly ±90° with no tilt.
export type BalconySeatId = 'left' | 'right';
export const BALCONY_TABLE_Z = BALCONY.z1 - 1.2;
export const BALCONY_CHAIR_SEATS: Record<BalconySeatId, { x: number; y: number; z: number; heading: number }> = {
  left: { x: -0.82, y: -0.26, z: BALCONY_TABLE_Z, heading: Math.PI / 2 },
  right: { x: 0.82, y: -0.26, z: BALCONY_TABLE_Z, heading: -Math.PI / 2 },
} as const;

export function nearBench(pos: THREE.Vector3): boolean {
  return Math.hypot(pos.x - BENCH_SPOT.x, pos.z - BENCH_SPOT.z) < 2.6;
}
