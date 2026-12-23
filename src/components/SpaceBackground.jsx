import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import StarField from './StarField';

function AsteroidBelt({ count = 650, paused = false }) {
  const meshRef = useRef();

  // Irregular rocky geometry
  const geometry = useMemo(() => {
    const geom = new THREE.DodecahedronGeometry(1, 0);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const jitter = 0.78 + ((Math.sin(vx * 12.9 + vy * 7.2 + vz * 5.3) * 0.5 + 0.5) * 0.42);
      pos.setXYZ(i, vx * jitter, vy * jitter * 0.78, vz * jitter);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  const asteroids = useMemo(() => {
    const items = [];
    const palette = ['#78716c', '#a8a29e', '#57534e', '#8c7a6b', '#6b7280'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 51.5 + Math.random() * 11;
      const y = (Math.random() - 0.5) * 3.8;
      const scale = 0.08 + Math.pow(Math.random(), 1.6) * 0.28;
      const rot = [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI];
      const color = new THREE.Color(palette[i % palette.length]);
      items.push({ angle, radius, y, scale, rot, color });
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
      meshRef.current.setColorAt(i, a.color);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [asteroids, dummy]);

  useFrame((_, delta) => {
    if (paused || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.022;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, null, count]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.92} metalness={0.14} />
    </instancedMesh>
  );
}

function Comets({ paused = false }) {
  const comet1Ref = useRef();
  const comet2Ref = useRef();
  const tail1Ref = useRef();
  const tail2Ref = useRef();
  const tRef = useRef(0);

  const tailTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 16, 128, 16);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
    grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.42)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 32);
    return new THREE.CanvasTexture(canvas);
  }, []);

  const updateComet = (group, tail, angle, a, b, tiltY) => {
    if (!group) return;
    const x = Math.cos(angle) * a + 18;
    const z = Math.sin(angle) * b;
    const y = Math.sin(angle) * tiltY;
    group.position.set(x, y, z);
    if (tail) {
      // Point tail radially away from the Sun (0,0,0)
      const away = new THREE.Vector3(x, y, z).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), away);
      tail.quaternion.copy(quat);
    }
  };

  useFrame((_, delta) => {
    if (!paused) tRef.current += delta;
    const t = tRef.current;
    updateComet(comet1Ref.current, tail1Ref.current, t * 0.14 + 0.8, 72, 42, 12);
    updateComet(comet2Ref.current, tail2Ref.current, -t * 0.09 + 3.4, 110, 64, -18);
  });

  return (
    <group>
      {[
        { gRef: comet1Ref, tRef: tail1Ref, len: 10 },
        { gRef: comet2Ref, tRef: tail2Ref, len: 13 },
      ].map((c, i) => (
        <group key={i} ref={c.gRef}>
          <mesh>
            <sphereGeometry args={[0.28, 16, 16]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
          <group ref={c.tRef}>
            <mesh position={[c.len * 0.5, 0, 0]}>
              <planeGeometry args={[c.len, 1.3]} />
              <meshBasicMaterial
                map={tailTexture}
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[c.len * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[c.len, 1.3]} />
              <meshBasicMaterial
                map={tailTexture}
                transparent
                opacity={0.65}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function ShootingStars() {
  const groupRef = useRef();
  const meteors = useMemo(
    () =>
      Array.from({ length: 4 }, (_, i) => ({
        speed: 85 + i * 24,
        cycle: 6 + i * 3.5,
        offset: i * 2.1,
        start: new THREE.Vector3(
          (i % 2 === 0 ? -1 : 1) * (160 + i * 40),
          90 + i * 25,
          -180 + i * 70
        ),
        dir: new THREE.Vector3(i % 2 === 0 ? 1 : -1, -0.45, 0.3).normalize(),
      })),
    []
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((mesh, i) => {
      const m = meteors[i];
      const localT = (t + m.offset) % m.cycle;
      if (localT < 1.35) {
        mesh.visible = true;
        mesh.position.copy(m.start).addScaledVector(m.dir, localT * m.speed);
        mesh.material.opacity = Math.sin((localT / 1.35) * Math.PI) * 0.85;
      } else {
        mesh.visible = false;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {meteors.map((m, idx) => {
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.dir);
        return (
          <mesh key={idx} quaternion={quat} visible={false}>
            <cylinderGeometry args={[0.04, 0.22, 16, 6]} />
            <meshBasicMaterial
              color="#bae6fd"
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function NebulaAndGalaxies() {
  const clouds = useMemo(
    () => [
      { pos: [-230, 65, -290], color: '#1e3a8a', scale: 290, opacity: 0.14 },
      { pos: [265, -45, -250], color: '#4c1d95', scale: 260, opacity: 0.11 },
      { pos: [10, 130, 310], color: '#0e7490', scale: 300, opacity: 0.1 },
      { pos: [-290, -95, 190], color: '#312e81', scale: 245, opacity: 0.11 },
      { pos: [180, 140, -180], color: '#7c2d12', scale: 210, opacity: 0.06 },
    ],
    []
  );

  const glowTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.3)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Procedural distant spiral galaxy texture
  const galaxyTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.translate(128, 128);
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    core.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
    core.addColorStop(0.35, 'rgba(186, 230, 253, 0.45)');
    core.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();

    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 160; i++) {
        const t = i / 160;
        const angle = arm * Math.PI + t * 5.2 + (Math.random() - 0.5) * 0.45;
        const r = 8 + t * 105;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r * 0.62;
        const alpha = (1 - t) * 0.32;
        ctx.fillStyle = `rgba(191, 219, 254, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.4 + Math.random() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return new THREE.CanvasTexture(canvas);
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

      {/* Distant Spiral Galaxies */}
      <sprite position={[-320, 145, -360]} scale={[95, 65, 1]}>
        <spriteMaterial
          map={galaxyTexture}
          transparent
          opacity={0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite position={[340, -110, 290]} scale={[80, 52, 1]}>
        <spriteMaterial
          map={galaxyTexture}
          color="#fde68a"
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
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
      <fogExp2 attach="fog" args={['#02040a', 0.0008]} />
      <StarField count={isMobile ? 2000 : 5200} dustCount={isMobile ? 220 : 650} />
      <NebulaAndGalaxies />
      <ShootingStars />
      {showAsteroidBelt && (
        <>
          <AsteroidBelt count={isMobile ? 260 : 650} paused={paused} />
          <Comets paused={paused} />
        </>
      )}
    </group>
  );
}
