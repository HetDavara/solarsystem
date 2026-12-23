import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SUN_DATA } from '../data/planets';
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
  SUN_FRAGMENT_SHADER,
  SUN_VERTEX_SHADER,
} from '../utils/shaders';

export default function Sun({ onSelect, radius = SUN_DATA.visualRadius }) {
  const sunRef = useRef();
  const flareRef = useRef();

  const sunUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  const coronaUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#ff7b1c') },
      uIntensity: { value: 0.95 },
    }),
    []
  );

  const haloTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    grad.addColorStop(0.28, 'rgba(255, 130, 30, 0.45)');
    grad.addColorStop(0.65, 'rgba(255, 80, 10, 0.12)');
    grad.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Solar flare particles
  const flarePositions = useMemo(() => {
    const count = 140;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = radius * (1.08 + Math.random() * 0.35);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [radius]);

  useFrame((_, delta) => {
    sunUniforms.uTime.value += delta;
    if (sunRef.current) {
      sunRef.current.rotation.y += delta * 0.04;
    }
    if (flareRef.current) {
      flareRef.current.rotation.y -= delta * 0.06;
      flareRef.current.rotation.z += delta * 0.02;
    }
  });

  return (
    <group>
      {/* Dynamic Solar Point Light illuminating all planets */}
      <pointLight
        position={[0, 0, 0]}
        intensity={3.6}
        distance={600}
        decay={0.18}
        color="#fff4e0"
        castShadow
      />
      <ambientLight intensity={0.22} color="#1e293b" />

      {/* Core Animated Sun Sphere */}
      <mesh
        ref={sunRef}
        onClick={(e) => {
          if (onSelect) {
            e.stopPropagation();
            onSelect('sun');
          }
        }}
        onPointerOver={() => {
          if (onSelect) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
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

      {/* Glowing Corona Shell */}
      <mesh scale={1.18}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMOSPHERE_VERTEX_SHADER}
          fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
          uniforms={coronaUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Volumetric Outer Halo */}
      <sprite scale={[radius * 4.4, radius * 4.4, 1]}>
        <spriteMaterial
          map={haloTexture}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.78}
        />
      </sprite>

      {/* Subtle Solar Flare Particles */}
      <points ref={flareRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={140}
            array={flarePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.22}
          color="#fdba74"
          transparent
          opacity={0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
