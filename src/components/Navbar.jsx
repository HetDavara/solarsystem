import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Maximize2,
  Menu,
  Minimize2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PLANETS } from '../data/planets';
import { useSpaceAudio } from '../audio/AudioContext';

export default function Navbar() {
  const location = useLocation();
  const [planetsOpen, setPlanetsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [audioPanelOpen, setAudioPanelOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const {
    soundOn,
    toggleSound,
    masterVolume,
    setMasterVolume,
    ambientVolume,
    setAmbientVolume,
    planetVolume,
    setPlanetVolume,
    activeLabel,
  } = useSpaceAudio();

  useEffect(() => {
    setPlanetsOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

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
        <div className="relative flex items-center gap-1">
          <button
            onClick={toggleSound}
            className={`p-2 rounded-full transition-colors ${
              soundOn
                ? 'bg-sky-400/15 text-sky-300 hover:bg-sky-400/25'
                : 'hover:bg-white/10 text-slate-300 hover:text-white'
            }`}
            title={soundOn ? 'Mute cosmic audio' : 'Enable cosmic & planetary audio'}
            aria-label={soundOn ? 'Mute cosmic audio' : 'Enable cosmic & planetary audio'}
            aria-pressed={soundOn}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setAudioPanelOpen((v) => !v)}
            className={`p-2 rounded-full transition-colors ${
              audioPanelOpen
                ? 'bg-white/15 text-sky-300'
                : 'hover:bg-white/10 text-slate-400 hover:text-white'
            }`}
            title="Audio settings"
            aria-label="Audio settings"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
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

          {/* Minimal Audio Settings Popover */}
          <AnimatePresence>
            {audioPanelOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 top-12 w-72 glass-panel rounded-2xl p-4 space-y-3.5 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-300">
                    Space Audio
                  </span>
                  <button
                    onClick={toggleSound}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-display uppercase tracking-wider transition-all ${
                      soundOn
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {soundOn ? 'Active' : 'Muted'}
                  </button>
                </div>

                <div className="text-[11px] text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/10">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
                    Current Soundscape
                  </div>
                  <div className="text-white/95 font-medium truncate mt-0.5">{activeLabel}</div>
                </div>

                <div className="space-y-2.5 text-[11px]">
                  <label className="block">
                    <div className="flex justify-between font-mono text-slate-300 mb-1">
                      <span>Master</span>
                      <span>{Math.round(masterVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={masterVolume}
                      onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1 bg-white/15 rounded-lg cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between font-mono text-slate-300 mb-1">
                      <span>Deep-Space Ambience</span>
                      <span>{Math.round(ambientVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={ambientVolume}
                      onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1 bg-white/15 rounded-lg cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between font-mono text-slate-300 mb-1">
                      <span>Planetary Soundscape</span>
                      <span>{Math.round(planetVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={planetVolume}
                      onChange={(e) => setPlanetVolume(parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1 bg-white/15 rounded-lg cursor-pointer"
                    />
                  </label>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed pt-1 border-t border-white/10">
                  Artistic &amp; NASA-inspired sonification synthesis. Space itself is a vacuum; these soundscapes interpret plasma, radio, and atmospheric data.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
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
