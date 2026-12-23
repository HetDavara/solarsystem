import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { SUN_DATA } from '../data/planets';
import {
  CORONA_FRAGMENT_SHADER,
  CORONA_VERTEX_SHADER,
  SUN_FRAGMENT_SHADER,
  SUN_VERTEX_SHADER,
} from '../utils/shaders';

export default function Sun({ onSelect, radius = SUN_DATA.visualRadius, showLabel = false, isMobile = false }) {
  const sunRef = useRef();
  const flareRef = useRef();
  const prominenceRef = useRef();
  const haloRef = useRef();
  const [hovered, setHovered] = useState(false);

  const sunUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  const coronaUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#fbbf24') },
      uIntensity: { value: 0.92 },
      uTime: { value: 0 },
    }),
    []
  );

  const haloTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 232, 160, 0.98)');
    grad.addColorStop(0.24, 'rgba(255, 145, 40, 0.52)');
    grad.addColorStop(0.58, 'rgba(255, 80, 12, 0.14)');
    grad.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Subtle anamorphic lens flare streak texture
  const streakTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 32, 2, 128, 32, 128);
    grad.addColorStop(0, 'rgba(255, 225, 175, 0.55)');
    grad.addColorStop(0.4, 'rgba(255, 160, 80, 0.18)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Dynamic solar flare particles
  const { flarePositions, flareBase } = useMemo(() => {
    const count = 220;
    const arr = new Float32Array(count * 3);
    const base = [];
    for (let i = 0; i < count; i++) {
      const r = radius * (1.06 + Math.random() * 0.42);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
      base.push({ x, y, z, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 1.4 });
    }
    return { flarePositions: arr, flareBase: base };
  }, [radius]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    sunUniforms.uTime.value += delta;
    coronaUniforms.uTime.value += delta;

    if (sunRef.current) {
      sunRef.current.rotation.y += delta * 0.04;
    }
    if (prominenceRef.current) {
      prominenceRef.current.rotation.y += delta * 0.05;
      prominenceRef.current.rotation.z = Math.sin(t * 0.3) * 0.08;
    }
    if (flareRef.current) {
      flareRef.current.rotation.y -= delta * 0.055;
      const posAttr = flareRef.current.geometry.attributes.position;
      for (let i = 0; i < flareBase.length; i++) {
        const b = flareBase[i];
        const pulse = 1 + Math.sin(t * b.speed + b.phase) * 0.08;
        posAttr.array[i * 3] = b.x * pulse;
        posAttr.array[i * 3 + 1] = b.y * pulse;
        posAttr.array[i * 3 + 2] = b.z * pulse;
      }
      posAttr.needsUpdate = true;
    }
    if (haloRef.current) {
      const targetScale = radius * (hovered ? 4.8 : 4.5 + Math.sin(t * 1.2) * 0.12);
      haloRef.current.scale.set(targetScale, targetScale, 1);
    }
  });

  return (
    <group>
      {/* Dynamic Solar Point Light illuminating all planets */}
      <pointLight
        position={[0, 0, 0]}
        intensity={3.8}
        distance={650}
        decay={0.16}
        color="#fff5e4"
        castShadow={!isMobile}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <ambientLight intensity={0.24} color="#1e293b" />
      <hemisphereLight args={['#38bdf8', '#02040a', 0.14]} />

      {/* Core Animated Sun Sphere */}
      <mesh
        ref={sunRef}
        onClick={(e) => {
          if (onSelect) {
            e.stopPropagation();
            onSelect('sun');
          }
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (onSelect) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          vertexShader={SUN_VERTEX_SHADER}
          fragmentShader={SUN_FRAGMENT_SHADER}
          uniforms={sunUniforms}
        />
      </mesh>

      {/* Animated Glowing Corona Shell */}
      <mesh scale={1.2}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={CORONA_VERTEX_SHADER}
          fragmentShader={CORONA_FRAGMENT_SHADER}
          uniforms={coronaUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Solar Prominence Loops */}
      <group ref={prominenceRef}>
        {[
          { rot: [0.4, 0.2, 0.8], scale: 1.04 },
          { rot: [-0.9, 1.1, 0.2], scale: 1.05 },
          { rot: [1.2, -0.6, 1.4], scale: 1.03 },
        ].map((arc, idx) => (
          <mesh key={idx} rotation={arc.rot} scale={arc.scale}>
            <torusGeometry args={[radius * 0.96, radius * 0.018, 12, 64, Math.PI * 0.55]} />
            <meshBasicMaterial
              color="#ea580c"
              transparent
              opacity={0.42}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Volumetric Outer Halo */}
      <sprite ref={haloRef} scale={[radius * 4.5, radius * 4.5, 1]}>
        <spriteMaterial
          map={haloTexture}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.82}
        />
      </sprite>

      {/* Subtle Anamorphic Lens Flare Streak */}
      <sprite scale={[radius * 7.5, radius * 1.1, 1]}>
        <spriteMaterial
          map={streakTexture}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.28}
        />
      </sprite>

      {/* Dynamic Solar Flare Particles */}
      <points ref={flareRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={220}
            array={flarePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.22}
          color="#fdba74"
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {(showLabel || hovered) && (
        <Html
          position={[0, radius + 1.3, 0]}
          center
          distanceFactor={45}
          style={{ pointerEvents: 'none' }}
        >
          <div className="px-2.5 py-1 rounded-full glass-pill text-[11px] font-display tracking-[0.18em] uppercase text-amber-200 whitespace-nowrap flex items-center gap-1.5 shadow-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            The Sun
          </div>
        </Html>
      )}
    </group>
  );
}
