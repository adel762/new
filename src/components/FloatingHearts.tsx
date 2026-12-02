import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Props {
  spawnSignalRef: React.MutableRefObject<number>;
  avatarPosRef: React.MutableRefObject<{ x: number; y: number; z: number }>;
  count?: number;
}

interface HeartInstance {
  offset: THREE.Vector3;
  speed: number;
  wobble: number;
  scale: number;
  born: number;
}

export default function FloatingHearts({ spawnSignalRef, avatarPosRef, count = 14 }: Props) {
  const group = useRef<THREE.Group>(null);
  const hearts = useRef<HeartInstance[]>(
    Array.from({ length: count }, () => ({
      offset: new THREE.Vector3(9999, 9999, 9999),
      speed: 0,
      wobble: 0,
      scale: 1,
      born: -1,
    })),
  );
  const lastSignal = useRef(0);
  const clockRef = useRef(0);

  useFrame(({ clock }) => {
    clockRef.current = clock.getElapsedTime();
    if (spawnSignalRef.current !== lastSignal.current) {
      lastSignal.current = spawnSignalRef.current;
      const base = clockRef.current;
      hearts.current.forEach((h, i) => {
        h.born = base + i * 0.08;
        h.offset.set((Math.random() - 0.5) * 2, 0.4 + Math.random() * 0.4, (Math.random() - 0.5) * 2);
        h.speed = 0.8 + Math.random() * 0.8;
        h.wobble = Math.random() * Math.PI * 2;
        h.scale = 0.5 + Math.random() * 0.5;
      });
    }
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const h = hearts.current[i];
      if (h.born < 0) {
        child.visible = false;
        return;
      }
      const age = clockRef.current - h.born;
      if (age < 0) {
        child.visible = false;
        return;
      }
      child.visible = true;
      const life = 3.2;
      const t = Math.min(age, life);
      child.position.set(
        avatarPosRef.current.x + h.offset.x + Math.sin(h.wobble + age * 2) * 0.25,
        avatarPosRef.current.y + h.offset.y + t * h.speed,
        avatarPosRef.current.z + h.offset.z,
      );
      const fade = age > life * 0.7 ? 1 - (age - life * 0.7) / (life * 0.3) : 1;
      child.scale.setScalar(h.scale * fade * Math.min(1, age * 5));
      child.rotation.y = h.wobble + age;
      if (age > life) h.born = -1;
    });
  });

  return (
    <group ref={group}>
      {hearts.current.map((_, i) => (
        <group key={i} visible={false}>
          <mesh rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.13, 0.24, 12]} />
            <meshStandardMaterial color="#ff6f9c" emissive="#ff4f86" emissiveIntensity={0.5} transparent opacity={0.95} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.075, 0.1, 0]} scale={[1, 1, 0.6]}>
              <sphereGeometry args={[0.095, 10, 10]} />
              <meshStandardMaterial color="#ff6f9c" emissive="#ff4f86" emissiveIntensity={0.5} transparent opacity={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
