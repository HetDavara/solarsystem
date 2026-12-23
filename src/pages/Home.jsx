import { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import SolarSystem from '../components/SolarSystem';
import CameraController from '../components/CameraController';
import PostProcessing from '../components/PostProcessing';
import PlanetInfo from '../components/PlanetInfo';
import ScrollProgress from '../components/ScrollProgress';
import NavigationControls from '../components/NavigationControls';
import SolarNavigator from '../components/SolarNavigator';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { PLANET_MAP } from '../data/planets';
import { SCENES } from '../animations/scrollAnimations';
import { useSpaceAudio } from '../audio/AudioContext';

export default function Home() {
  const scrollContainerRef = useRef(null);
  const planetPositionsRef = useRef({});

  const [mode, setMode] = useState('cinematic'); // 'cinematic' | 'explore'
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focusTargetId, setFocusTargetId] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('resize', check);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  const { progressRef, progress, activeSceneIndex, scrollToScene } = useScrollProgress(
    scrollContainerRef,
    mode === 'cinematic'
  );

  const { setActiveBodyId } = useSpaceAudio();

  useEffect(() => {
    if (mode === 'cinematic') {
      const scene = SCENES[activeSceneIndex];
      setActiveBodyId(scene?.id || 'intro');
    } else {
      setActiveBodyId(focusTargetId || 'overview');
    }
  }, [mode, activeSceneIndex, focusTargetId, setActiveBodyId]);

  const handleSelectPlanet = (id) => {
    if (mode === 'cinematic') {
      setMode('explore');
    }
    setFocusTargetId(id);
  };

  const handleResetCamera = () => {
    setFocusTargetId('overview');
    setResetSignal((s) => s + 1);
  };

  const handleToggleMode = () => {
    setMode((prev) => {
      const next = prev === 'cinematic' ? 'explore' : 'cinematic';
      if (next === 'explore') {
        setFocusTargetId(null);
      }
      return next;
    });
  };

  const selectedPlanet =
    mode === 'explore' && focusTargetId && focusTargetId !== 'sun' && focusTargetId !== 'overview'
      ? PLANET_MAP[focusTargetId]
      : null;

  return (
    <div className="relative bg-[#02040a] text-white">
      {/* Fixed Fullscreen 3D Canvas */}
      <div className="fixed inset-0 w-full h-[100dvh] z-0">
        <Canvas
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          shadows={!isMobile}
          camera={{
            position: isMobile ? [0, 52, 165] : [0, 36, 112],
            fov: isMobile ? 62 : 48,
            near: 0.1,
            far: 2500,
          }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <SolarSystem
              showOrbits={showOrbits}
              showLabels={showLabels || mode === 'explore'}
              paused={paused}
              onSelectPlanet={handleSelectPlanet}
              planetPositionsRef={planetPositionsRef}
              isMobile={isMobile}
              selectedId={focusTargetId}
            />
            <CameraController
              mode={mode}
              scrollProgressRef={progressRef}
              planetPositionsRef={planetPositionsRef}
              focusTargetId={focusTargetId}
              resetSignal={resetSignal}
              reducedMotion={reducedMotion}
            />
            <PostProcessing enabled={!isMobile && !reducedMotion} />
          </Suspense>
        </Canvas>
      </div>

      {/* Scrollable Trigger Track for Cinematic Mode (12 Scenes) */}
      {mode === 'cinematic' ? (
        <div
          ref={scrollContainerRef}
          className="relative z-10 h-[1200vh] pointer-events-none"
        />
      ) : (
        <div className="relative z-10 h-screen pointer-events-none" />
      )}

      {/* Cinematic Story & Scientific HUD */}
      {mode === 'cinematic' && (
        <>
          <PlanetInfo
            activeSceneIndex={activeSceneIndex}
            onStartExploration={() => scrollToScene(1)}
            onExploreAgain={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />
          <ScrollProgress
            progress={progress}
            activeSceneIndex={activeSceneIndex}
            onSelectScene={scrollToScene}
          />
        </>
      )}

      {/* Interactive Planet Info Card in Explore Mode */}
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
                onClick={handleResetCamera}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                aria-label="Return to Solar System overview"
                title="Return to Solar System overview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {selectedPlanet.tagline}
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
            </div>

            {selectedPlanet.facts?.[0] && (
              <div className="mt-3.5 pt-3 border-t border-white/10 flex gap-2 text-[11px] text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>{selectedPlanet.facts[0]}</span>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2">
              <Link
                to={`/planet/${selectedPlanet.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-white text-slate-950 font-display text-xs font-semibold tracking-[0.14em] uppercase hover:bg-sky-300 transition-all"
              >
                Full Dossier
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={handleResetCamera}
                className="px-3.5 py-2 rounded-full glass-pill text-xs font-display tracking-[0.12em] uppercase text-slate-200 hover:bg-white/15 transition-all"
              >
                Back
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Mode Controls */}
      <NavigationControls
        mode={mode}
        onToggleMode={handleToggleMode}
        showOrbits={showOrbits}
        onToggleOrbits={() => setShowOrbits((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        paused={paused}
        onTogglePause={() => setPaused((v) => !v)}
        onResetCamera={handleResetCamera}
      />

      {/* Floating Solar System Navigator in Explore Mode */}
      {mode === 'explore' && (
        <SolarNavigator
          selectedId={focusTargetId}
          onSelectPlanet={handleSelectPlanet}
          onReturnOverview={handleResetCamera}
          paused={paused}
          onTogglePause={() => setPaused((v) => !v)}
          mode={mode}
          onToggleMode={handleToggleMode}
          allowModeSwitch
          showExploreLink
        />
      )}
    </div>
  );
}
