import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import { CHARACTERS, type CharacterId } from '../lib/avatar';
import type { CharacterController } from '../lib/input';

const TARGET_HEIGHT = 1.7;

// matches plain, Blender-prefixed and Mixamo-style bone names:
// "LeftUpLeg", "DEF-thigh.L", "mixamorigLeftUpLeg", "upper_leg_l"
const LEFT_BONE = /left|\.l$|_l$|\.l\b|_l\b/i;
const LEG_BONE = /leg|thigh|calf|foot|shin|upleg|lowerleg/i;
const ARM_BONE = /arm|shoulder|hand|forearm|clavicle/i;

interface BoneRig {
  lLeg?: THREE.Object3D;
  rLeg?: THREE.Object3D;
  lArm?: THREE.Object3D;
  rArm?: THREE.Object3D;
  rest: Map<THREE.Object3D, { x: number; z: number }>;
}

function findBone(root: THREE.Object3D, re: RegExp, side: 'l' | 'r'): THREE.Object3D | undefined {
  let hit: THREE.Object3D | undefined;
  root.traverse((o) => {
    if (hit || !o.name) return;
    const n = o.name.toLowerCase();
    const isLeft = LEFT_BONE.test(n) || /\.l$|_l$/.test(n);
    const isRight = /right|\.r$|_r$|\.r\b|_r\b/i.test(n);
    if (side === 'l' && !isLeft) return;
    if (side === 'r' && !isRight) return;
    if (re.test(n)) hit = o;
  });
  return hit;
}

interface Props {
  character: CharacterId;
  controller: CharacterController;
  speedRef: React.MutableRefObject<number>;
  selfTransform?: boolean;
  groupRef?: React.MutableRefObject<THREE.Group | null>;
}

export default function GlbAvatar({ character, controller, speedRef, selfTransform = true, groupRef }: Props) {
  const rootRef = useRef<THREE.Group>(null);
  const root = groupRef ?? rootRef;
  const inner = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const rigRef = useRef<BoneRig | null>(null);
  const swayPhase = useRef(0);
  const activeAction = useRef<THREE.AnimationAction | null>(null);

  const { scene, animations } = useGLTF(CHARACTERS[character].model);

  const clone = useMemo(() => {
    // SkeletonUtils.clone keeps SkinnedMesh -> bone bindings intact
    const c = SkeletonUtils.clone(scene);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });
    return c;
  }, [scene]);

  const { scale, yOffset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = TARGET_HEIGHT / Math.max(size.y, 0.0001);
    return { scale: s, yOffset: -box.min.y * s };
  }, [clone]);

  // One mixer per cloned scene, bound directly to the clone so bone bindings
  // are correct. Created only when the clone changes; updated every frame in
  // useFrame below.
  const mixer = useMemo(() => new THREE.AnimationMixer(clone), [clone]);
  const actions = useMemo(() => {
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of animations) map[clip.name] = mixer.clipAction(clip);
    return map;
  }, [mixer, animations]);

  const walkClip = useMemo(() => animations.find((a) => /walk|run|move/i.test(a.name)), [animations]);
  const idleClip = useMemo(() => animations.find((a) => /idle|stand|breath/i.test(a.name)), [animations]);

  // start the walk action immediately on mount so the model never renders
  // as an unposed A-pose skeleton
  useEffect(() => {
    const first = walkClip ? walkClip.name : animations[0]?.name;
    if (first && actions[first]) {
      actions[first].reset().fadeIn(0.25).play();
      activeAction.current = actions[first];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mixer]);

  useEffect(() => {
    useGLTF.preload(CHARACTERS[character].model);
  }, [character]);

  // detect a usable bone rig once, for the procedural fallback
  useEffect(() => {
    rigRef.current = null;
    if (animations.length > 0) return;
    const lLeg = findBone(clone, LEG_BONE, 'l');
    const rLeg = findBone(clone, LEG_BONE, 'r');
    if (!lLeg || !rLeg) return;
    const rig: BoneRig = { lLeg, rLeg, rest: new Map() };
    rig.lArm = findBone(clone, ARM_BONE, 'l');
    rig.rArm = findBone(clone, ARM_BONE, 'r');
    for (const bone of [lLeg, rLeg, rig.lArm, rig.rArm]) {
      if (bone) rig.rest.set(bone, { x: bone.rotation.x, z: bone.rotation.z });
    }
    rigRef.current = rig;
  }, [clone, animations]);

  const play = (clipName: string, timeScale = 1) => {
    const action = actions[clipName];
    if (!action) return;
    // always restore playback — a frozen (timeScale 0) active action must
    // resume even when it is already the current action
    action.timeScale = timeScale;
    action.paused = false;
    if (activeAction.current === action) return;
    action.reset().fadeIn(0.25).play();
    activeAction.current?.fadeOut(0.25);
    activeAction.current = action;
  };

  // Freeze a clip at a natural standing frame (arms down, feet close together).
  // Uses timeScale = 0 so the mixer keeps processing the action and holds the pose
  // without snapping back to the bind/rest pose (A-pose).
  const freezeAt = (action: THREE.AnimationAction) => {
    if (activeAction.current !== action) {
      action.reset().fadeIn(0.25).play();
      activeAction.current?.fadeOut(0.25);
      activeAction.current = action;
    }
    action.timeScale = 0;
    action.paused = false;
    const targetTime = action.getClip().duration * 0.25;
    if (Math.abs(action.time - targetTime) > 0.01) {
      action.time = targetTime;
    }
  };

  useFrame((_, delta) => {
    if (!root.current || !inner.current) return;
    if (selfTransform) {
      root.current.position.x = controller.position.x;
      root.current.position.z = controller.position.z;
      root.current.position.y = controller.mode === 'sit' ? controller.position.y : 0;
      root.current.rotation.y = controller.heading;
    }

    const dt = Math.min(delta, 0.05);
    const speed = speedRef.current;
    const moving = speed > 0.05;
    const dancing = controller.mode === 'dance';
    if (dancing) controller.danceTime += dt;
    swayPhase.current += dt * (dancing ? 7 : moving ? 9 : 1.6);

    // drive the mixer every frame so clips (playing or frozen) always pose the model
    if (animations.length > 0) mixer.update(dt);

    if (animations.length > 0 && actions) {
      // real clips drive the character
      if (dancing && walkClip) {
        play(walkClip.name, 1.8);
      } else if (moving) {
        play(walkClip ? walkClip.name : animations[0].name);
      } else if (idleClip) {
        play(idleClip.name);
      } else {
        // No idle clip — freeze the walk/first clip at a frame where arms hang
        // naturally at the sides instead of stopping (which resets to A-pose).
        const clipName = walkClip ? walkClip.name : animations[0].name;
        const action = actions[clipName];
        if (action) freezeAt(action);
      }
    } else {
      // whole-body bob/sway fallback
      if (dancing) {
        const t = controller.danceTime;
        inner.current.position.y = Math.abs(Math.sin(t * 7)) * 0.14;
        inner.current.rotation.z = Math.sin(t * 7) * 0.18;
        inner.current.rotation.y = Math.sin(t * 3.5) * 0.35;
      } else if (moving) {
        inner.current.position.y = Math.abs(Math.sin(swayPhase.current)) * 0.055;
        inner.current.rotation.z = Math.sin(swayPhase.current) * 0.045;
        inner.current.rotation.y = 0;
      } else {
        inner.current.position.y = Math.sin(swayPhase.current) * 0.012;
        inner.current.rotation.z = 0;
        inner.current.rotation.y = 0;
      }

      // limb swing if humanoid bones exist (handles Blender/Mixamo naming)
      const rig = rigRef.current;
      if (rig) {
        const swing = dancing
          ? Math.sin(controller.danceTime * 7) * 0.9
          : moving
            ? Math.sin(swayPhase.current) * 0.55
            : 0;
        const armSwing = dancing
          ? -1.2 + Math.sin(controller.danceTime * 7) * 0.5
          : moving
            ? -Math.sin(swayPhase.current) * 0.4
            : 0;
        const idleDrop = !moving && !dancing ? 0.12 : 0;
        if (rig.lLeg) rig.lLeg.rotation.x = (rig.rest.get(rig.lLeg)?.x ?? 0) + swing;
        if (rig.rLeg) rig.rLeg.rotation.x = (rig.rest.get(rig.rLeg)?.x ?? 0) - swing;
        if (rig.lArm) rig.lArm.rotation.x = (rig.rest.get(rig.lArm)?.x ?? 0) + armSwing - idleDrop;
        if (rig.rArm) rig.rArm.rotation.x = (rig.rest.get(rig.rArm)?.x ?? 0) - armSwing - idleDrop;
      }
    }

  });

  return (
    <group ref={root}>
      <group ref={inner}>
        <group ref={modelRef}>
          <primitive object={clone} scale={scale} position={[0, yOffset, 0]} dispose={null} />
        </group>
      </group>
    </group>
  );
}
