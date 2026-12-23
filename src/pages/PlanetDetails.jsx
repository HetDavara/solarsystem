import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import Planet from '../components/Planet';
import SpaceBackground from '../components/SpaceBackground';
import PostProcessing from '../components/PostProcessing';
import { PLANETS, PLANET_MAP } from '../data/planets';
import { useSpaceAudio } from '../audio/AudioContext';

function CinematicEntrance({ targetDist }) {
  const { camera } = useThree();
  const initialized = useRef(false);

  useEffect(() => {
    camera.position.set(targetDist * 1.9, targetDist * 0.9, targetDist * 2.2);
    initialized.current = true;
  }, [camera, targetDist]);

  useFrame((_, delta) => {
    if (!initialized.current) return;
    const goal = new THREE.Vector3(targetDist * 0.78, targetDist * 0.25, targetDist * 1.15);
    if (camera.position.distanceTo(goal) > 0.3) {
      camera.position.lerp(goal, 1 - Math.exp(-delta * 2.6));
    } else {
      initialized.current = false;
    }
  });

  return null;
}

export default function PlanetDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const planet = PLANET_MAP[id];
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const { setActiveBodyId } = useSpaceAudio();

  useEffect(() => {
    if (planet?.id) setActiveBodyId(planet.id);
  }, [planet?.id, setActiveBodyId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);

  if (!planet) {
    return (
      <div className="min-h-screen bg-[#02040a] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display text-3xl font-bold">Planet Not Found</h1>
        <p className="mt-2 text-slate-400 text-sm">
          The requested celestial body is outside our charted Solar System.
        </p>
        <button
          onClick={() => navigate('/explore')}
          className="mt-6 px-5 py-2.5 rounded-full bg-white text-slate-950 font-display text-xs font-semibold uppercase tracking-[0.15em]"
        >
          Return to Explore
        </button>
      </div>
    );
  }

  const idx = PLANETS.findIndex((p) => p.id === planet.id);
  const prevPlanet = PLANETS[(idx - 1 + PLANETS.length) % PLANETS.length];
  const nextPlanet = PLANETS[(idx + 1) % PLANETS.length];

  const scaleMultiplier = planet.id === 'jupiter' || planet.id === 'saturn' ? 1.15 : 2.1;
  const baseCamDist = planet.hasRings ? 15 : 9.5;
  const camDist = isMobile ? baseCamDist * 1.28 : baseCamDist;

  return (
    <div className="relative min-h-screen bg-[#02040a] text-white">
      {/* Fullscreen 3D Planet Showcase */}
      <div className="fixed inset-0 w-full h-[100dvh] z-0">
        <Canvas
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          shadows={!isMobile}
          camera={{
            position: [camDist, camDist * 0.35, camDist],
            fov: isMobile ? 54 : 42,
            near: 0.1,
            far: 1500,
          }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <SpaceBackground isMobile={isMobile} showAsteroidBelt={false} />
            <directionalLight position={[18, 8, 12]} intensity={2.7} color="#fff7ed" />
            <pointLight position={[-14, -6, -12]} intensity={0.9} color={planet.accentColor} />
            <ambientLight intensity={0.28} color="#334155" />
            <Planet
              planet={planet}
              overridePosition={[0, 0, 0]}
              scaleMultiplier={scaleMultiplier}
              showOrbit={false}
              isMobile={isMobile}
            />
            <CinematicEntrance targetDist={camDist} />
            <OrbitControls
              enablePan={false}
              enableDamping
              dampingFactor={0.05}
              minDistance={camDist * 0.55}
              maxDistance={camDist * 2.4}
            />
            <PostProcessing enabled={!isMobile} />
          </Suspense>
        </Canvas>
      </div>

      {/* Foreground Dossier Content */}
      <div className="relative z-10 pointer-events-none min-h-screen flex flex-col justify-between px-4 sm:px-8 md:px-12 pt-24 pb-12">
        <div className="max-w-xl pointer-events-auto">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-slate-300 hover:text-white transition-colors mb-5"
          >
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            Back to Solar System
          </Link>

          <motion.div
            key={planet.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div
              className="text-xs font-mono uppercase tracking-[0.22em]"
              style={{ color: planet.accentColor }}
            >
              0{planet.order} // {planet.category}
            </div>
            <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white mt-1">
              {planet.name}
            </h1>
            <p className="text-sm font-mono text-slate-300 mt-1">{planet.subtitle}</p>
            <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed glass-panel rounded-2xl p-5">
              {planet.description}
            </p>
          </motion.div>
        </div>

        {/* Scientific Telemetry & Deep Info Grid */}
        <motion.div
          key={`${planet.id}-info`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-4 pointer-events-auto"
        >
          {/* Telemetry Card */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-display text-sm uppercase tracking-[0.18em] text-sky-300 mb-4">
              Scientific Telemetry
            </h2>
            <div className="grid grid-cols-2 gap-3.5 text-xs">
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Distance from Sun</div>
                <div className="text-white font-medium mt-0.5">{planet.distanceFromSun}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Diameter</div>
                <div className="text-white font-medium mt-0.5">{planet.diameter}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Orbital Period</div>
                <div className="text-white font-medium mt-0.5">{planet.orbitalPeriod}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Rotation Period</div>
                <div className="text-white font-medium mt-0.5">{planet.rotationPeriod}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Surface Temp</div>
                <div className="text-white font-medium mt-0.5">{planet.surfaceTemp}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Gravity</div>
                <div className="text-white font-medium mt-0.5">{planet.gravity}</div>
              </div>
            </div>
          </div>

          {/* Structure & Atmosphere */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-sky-300 mb-1.5">
                Atmosphere
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {planet.atmosphereInfo}
              </p>
            </div>
            <div className="pt-3 border-t border-white/10">
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-sky-300 mb-1.5">
                Internal Structure
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {planet.internalStructure}
              </p>
            </div>
          </div>

          {/* Facts & Moons */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-sky-300 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Notable Facts
              </h2>
              <ul className="space-y-2 text-xs text-slate-300">
                {planet.facts.map((fact, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-sky-400 font-mono">0{i + 1}</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-white/10">
              <div className="text-[11px] font-mono uppercase tracking-[0.15em] text-slate-400 mb-1.5">
                Known Moons ({planet.moonsCount})
              </div>
              {planet.moons.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {planet.moons.map((m) => (
                    <span
                      key={m.name}
                      className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-200"
                      title={m.description}
                    >
                      {m.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No natural satellites.</p>
              )}
            </div>
          </div>
        </motion.div>

        {/* Previous / Next Planet Navigation */}
        <div className="mt-8 flex items-center justify-between gap-4 pointer-events-auto">
          <Link
            to={`/planet/${prevPlanet.id}`}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full glass-pill text-xs font-display tracking-[0.14em] uppercase text-white hover:bg-white/15 transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-sky-400" />
            <span>{prevPlanet.name}</span>
          </Link>

          <Link
            to={`/planet/${nextPlanet.id}`}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full glass-pill text-xs font-display tracking-[0.14em] uppercase text-white hover:bg-white/15 transition-all"
          >
            <span>{nextPlanet.name}</span>
            <ArrowRight className="w-4 h-4 text-sky-400" />
          </Link>
        </div>
      </div>
    </div>
  );
}
