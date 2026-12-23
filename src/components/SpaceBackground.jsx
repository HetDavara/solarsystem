import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import StarField from './StarField';

function AsteroidBelt({ count = 550, paused = false }) {
  const meshRef = useRef();

  const asteroids = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 52 + Math.random() * 9.5;
      const y = (Math.random() - 0.5) * 3.2;
      const scale = 0.08 + Math.random() * 0.22;
      const speed = 0.02 + Math.random() * 0.025;
      const rot = [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI];
      items.push({ angle, radius, y, scale, speed, rot });
    }
    return items;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    asteroids.forEach((a, i) => {
      dummy.position.set(Math.cos(a.angle) * a.radius, a.y, Math.sin(a.angle) * a.radius);
      dummy.rotation.set(a.rot[0], a.rot[1], a.rot[2]);
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [asteroids, dummy]);

  useFrame((_, delta) => {
    if (paused || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.025;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#78716c" roughness={0.92} metalness={0.12} />
    </instancedMesh>
  );
}

function NebulaClouds() {
  const clouds = useMemo(
    () => [
      { pos: [-220, 60, -280], color: '#1e3a8a', scale: 260, opacity: 0.12 },
      { pos: [260, -40, -240], color: '#4c1d95', scale: 240, opacity: 0.1 },
      { pos: [0, 120, 300], color: '#0e7490', scale: 280, opacity: 0.09 },
      { pos: [-280, -90, 180], color: '#312e81', scale: 230, opacity: 0.1 },
    ],
    []
  );

  const glowTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, []);

  return (
    <group>
      {clouds.map((c, idx) => (
        <sprite key={idx} position={c.pos} scale={[c.scale, c.scale, 1]}>
          <spriteMaterial
            map={glowTexture}
            color={c.color}
            transparent
            opacity={c.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}

export default function SpaceBackground({
  isMobile = false,
  showAsteroidBelt = true,
  paused = false,
}) {
  return (
    <group>
      <color attach="background" args={['#02040a']} />
      <fogExp2 attach="fog" args={['#02040a', 0.0009]} />
      <StarField count={isMobile ? 1800 : 4800} dustCount={isMobile ? 200 : 550} />
      <NebulaClouds />
      {showAsteroidBelt && (
        <AsteroidBelt count={isMobile ? 220 : 550} paused={paused} />
      )}
    </group>
  );
}
