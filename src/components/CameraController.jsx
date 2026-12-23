import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { SCENES } from '../animations/scrollAnimations';
import { PLANET_MAP, SUN_DATA } from '../data/planets';

export default function CameraController({
  mode = 'cinematic',
  scrollProgressRef,
  planetPositionsRef,
  focusTargetId = null,
  resetSignal = 0,
  reducedMotion = false,
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef();
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const posA = useRef(new THREE.Vector3());
  const posB = useRef(new THREE.Vector3());
  const offA = useRef(new THREE.Vector3());
  const offB = useRef(new THREE.Vector3());
  const isTransitioningFocus = useRef(false);

  useEffect(() => {
    if (mode === 'explore') {
      isTransitioningFocus.current = true;
      const timer = setTimeout(() => {
        isTransitioningFocus.current = false;
      }, 1250);
      return () => clearTimeout(timer);
    }
  }, [mode, focusTargetId, resetSignal]);

  const getBodyPosition = (id, outVec, elapsedTime = 0) => {
    if (!id || id === 'sun' || id === 'intro' || id === 'overview') {
      return outVec.set(0, 0, 0);
    }
    if (id === 'asteroid-belt') {
      const a = 0.8 + elapsedTime * 0.015;
      return outVec.set(Math.cos(a) * 56, 0.4, Math.sin(a) * 56);
    }
    const tracked = planetPositionsRef?.current?.[id];
    if (tracked) {
      return outVec.copy(tracked);
    }
    const p = PLANET_MAP[id];
    if (p) {
      return outVec.set(
        Math.cos(p.initialAngle) * p.orbitRadius,
        0,
        Math.sin(p.initialAngle) * p.orbitRadius
      );
    }
    return outVec.set(0, 0, 0);
  };

  useFrame((state, delta) => {
    const smoothFactor = 1 - Math.exp(-delta * (reducedMotion ? 8 : 4.4));
    const time = state.clock.elapsedTime;
    const isPortrait = size.width < size.height;

    if (mode === 'cinematic') {
      const p = THREE.MathUtils.clamp(scrollProgressRef?.current ?? 0, 0, 1);
      const maxIdx = SCENES.length - 1;
      const scaled = p * maxIdx;
      const idxA = Math.min(maxIdx, Math.floor(scaled));
      const idxB = Math.min(maxIdx, idxA + 1);
      const rawT = scaled - idxA;
      // Smoothstep easing between scenes
      const t = rawT * rawT * (3 - 2 * rawT);

      const sceneA = SCENES[idxA];
      const sceneB = SCENES[idxB];

      getBodyPosition(sceneA.targetId, posA.current, time);
      getBodyPosition(sceneB.targetId, posB.current, time);

      desiredTarget.current.lerpVectors(posA.current, posB.current, t);
      desiredTarget.current.y += THREE.MathUtils.lerp(
        sceneA.lookOffset[1],
        sceneB.lookOffset[1],
        t
      );

      offA.current.set(...sceneA.offset);
      offB.current.set(...sceneB.offset);
      const blendedOffset = offA.current.lerp(offB.current, t);

      // Responsive portrait framing so planets stay visible inside narrow mobile screens
      if (isPortrait) {
        const isWideScene =
          sceneA.id === 'intro' ||
          sceneA.id === 'overview' ||
          sceneB.id === 'intro' ||
          sceneB.id === 'overview';
        const distScale = isWideScene ? 1.48 : 1.32;
        blendedOffset.multiplyScalar(distScale);
      }

      // Subtle cinematic camera orbit sway
      if (!reducedMotion) {
        const swayAmp = THREE.MathUtils.lerp(sceneA.sway, sceneB.sway, t);
        blendedOffset.x += Math.sin(time * 0.28) * swayAmp;
        blendedOffset.y += Math.cos(time * 0.22) * (swayAmp * 0.35);
      }

      desiredPos.current.copy(desiredTarget.current).add(blendedOffset);

      camera.position.lerp(desiredPos.current, smoothFactor);
      currentLookAt.current.lerp(desiredTarget.current, smoothFactor);
      camera.lookAt(currentLookAt.current);

      const baseFov = THREE.MathUtils.lerp(sceneA.fov || 45, sceneB.fov || 45, t);
      const targetFov = isPortrait ? Math.min(66, baseFov + 14) : baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, smoothFactor);
        camera.updateProjectionMatrix();
      }
      return;
    }

    // Explore mode with OrbitControls
    if (mode === 'explore' && controlsRef.current) {
      const targetExploreFov = isPortrait ? 58 : 45;
      if (Math.abs(camera.fov - targetExploreFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetExploreFov, smoothFactor);
        camera.updateProjectionMatrix();
      }

      if (focusTargetId && focusTargetId !== 'overview') {
        getBodyPosition(focusTargetId, desiredTarget.current, time);
        controlsRef.current.target.lerp(desiredTarget.current, smoothFactor * 1.4);

        if (isTransitioningFocus.current) {
          const p = PLANET_MAP[focusTargetId];
          const baseDist =
            focusTargetId === 'sun'
              ? SUN_DATA.visualRadius * 3.0
              : p
              ? p.cameraDistance
              : 18;
          const dist = isPortrait ? baseDist * 1.35 : baseDist;
          desiredPos.current
            .copy(desiredTarget.current)
            .add(new THREE.Vector3(dist * 0.72, dist * 0.38, dist * 0.85));
          camera.position.lerp(desiredPos.current, smoothFactor * 1.25);
        }
      } else if (isTransitioningFocus.current) {
        desiredTarget.current.set(0, 0, 0);
        if (isPortrait) {
          desiredPos.current.set(0, 120, 225);
        } else {
          desiredPos.current.set(0, 88, 170);
        }
        controlsRef.current.target.lerp(desiredTarget.current, smoothFactor * 1.2);
        camera.position.lerp(desiredPos.current, smoothFactor * 1.2);
      }
      controlsRef.current.update();
    }
  });

  if (mode === 'explore') {
    return (
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.055}
        rotateSpeed={0.65}
        zoomSpeed={0.85}
        panSpeed={0.65}
        minDistance={2.2}
        maxDistance={340}
      />
    );
  }

  return null;
}
