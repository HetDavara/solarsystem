import { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import SolarSystem from '../components/SolarSystem';
import CameraController from '../components/CameraController';
import PostProcessing from '../components/PostProcessing';
import NavigationControls from '../components/NavigationControls';
import SolarNavigator from '../components/SolarNavigator';
import { PLANET_MAP } from '../data/planets';
import { useSpaceAudio } from '../audio/AudioContext';

export default function Explore() {
  const planetPositionsRef = useRef({});
  const [selectedId, setSelectedId] = useState(null);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [paused, setPaused] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const { setActiveBodyId } = useSpaceAudio();

  useEffect(() => {
    setActiveBodyId(selectedId || 'overview');
  }, [selectedId, setActiveBodyId]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const selectedPlanet =
    selectedId && selectedId !== 'sun' && selectedId !== 'overview'
      ? PLANET_MAP[selectedId]
      : null;

  const handleReset = () => {
    setSelectedId(null);
    setResetSignal((s) => s + 1);
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#02040a] text-white">
      {/* Fullscreen Interactive 3D Solar System */}
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        shadows={!isMobile}
        camera={{
          position: isMobile ? [0, 120, 225] : [0, 88, 170],
          fov: isMobile ? 58 : 45,
          near: 0.1,
          far: 2500,
        }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <SolarSystem
            showOrbits={showOrbits}
            showLabels={showLabels}
            paused={paused}
            onSelectPlanet={(id) => setSelectedId(id === 'sun' ? 'sun' : id)}
            planetPositionsRef={planetPositionsRef}
            isMobile={isMobile}
            selectedId={selectedId}
          />
          <CameraController
            mode="explore"
            planetPositionsRef={planetPositionsRef}
            focusTargetId={selectedId || 'overview'}
            resetSignal={resetSignal}
          />
          <PostProcessing enabled={!isMobile} />
        </Suspense>
      </Canvas>

      {/* Top-left Mode Status */}
      <div className="fixed top-20 left-4 sm:left-6 z-20 pointer-events-none">
        <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-sky-300/90 px-1">
          Interactive Orrery // Click Any World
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
            className="fixed bottom-24 sm:bottom-20 left-4 sm:left-6 z-20 w-[calc(100vw-2rem)] sm:w-96 glass-panel rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className="text-[10px] font-mono uppercase tracking-[0.2em]"
                  style={{ color: selectedPlanet.accentColor }}
                >
                  0{selectedPlanet.order} // {selectedPlanet.category}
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

            {selectedPlanet.facts?.[0] && (
              <div className="mt-3.5 pt-3 border-t border-white/10 flex gap-2 text-[11px] text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>{selectedPlanet.facts[0]}</span>
              </div>
            )}

            <div className="mt-5 flex items-center gap-2">
              <Link
                to={`/planet/${selectedPlanet.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-slate-950 font-display text-xs font-semibold tracking-[0.15em] uppercase hover:bg-sky-300 transition-all"
              >
                View Details
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <button
                onClick={handleReset}
                className="px-4 py-2.5 rounded-full glass-pill text-xs font-display tracking-[0.12em] uppercase text-slate-200 hover:bg-white/15 transition-all"
              >
                Overview
              </button>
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

      <SolarNavigator
        selectedId={selectedId}
        onSelectPlanet={(id) => setSelectedId(id)}
        onReturnOverview={handleReset}
        paused={paused}
        onTogglePause={() => setPaused((v) => !v)}
      />
    </div>
  );
}
