import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterId } from '../lib/avatar';
import GlbAvatar from './GlbAvatar';

function Spin({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.5) * 0.7;
  });
  return <group ref={ref}>{children}</group>;
}

export default function AvatarPreview({ character }: { character: CharacterId }) {
  const controller = useRef({ position: new THREE.Vector3(), heading: 0, mode: 'walk' as const, danceTime: 0 }).current;
  const speedRef = useRef(0);
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 1.1, 3.4], fov: 40 }} style={{ background: 'transparent' }}>
      <ambientLight intensity={0.75} color="#ffe8d8" />
      <directionalLight position={[3, 5, 4]} intensity={1.3} color="#fff1dc" castShadow />
      <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#f4c2d2" />
      <Spin>
        <group position={[0, -0.75, 0]}>
          <GlbAvatar character={character} controller={controller} speedRef={speedRef} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
            <circleGeometry args={[0.9, 32]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.25} />
          </mesh>
        </group>
      </Spin>
    </Canvas>
  );
}
