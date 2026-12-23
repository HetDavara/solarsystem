import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { getPlanetTextures } from '../utils/proceduralTextures';
import { ATMOSPHERE_FRAGMENT_SHADER, ATMOSPHERE_VERTEX_SHADER } from '../utils/shaders';

function Moon({ moon, paused, moonTexture }) {
  const moonRef = useRef();
  const angleRef = useRef(Math.random() * Math.PI * 2);

  useFrame((_, delta) => {
    if (!paused) {
      angleRef.current += delta * moon.speed * 0.65;
    }
    if (moonRef.current) {
      moonRef.current.position.set(
        Math.cos(angleRef.current) * moon.orbitRadius,
        Math.sin(angleRef.current * 0.5) * 0.12,
        Math.sin(angleRef.current) * moon.orbitRadius
      );
      moonRef.current.rotation.y += delta * 0.2;
    }
  });

  return (
    <mesh ref={moonRef} castShadow receiveShadow>
      <sphereGeometry args={[moon.radius, 24, 24]} />
      <meshStandardMaterial
        map={moonTexture}
        color={moon.color}
        roughness={0.88}
        metalness={0.05}
      />
    </mesh>
  );
}

function PlanetaryRings({ innerRadius, outerRadius, ringMap, subtle = false }) {
  const geometry = useMemo(() => {
    const geom = new THREE.RingGeometry(innerRadius, outerRadius, 128, 4);
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const v3 = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const dist = v3.length();
      const u = (dist - innerRadius) / (outerRadius - innerRadius);
      uv.setXY(i, u, 0.5);
    }
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, [innerRadius, outerRadius]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        map={ringMap}
        transparent
        opacity={subtle ? 0.45 : 0.94}
        side={THREE.DoubleSide}
        roughness={0.75}
        metalness={0.08}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function Planet({
  planet,
  showOrbit = true,
  showLabel = false,
  paused = false,
  orbitSpeedMultiplier = 1,
  onSelect,
  planetPositionsRef,
  overridePosition = null,
  scaleMultiplier = 1,
}) {
  const groupRef = useRef();
  const surfaceRef = useRef();
  const cloudsRef = useRef();
  const angleRef = useRef(planet.initialAngle);
  const [hovered, setHovered] = useState(false);

  const textures = useMemo(() => getPlanetTextures(planet.id), [planet.id]);
  const moonTextures = useMemo(() => getPlanetTextures('moon'), []);

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor || '#60a5fa') },
      uIntensity: { value: planet.atmosphereIntensity || 0.6 },
    }),
    [planet.atmosphereColor, planet.atmosphereIntensity]
  );

  const orbitPoints = useMemo(() => {
    if (!showOrbit || overridePosition) return [];
    const pts = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push([Math.cos(a) * planet.orbitRadius, 0, Math.sin(a) * planet.orbitRadius]);
    }
    return pts;
  }, [planet.orbitRadius, showOrbit, overridePosition]);

  useFrame((_, delta) => {
    if (!overridePosition) {
      if (!paused) {
        angleRef.current += delta * planet.orbitSpeed * 0.28 * orbitSpeedMultiplier;
      }
      if (groupRef.current) {
        const x = Math.cos(angleRef.current) * planet.orbitRadius;
        const z = Math.sin(angleRef.current) * planet.orbitRadius;
        groupRef.current.position.set(x, 0, z);
        if (planetPositionsRef?.current) {
          if (!planetPositionsRef.current[planet.id]) {
            planetPositionsRef.current[planet.id] = new THREE.Vector3();
          }
          planetPositionsRef.current[planet.id].set(x, 0, z);
        }
      }
    } else if (groupRef.current) {
      groupRef.current.position.set(...overridePosition);
    }

    if (surfaceRef.current && !paused) {
      surfaceRef.current.rotation.y += delta * planet.rotationSpeed * 0.55;
    }
    if (cloudsRef.current && !paused) {
      cloudsRef.current.rotation.y += delta * (planet.rotationSpeed * 0.72);
    }
  });

  const radius = planet.visualRadius * scaleMultiplier;
  const tiltRad = THREE.MathUtils.degToRad(planet.axialTilt || 0);

  return (
    <>
      {showOrbit && !overridePosition && orbitPoints.length > 0 && (
        <Line
          points={orbitPoints}
          color={hovered ? planet.accentColor : '#334155'}
          lineWidth={hovered ? 1.5 : 0.8}
          transparent
          opacity={hovered ? 0.65 : 0.28}
        />
      )}

      <group
        ref={groupRef}
        position={
          overridePosition || [
            Math.cos(planet.initialAngle) * planet.orbitRadius,
            0,
            Math.sin(planet.initialAngle) * planet.orbitRadius,
          ]
        }
      >
        <group rotation={[0, 0, tiltRad]}>
          {/* Main Planet Sphere */}
          <mesh
            ref={surfaceRef}
            castShadow
            receiveShadow
            onClick={(e) => {
              if (onSelect) {
                e.stopPropagation();
                onSelect(planet.id);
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
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap || null}
              bumpScale={planet.id === 'mercury' || planet.id === 'mars' ? 0.045 : 0.02}
              roughnessMap={textures.roughnessMap || null}
              roughness={planet.id === 'earth' ? 0.75 : 0.85}
              metalness={0.05}
              emissiveMap={textures.nightMap || null}
              emissive={planet.id === 'earth' ? new THREE.Color('#ffbe6b') : new THREE.Color('#000000')}
              emissiveIntensity={planet.id === 'earth' ? 0.85 : 0}
            />
          </mesh>

          {/* Earth Animated Cloud Layer */}
          {planet.id === 'earth' && textures.cloudMap && (
            <mesh ref={cloudsRef} scale={1.018}>
              <sphereGeometry args={[radius, 48, 48]} />
              <meshStandardMaterial
                map={textures.cloudMap}
                transparent
                opacity={0.85}
                depthWrite={false}
                roughness={0.9}
              />
            </mesh>
          )}

          {/* Atmospheric Fresnel Glow */}
          {planet.hasAtmosphere && (
            <mesh scale={1.075}>
              <sphereGeometry args={[radius, 48, 48]} />
              <shaderMaterial
                vertexShader={ATMOSPHERE_VERTEX_SHADER}
                fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
                uniforms={atmosphereUniforms}
                transparent
                blending={THREE.AdditiveBlending}
                side={THREE.BackSide}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* 3D Ring System (Saturn & Uranus) */}
          {planet.hasRings && textures.ringMap && planet.ringConfig && (
            <PlanetaryRings
              innerRadius={planet.ringConfig.innerRadius * scaleMultiplier}
              outerRadius={planet.ringConfig.outerRadius * scaleMultiplier}
              ringMap={textures.ringMap}
              subtle={planet.ringConfig.subtle}
            />
          )}
        </group>

        {/* Moons */}
        {planet.moons?.map((moon) => (
          <Moon
            key={moon.name}
            moon={{
              ...moon,
              radius: moon.radius * scaleMultiplier,
              orbitRadius: moon.orbitRadius * scaleMultiplier,
            }}
            paused={paused}
            moonTexture={moonTextures.map}
          />
        ))}

        {/* Floating Label */}
        {(showLabel || hovered) && (
          <Html
            position={[0, radius + 0.9, 0]}
            center
            distanceFactor={38}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-2.5 py-1 rounded-full glass-pill text-[11px] font-display tracking-[0.18em] uppercase text-white/95 whitespace-nowrap flex items-center gap-1.5 shadow-lg">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: planet.accentColor }}
              />
              {planet.name}
            </div>
          </Html>
        )}
      </group>
    </>
  );
}
