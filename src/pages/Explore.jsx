import { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import SolarSystem from '../components/SolarSystem';
import CameraController from '../components/CameraController';
import NavigationControls from '../components/NavigationControls';
import { PLANETS, PLANET_MAP } from '../data/planets';

export default function Explore() {
  const planetPositionsRef = useRef({});
  const [selectedId, setSelectedId] = useState(null);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [paused, setPaused] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const selectedPlanet = selectedId && selectedId !== 'sun' ? PLANET_MAP[selectedId] : null;

  const handleReset = () => {
    setSelectedId(null);
    setResetSignal((s) => s + 1);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#02040a] text-white">
      {/* Fullscreen Interactive 3D Solar System */}
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        shadows
        camera={{ position: [0, 88, 170], fov: 45, near: 0.1, far: 2500 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <SolarSystem
            showOrbits={showOrbits}
            showLabels={showLabels}
            paused={paused}
            onSelectPlanet={(id) => setSelectedId(id === 'sun' ? null : id)}
            planetPositionsRef={planetPositionsRef}
            isMobile={isMobile}
          />
          <CameraController
            mode="explore"
            planetPositionsRef={planetPositionsRef}
            focusTargetId={selectedId || 'overview'}
            resetSignal={resetSignal}
          />
        </Suspense>
      </Canvas>

      {/* Top-left Planet Selector Dock */}
      <div className="fixed top-20 left-4 sm:left-6 z-20 flex flex-col gap-2 max-w-[calc(100vw-2rem)]">
        <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-sky-300/90 px-1">
          Interactive Orrery // Select Target
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PLANETS.map((p) => {
            const active = selectedId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-display tracking-[0.1em] uppercase transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-slate-950 font-semibold shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                    : 'glass-pill text-slate-200 hover:bg-white/15'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: p.accentColor }}
                />
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Planet Details Panel */}
      <AnimatePresence>
        {selectedPlanet && (
          <motion.div
            key={selectedPlanet.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35 }}
            className="fixed bottom-20 sm:bottom-6 left-4 sm:left-6 z-20 w-[calc(100vw-2rem)] sm:w-96 glass-panel rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className="text-[10px] font-mono uppercase tracking-[0.2em]"
                  style={{ color: selectedPlanet.accentColor }}
                >
                  {selectedPlanet.category}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                  {selectedPlanet.name}
                </h2>
              </div>
              <button
                onClick={handleReset}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                aria-label="Close planet panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {selectedPlanet.description}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 pt-3.5 border-t border-white/10 text-xs">
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Distance</div>
                <div className="text-white font-medium">{selectedPlanet.distanceFromSun}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Diameter</div>
                <div className="text-white font-medium">{selectedPlanet.diameter}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Orbital Period</div>
                <div className="text-white font-medium">{selectedPlanet.orbitalPeriod}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Rotation Period</div>
                <div className="text-white font-medium">{selectedPlanet.rotationPeriod}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Moons</div>
                <div className="text-white font-medium">{selectedPlanet.moonsCount}</div>
              </div>
            </div>

            <div className="mt-5">
              <Link
                to={`/planet/${selectedPlanet.id}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-slate-950 font-display text-xs font-semibold tracking-[0.15em] uppercase hover:bg-sky-300 transition-all"
              >
                View Details
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NavigationControls
        mode="explore"
        allowModeSwitch={false}
        showOrbits={showOrbits}
        onToggleOrbits={() => setShowOrbits((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        paused={paused}
        onTogglePause={() => setPaused((v) => !v)}
        onResetCamera={handleReset}
      />
    </div>
  );
}
