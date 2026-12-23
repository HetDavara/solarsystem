import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STAR_FRAGMENT_SHADER, STAR_VERTEX_SHADER } from '../utils/shaders';

export default function StarField({ count = 4800, dustCount = 650, radius = 700 }) {
  const deepStarsRef = useRef();
  const nearStarsRef = useRef();
  const dustRef = useRef();
  const { camera, gl } = useThree();

  const deepUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  const nearUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  const buildStarLayer = (layerCount, minR, maxR, minSize, maxSize) => {
    const pos = new Float32Array(layerCount * 3);
    const col = new Float32Array(layerCount * 3);
    const sizes = new Float32Array(layerCount);
    const phases = new Float32Array(layerCount);

    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#dbeafe'),
      new THREE.Color('#fef3c7'),
      new THREE.Color('#fed7aa'),
      new THREE.Color('#93c5fd'),
      new THREE.Color('#fde68a'),
    ];

    for (let i = 0; i < layerCount; i++) {
      const r = minR + Math.random() * (maxR - minR);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);

      const c = starPalette[Math.floor(Math.random() * starPalette.length)];
      const brightness = 0.5 + Math.random() * 0.5;
      col[i * 3] = c.r * brightness;
      col[i * 3 + 1] = c.g * brightness;
      col[i * 3 + 2] = c.b * brightness;

      sizes[i] = minSize + Math.pow(Math.random(), 2) * (maxSize - minSize);
      phases[i] = Math.random() * Math.PI * 2;
    }

    return { positions: pos, colors: col, sizes, phases };
  };

  const deepCount = Math.floor(count * 0.72);
  const nearCount = count - deepCount;

  const deepLayer = useMemo(
    () => buildStarLayer(deepCount, radius * 0.55, radius, 1.0, 2.4),
    [deepCount, radius]
  );

  const nearLayer = useMemo(
    () => buildStarLayer(nearCount, radius * 0.28, radius * 0.65, 1.6, 3.8),
    [nearCount, radius]
  );

  const dustPositions = useMemo(() => {
    const pos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 16 + Math.random() * 190;
      const theta = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 48;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    return pos;
  }, [dustCount]);

  useFrame((_, delta) => {
    deepUniforms.uTime.value += delta;
    nearUniforms.uTime.value += delta;

    // Subtle multi-layer parallax relative to camera motion
    if (deepStarsRef.current) {
      deepStarsRef.current.rotation.y += delta * 0.003;
      deepStarsRef.current.position.x = camera.position.x * 0.12;
      deepStarsRef.current.position.y = camera.position.y * 0.12;
    }
    if (nearStarsRef.current) {
      nearStarsRef.current.rotation.y += delta * 0.0055;
      nearStarsRef.current.position.x = camera.position.x * 0.04;
      nearStarsRef.current.position.y = camera.position.y * 0.04;
    }
    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * 0.009;
    }
  });

  return (
    <group>
      {/* Deep Parallax Star Layer */}
      <points ref={deepStarsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={deepCount} array={deepLayer.positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={deepCount} array={deepLayer.colors} itemSize={3} />
          <bufferAttribute attach="attributes-aSize" count={deepCount} array={deepLayer.sizes} itemSize={1} />
          <bufferAttribute attach="attributes-aPhase" count={deepCount} array={deepLayer.phases} itemSize={1} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={STAR_VERTEX_SHADER}
          fragmentShader={STAR_FRAGMENT_SHADER}
          uniforms={deepUniforms}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Near Bright Parallax Star Layer */}
      <points ref={nearStarsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={nearCount} array={nearLayer.positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={nearCount} array={nearLayer.colors} itemSize={3} />
          <bufferAttribute attach="attributes-aSize" count={nearCount} array={nearLayer.sizes} itemSize={1} />
          <bufferAttribute attach="attributes-aPhase" count={nearCount} array={nearLayer.phases} itemSize={1} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={STAR_VERTEX_SHADER}
          fragmentShader={STAR_FRAGMENT_SHADER}
          uniforms={nearUniforms}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Floating Cosmic Dust */}
      <points ref={dustRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={dustCount} array={dustPositions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.38}
          color="#7dd3fc"
          transparent
          opacity={0.34}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
