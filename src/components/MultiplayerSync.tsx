import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { updatePlayer, type AnimState } from '../lib/multiplayer';
import type { CharacterController } from '../lib/input';
import type { BalconySeatId } from '../lib/world';

interface Props {
  selfId: string;
  controller: CharacterController;
  speedRef: React.MutableRefObject<number>;
  mySeat: BalconySeatId | '';
}

const SEND_INTERVAL = 0.12;

export default function MultiplayerSync({ selfId, controller, speedRef, mySeat }: Props) {
  const acc = useRef(0);
  const last = useRef({ x: NaN, y: NaN, z: NaN, rot: NaN, anim: '' as string, seat: '' as string });

  useFrame((_, delta) => {
    acc.current += delta;
    if (acc.current < SEND_INTERVAL) return;
    acc.current = 0;

    const anim: AnimState =
      controller.mode === 'dance'
        ? 'dancing'
        : controller.mode === 'sit'
          ? 'sitting'
          : speedRef.current > 0.05
            ? 'walking'
            : 'idle';
    const y = controller.mode === 'sit' ? controller.position.y : 0;

    const l = last.current;
    const seat = controller.mode === 'sit' ? mySeat : '';
    const moved =
      Math.abs(controller.position.x - l.x) > 0.01 ||
      Math.abs(controller.position.y - l.y) > 0.01 ||
      Math.abs(controller.position.z - l.z) > 0.01 ||
      Math.abs(controller.heading - l.rot) > 0.01 ||
      anim !== l.anim ||
      seat !== l.seat;
    if (!moved) return;

    last.current = { x: controller.position.x, y, z: controller.position.z, rot: controller.heading, anim, seat };
    updatePlayer(selfId, {
      x: Math.round(controller.position.x * 100) / 100,
      y,
      z: Math.round(controller.position.z * 100) / 100,
      rot: Math.round(controller.heading * 100) / 100,
      anim,
      ...(seat === '' ? { seat: null } : { seat }),
    });
  });

  return null;
}
