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
      if (!paused) {
        moonRef.current.rotation.y += delta * 0.2;
      }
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
        roughness={0.72}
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
  isSelected = false,
  isMobile = false,
}) {
  const groupRef = useRef();
  const surfaceRef = useRef();
  const cloudsRef = useRef();
  const highlightRingRef = useRef();
  const angleRef = useRef(planet.initialAngle);
  const [hovered, setHovered] = useState(false);

  const textures = useMemo(() => getPlanetTextures(planet.id, isMobile), [planet.id, isMobile]);
  const moonTextures = useMemo(() => getPlanetTextures('moon', isMobile), [isMobile]);

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor || '#60a5fa') },
      uIntensity: { value: planet.atmosphereIntensity || 0.6 },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
      uHoverBoost: { value: 0 },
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

  useFrame((state, delta) => {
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
      const cloudSpeed = planet.id === 'venus' ? -0.35 : planet.rotationSpeed * 0.72;
      cloudsRef.current.rotation.y += delta * cloudSpeed;
    }

    // Smooth atmospheric hover boost
    const targetBoost = hovered || isSelected ? 0.55 : 0;
    atmosphereUniforms.uHoverBoost.value = THREE.MathUtils.lerp(
      atmosphereUniforms.uHoverBoost.value,
      targetBoost,
      1 - Math.exp(-delta * 8)
    );

    if (highlightRingRef.current) {
      highlightRingRef.current.rotation.z = state.clock.elapsedTime * 0.5;
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.02;
      highlightRingRef.current.scale.setScalar(s);
    }
  });

  const radius = planet.visualRadius * scaleMultiplier;
  const tiltRad = THREE.MathUtils.degToRad(planet.axialTilt || 0);
  const highlighted = hovered || isSelected;

  return (
    <>
      {showOrbit && !overridePosition && orbitPoints.length > 0 && (
        <Line
          points={orbitPoints}
          color={highlighted ? planet.accentColor : '#334155'}
          lineWidth={highlighted ? 1.8 : 0.8}
          transparent
          opacity={highlighted ? 0.75 : 0.28}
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
            <sphereGeometry args={[radius, isMobile ? 40 : 64, isMobile ? 40 : 64]} />
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap || null}
              bumpScale={planet.id === 'mercury' || planet.id === 'mars' ? 0.05 : 0.022}
              roughnessMap={textures.roughnessMap || null}
              roughness={
                planet.id === 'earth'
                  ? 0.78
                  : planet.id === 'mercury' || planet.id === 'mars'
                  ? 0.94
                  : 0.88
              }
              metalness={planet.id === 'earth' ? 0.04 : planet.id === 'mercury' || planet.id === 'mars' ? 0.02 : 0.0}
              emissiveMap={textures.nightMap || null}
              emissive={
                planet.id === 'earth'
                  ? new THREE.Color('#ffbe6b')
                  : hovered
                  ? new THREE.Color(planet.accentColor)
                  : new THREE.Color('#000000')
              }
              emissiveIntensity={planet.id === 'earth' ? 0.55 : hovered ? 0.1 : 0}
            />
          </mesh>

          {/* Animated Cloud Layer (Earth & Venus) */}
          {(planet.id === 'earth' || planet.id === 'venus') && textures.cloudMap && (
            <mesh ref={cloudsRef} scale={planet.id === 'earth' ? 1.018 : 1.014}>
              <sphereGeometry args={[radius, 48, 48]} />
              <meshStandardMaterial
                map={textures.cloudMap}
                transparent
                opacity={planet.id === 'earth' ? 0.84 : 0.42}
                depthWrite={false}
                roughness={0.92}
              />
            </mesh>
          )}

          {/* Atmospheric Scattering Fresnel Glow */}
          {(planet.hasAtmosphere || hovered) && (
            <mesh scale={1.08}>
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

        {/* Subtle Animated Hover / Selection Highlight Ring */}
        {highlighted && !overridePosition && (
          <mesh ref={highlightRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * 1.38, radius * 1.44, 64]} />
            <meshBasicMaterial
              color={planet.accentColor}
              transparent
              opacity={isSelected ? 0.72 : 0.5}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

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
            position={[0, radius + 0.95, 0]}
            center
            distanceFactor={38}
            style={{ pointerEvents: 'none' }}
          >
            <div
              className={`px-2.5 py-1 rounded-full glass-pill text-[11px] font-display tracking-[0.18em] uppercase text-white/95 whitespace-nowrap flex items-center gap-1.5 shadow-lg transition-transform duration-200 ${
                hovered ? 'scale-110 border-white/30' : ''
              }`}
            >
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
