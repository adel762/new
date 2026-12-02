import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GlbAvatar from './GlbAvatar';
import FloatingHearts from './FloatingHearts';
import { angleLerp } from '../lib/world';
import type { RemotePlayerState } from '../lib/multiplayer';

function RemoteAvatar({ player }: { player: RemotePlayerState }) {
  const controller = useRef({
    position: new THREE.Vector3(player.x, 0, player.z),
    heading: player.rot,
    mode: 'walk' as 'walk' | 'sit' | 'dance',
    danceTime: 0,
  }).current;
  const speedRef = useRef(0);
  const target = useRef(player);
  const heartsSignalRef = useRef(0);
  const root = useRef<THREE.Group>(null);

  target.current = player;

  useEffect(() => {
    if (player.hearts > 0) heartsSignalRef.current += 1;
  }, [player.hearts]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = target.current;
    const k = Math.min(1, dt * 8);
    controller.position.x += (p.x - controller.position.x) * k;
    controller.position.z += (p.z - controller.position.z) * k;
    controller.position.y += (p.y - controller.position.y) * k;
    controller.heading = angleLerp(controller.heading, p.rot, k);

    if (root.current) {
      root.current.position.x = controller.position.x;
      root.current.position.z = controller.position.z;
      root.current.position.y = controller.position.y;
      // same heading value the local avatar uses — no offset, no inversion
      root.current.rotation.y = controller.heading;
    }

    if (p.anim === 'sitting') {
      controller.mode = 'sit';
      speedRef.current = 0;
    } else if (p.anim === 'dancing') {
      controller.mode = 'dance';
      speedRef.current = 0;
    } else {
      controller.mode = 'walk';
      speedRef.current = p.anim === 'walking' ? 4.2 : 0;
    }
  });

  return (
    <group ref={root}>
      <GlbAvatar character={player.character} controller={controller} speedRef={speedRef} selfTransform={false} />
      <FloatingHearts spawnSignalRef={heartsSignalRef} avatarPosRef={{ current: new THREE.Vector3() }} />
    </group>
  );
}

export default function RemotePlayers({ players }: { players: RemotePlayerState[] }) {
  return (
    <group>
      {players.map((p) => (
        <RemoteAvatar key={p.id} player={p} />
      ))}
    </group>
  );
}
