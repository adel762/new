import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clampToBounds, BENCH_SPOT, BENCH_SEATS, BALCONY_TABLE_Z, FLOOR_HALF, BALCONY, DOORWAY } from '../lib/world';
import { orbitState } from '../lib/orbit';
import type { CharacterId } from '../lib/avatar';
import type { CharacterController } from '../lib/input';
import type { InputState } from '../lib/input';

interface Props {
  input: InputState;
  controller: CharacterController;
  sittingRef: React.MutableRefObject<boolean>;
  speedRef: React.MutableRefObject<number>;
  onMove: (x: number, z: number) => void;
  character: CharacterId;
  orbitEnabled: () => boolean;
  doorOpen: boolean;
  onToggleDoor: () => void;
  onNearDoorChange: (near: boolean) => void;
  onChairSit: (preferred: 'left' | 'right') => boolean;
  onSeatRelease: () => void;
  standSignalRef: React.MutableRefObject<boolean>;
}

export default function CameraRig({ input, controller, sittingRef, speedRef, onMove, character, orbitEnabled, doorOpen, onToggleDoor, onNearDoorChange, onChairSit, onSeatRelease, standSignalRef }: Props) {
  void character;
  const { camera, gl } = useThree();
  const camPos = useMemo(() => new THREE.Vector3(0, 6, 12), []);
  const camTarget = useMemo(() => new THREE.Vector3(), []);

  // refs so useFrame and the pointer handlers never read stale props
  const doorOpenRef = useRef(doorOpen);
  doorOpenRef.current = doorOpen;
  const toggleDoorRef = useRef(onToggleDoor);
  toggleDoorRef.current = onToggleDoor;
  const nearDoorRef = useRef(onNearDoorChange);
  nearDoorRef.current = onNearDoorChange;
  const wasNearDoor = useRef(false);

  // Mouse-drag orbit state: yaw follows the drag, pitch is clamped.
  const orbit = useRef({ yaw: 0, pitch: 0.32, dragging: false, lastX: 0, lastY: 0, moved: 0 });

  useEffect(() => {
    const el = gl.domElement;
    const o = orbit.current;
    const down = (e: PointerEvent) => {
      if (!orbitEnabled()) return;
      orbitState.wasDrag = false;
      o.dragging = true;
      o.moved = 0;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!o.dragging) return;
      const dx = e.clientX - o.lastX;
      const dy = e.clientY - o.lastY;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
      o.moved += Math.abs(dx) + Math.abs(dy);
      if (o.moved > 5) {
        o.yaw -= dx * 0.005;
        o.pitch = Math.max(0.08, Math.min(0.9, o.pitch + dy * 0.003));
      }
    };
    const up = () => {
      orbitState.wasDrag = o.moved > 5;
      o.dragging = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
  }, [gl, orbitEnabled]);

  const standUp = () => {
    sittingRef.current = false;
    controller.mode = 'walk';
    if (controller.position.z > BALCONY.z0) {
      // seated on a balcony cafe chair — step back behind it, clear of the table
      const sideSign = controller.position.x >= 0 ? 1 : -1;
      controller.position.x = sideSign * 0.82;
      controller.position.z = BALCONY_TABLE_Z - 1.0;
      controller.heading = 0;
    } else {
      // place slightly in front of the bench (bench faces the notes board at -z)
      controller.position.x = BENCH_SPOT.x + (controller.position.x - BENCH_SPOT.x) * 0.2;
      controller.position.z = BENCH_SPOT.z + 1.1;
      controller.heading = BENCH_SPOT.rotation;
    }
    // release the synced chair slot so the other visitor can sit here again
    onSeatRelease();
    controller.position.y = 0;
    speedRef.current = 0;
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Dance toggle from space or HUD button
    if (input.dancePressed) {
      input.dancePressed = false;
      if (controller.mode === 'dance') {
        controller.mode = 'walk';
      } else if (controller.mode !== 'sit') {
        controller.mode = 'dance';
        controller.danceTime = 0;
      }
    }

    // Sit with E near bench; toggle the balcony doors with E near the doorway;
    // stand up with E (anywhere) or Up/Down arrows.
    if (input.ePressed) {
      input.ePressed = false;
      if (sittingRef.current) {
        standUp();
      } else {
        const dist = Math.hypot(controller.position.x - BENCH_SPOT.x, controller.position.z - BENCH_SPOT.z);
        const nearDoor = Math.abs(controller.position.x - DOORWAY.x) < 2.4
          && Math.abs(controller.position.z - DOORWAY.z) < 2.6;
        if (dist < 2.6) {
          sittingRef.current = true;
          controller.mode = 'sit';
          const seat = character === 'youssef' ? BENCH_SEATS.youssef : BENCH_SEATS.wesal;
          controller.position.x = seat.x;
          controller.position.z = seat.z;
          controller.position.y = seat.y;
          controller.heading = BENCH_SPOT.rotation;
          speedRef.current = 0;
        // sit on a balcony cafe chair: the nearest seat is preferred; the
        // handler blocks occupied chairs and falls back to the free one
        } else if (
          controller.position.z > BALCONY.z0 + 0.3
          && Math.abs(controller.position.x) < 1.7
          && Math.abs(controller.position.z - BALCONY_TABLE_Z) < 1.3
        ) {
          onChairSit(controller.position.x >= 0 ? 'right' : 'left');
        } else if (nearDoor) {
          toggleDoorRef.current();
        }
      }
    }
    if (sittingRef.current && (input.keys.has('arrowup') || input.keys.has('arrowdown'))) {
      standUp();
    }
    // chair click on my own chair → stand back up
    if (standSignalRef.current) {
      standSignalRef.current = false;
      if (sittingRef.current) standUp();
    }

    // Report doorway proximity (drives the HUD "Open/Close Balcony" button).
    const nearDoorNow = Math.abs(controller.position.x - DOORWAY.x) < 2.4
      && Math.abs(controller.position.z - DOORWAY.z) < 2.6;
    if (nearDoorNow !== wasNearDoor.current) {
      wasNearDoor.current = nearDoorNow;
      nearDoorRef.current(nearDoorNow);
    }

    const dancing = controller.mode === 'dance';

    // Movement — arrow keys only: left/right turn, up forward, down backward
    const sitting = controller.mode === 'sit';
    if (!sitting && !dancing) {
      const rotatingLeft = input.keys.has('arrowleft');
      const rotatingRight = input.keys.has('arrowright');
      const walkingForward = input.keys.has('arrowup');
      const walkingBackward = input.keys.has('arrowdown');

      if (rotatingLeft || rotatingRight || walkingForward || walkingBackward) {
        const turnSpeed = 2.6;
        if (rotatingLeft) controller.heading += turnSpeed * dt;
        if (rotatingRight) controller.heading -= turnSpeed * dt;

        let move = 0;
        if (walkingForward) move = 4.2;
        else if (walkingBackward) move = -2.6;

        if (move !== 0) {
          const tx = controller.position.x + Math.sin(controller.heading) * move * dt;
          const tz = controller.position.z + Math.cos(controller.heading) * move * dt;
          [controller.position.x, controller.position.z] = clampToBounds(tx, tz, doorOpenRef.current);
        }

        controller.mode = 'walk';
        speedRef.current = Math.abs(move);
        onMove(controller.position.x, controller.position.z);
      } else {
        controller.mode = 'walk';
        speedRef.current = 0;
      }
    } else {
      speedRef.current = 0;
      if (dancing) {
        controller.danceTime += dt;
      }
    }

    // Camera follow — orbit yaw/pitch rotates around the avatar; the heading
    // direction is offset by the orbit yaw so arrow keys still walk relative
    // to the body while the camera looks from the dragged angle.
    const focusY = sitting ? 1.1 : 1.3;
    const o = orbit.current;
    const WALL_Z = FLOOR_HALF;
    // closer follow on the balcony so avatar + Nile view frame comfortably
    const camDist = controller.position.z >= WALL_Z + 0.4 ? 3.0 : 6.5;
    camTarget.set(controller.position.x, focusY, controller.position.z);
    const desired = camPos.set(
      controller.position.x - Math.sin(controller.heading + o.yaw) * camDist,
      focusY + 3.4 * Math.max(0.35, Math.min(1.6, o.pitch / 0.32)),
      controller.position.z - Math.cos(controller.heading + o.yaw) * camDist,
    );

    // Wall clamping: inside the room the camera stays within the walls; when
    // the player steps through the doorway it squeezes through the opening;
    // out on the balcony it follows within the railing bounds.
    if (desired.z <= FLOOR_HALF - 0.6) {
      desired.x = Math.max(-FLOOR_HALF + 0.6, Math.min(FLOOR_HALF - 0.6, desired.x));
      desired.z = Math.min(FLOOR_HALF - 0.6, desired.z);
    } else if (desired.z < FLOOR_HALF) {
      desired.x = Math.max(-DOORWAY.w / 2 + 0.25, Math.min(DOORWAY.w / 2 - 0.25, desired.x));
    } else {
      desired.x = Math.max(-(BALCONY.halfW - 0.5), Math.min(BALCONY.halfW - 0.5, desired.x));
      desired.z = Math.min(BALCONY.z1 - 0.5, desired.z);
    }

    // Room bounds in x (and balcony rail bounds) for the zone logic below.
    const camLim = FLOOR_HALF - 0.6;
    const doorHalf = DOORWAY.w / 2 - 0.35;
    const playerInside = controller.position.z < WALL_Z;
    const playerOnBalcony = controller.position.z >= WALL_Z + 0.4;

    camera.position.lerp(desired, Math.min(1, dt * 3.2));

    // Zone-locked south-wall collision, applied AFTER the lerp so the camera
    // can never get trapped behind the wall while the player transitions.
    // A ray from the player to the camera is shortened where it crosses the
    // wall so the camera always stays on the player's side of the wall.
    const cam = camera.position;
    const rayZ = cam.z - controller.position.z;
    if (playerInside && cam.z > WALL_Z - 0.35) {
      if (Math.abs(rayZ) > 0.0001) {
        const t = (WALL_Z - 0.35 - controller.position.z) / rayZ;
        const hitX = controller.position.x + (cam.x - controller.position.x) * t;
        // only pull the camera in when the crossing point is outside the open doorway
        if (Math.abs(hitX) > DOORWAY.w / 2) {
          const k = Math.max(0, Math.min(1, t));
          cam.x = controller.position.x + (cam.x - controller.position.x) * k;
          cam.z = WALL_Z - 0.35;
        }
      }
      if (cam.z > WALL_Z - 0.35) cam.z = WALL_Z - 0.35;
      cam.x = Math.max(-camLim, Math.min(camLim, cam.x));
    } else if (playerOnBalcony && cam.z < WALL_Z + 0.35) {
      if (Math.abs(rayZ) > 0.0001) {
        const t = (WALL_Z + 0.35 - controller.position.z) / rayZ;
        const hitX = controller.position.x + (cam.x - controller.position.x) * t;
        if (Math.abs(hitX) > DOORWAY.w / 2) {
          const k = Math.max(0, Math.min(1, t));
          cam.x = controller.position.x + (cam.x - controller.position.x) * k;
          cam.z = WALL_Z + 0.35;
        }
      }
      if (cam.z < WALL_Z + 0.35) cam.z = WALL_Z + 0.35;
      cam.x = Math.max(-(BALCONY.halfW - 0.5), Math.min(BALCONY.halfW - 0.5, cam.x));
      cam.z = Math.min(BALCONY.z1 - 0.5, cam.z);
    } else if (!playerInside && !playerOnBalcony && cam.z < WALL_Z) {
      // crossing the threshold with the camera momentarily behind the wall —
      // squeeze it through the doorway opening so the view passes cleanly
      cam.x = Math.max(-doorHalf, Math.min(doorHalf, cam.x));
    }

    camTarget.y += 0.6;
    camera.lookAt(camTarget);
  });

  return null;
}
