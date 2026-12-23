import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import SolarSystem from '../components/SolarSystem';
import CameraController from '../components/CameraController';
import PlanetInfo from '../components/PlanetInfo';
import ScrollProgress from '../components/ScrollProgress';
import NavigationControls from '../components/NavigationControls';
import { useScrollProgress } from '../hooks/useScrollProgress';

export default function Home() {
  const scrollContainerRef = useRef(null);
  const planetPositionsRef = useRef({});

  const [mode, setMode] = useState('cinematic'); // 'cinematic' | 'explore'
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focusTargetId, setFocusTargetId] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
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

  return (
    <div className="relative bg-[#02040a] text-white">
      {/* Fixed Fullscreen 3D Canvas */}
      <div className="fixed inset-0 z-0">
        <Canvas
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          shadows
          camera={{ position: [0, 34, 108], fov: 45, near: 0.1, far: 2500 }}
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
            />
            <CameraController
              mode={mode}
              scrollProgressRef={progressRef}
              planetPositionsRef={planetPositionsRef}
              focusTargetId={focusTargetId}
              resetSignal={resetSignal}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* Scrollable Trigger Track for Cinematic Mode */}
      {mode === 'cinematic' ? (
        <div
          ref={scrollContainerRef}
          className="relative z-10 h-[1100vh] pointer-events-none"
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
    </div>
  );
}
