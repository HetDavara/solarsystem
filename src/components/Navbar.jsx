import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Maximize2, Menu, Minimize2, Volume2, VolumeX, X } from 'lucide-react';
import { PLANETS } from '../data/planets';

export default function Navbar() {
  const location = useLocation();
  const [planetsOpen, setPlanetsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const audioCtxRef = useRef(null);
  const gainRef = useRef(null);

  useEffect(() => {
    setPlanetsOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Gentle procedural Web Audio deep-space ambient pad (off by default)
  const toggleSound = () => {
    if (!soundOn) {
      try {
        if (!audioCtxRef.current) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          const ctx = new AudioCtx();
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const osc3 = ctx.createOscillator();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.value = 55; // A1 deep space hum
          osc2.type = 'triangle';
          osc2.frequency.value = 82.41; // E2 harmonic fifth
          osc3.type = 'sine';
          osc3.frequency.value = 110; // A2 subtle octave shimmer

          filter.type = 'lowpass';
          filter.frequency.value = 190;

          lfo.type = 'sine';
          lfo.frequency.value = 0.08;
          lfoGain.gain.value = 55;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);

          gain.gain.value = 0.035;

          osc1.connect(filter);
          osc2.connect(filter);
          osc3.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc1.start();
          osc2.start();
          osc3.start();
          lfo.start();

          audioCtxRef.current = ctx;
          gainRef.current = gain;
        } else if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }
        if (gainRef.current) gainRef.current.gain.value = 0.035;
        setSoundOn(true);
      } catch {
        setSoundOn(false);
      }
    } else {
      if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
        audioCtxRef.current.suspend();
      }
      setSoundOn(false);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is disallowed
    }
  };

  const navLinkClass = ({ isActive }) =>
    `text-xs font-display tracking-[0.18em] uppercase transition-colors ${
      isActive ? 'text-sky-300' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-8 py-4 pointer-events-none">
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 py-2.5 rounded-full glass-pill pointer-events-auto">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="relative flex items-center justify-center w-7 h-7 rounded-full border border-sky-400/50 group-hover:border-sky-300 transition-colors">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-amber-400 to-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.8)]" />
          </span>
          <span className="font-display text-sm sm:text-base font-bold tracking-[0.22em] text-white">
            SOLARIS
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>

          {/* Planets Dropdown */}
          <div className="relative">
            <button
              onClick={() => setPlanetsOpen((v) => !v)}
              className={`flex items-center gap-1 text-xs font-display tracking-[0.18em] uppercase transition-colors ${
                location.pathname.startsWith('/planet')
                  ? 'text-sky-300'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Planets
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${planetsOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {planetsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-1/2 -translate-x-1/2 mt-4 w-56 glass-panel rounded-2xl p-2 grid grid-cols-1 gap-0.5"
                >
                  {PLANETS.map((p) => (
                    <Link
                      key={p.id}
                      to={`/planet/${p.id}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-display tracking-[0.12em] uppercase text-slate-200 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: p.accentColor }}
                        />
                        {p.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">0{p.order}</span>
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </div>

        {/* Utility Toggles */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleSound}
            className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            title={soundOn ? 'Mute ambient space audio' : 'Enable ambient space audio'}
            aria-label={soundOn ? 'Mute ambient space audio' : 'Enable ambient space audio'}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-sky-400" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={toggleFullscreen}
            className="hidden sm:inline-flex p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-full hover:bg-white/10 text-slate-200"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="md:hidden mt-2 glass-panel rounded-2xl p-4 pointer-events-auto space-y-3"
          >
            <div className="flex flex-col gap-2">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/explore" className={navLinkClass}>
                Explore
              </NavLink>
              <NavLink to="/about" className={navLinkClass}>
                About
              </NavLink>
            </div>
            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 mb-2">
                Planets
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PLANETS.map((p) => (
                  <Link
                    key={p.id}
                    to={`/planet/${p.id}`}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 text-xs font-display uppercase tracking-wider text-slate-200"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: p.accentColor }}
                    />
                    {p.name}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
