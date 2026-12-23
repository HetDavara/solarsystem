import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Compass, RotateCcw } from 'lucide-react';
import { PLANET_MAP, SUN_DATA } from '../data/planets';
import { SCENES } from '../animations/scrollAnimations';

export default function PlanetInfo({
  activeSceneIndex,
  onStartExploration,
  onExploreAgain,
}) {
  const scene = SCENES[activeSceneIndex] || SCENES[0];
  const isIntro = scene.id === 'intro';
  const isOverview = scene.id === 'overview';
  const isSun = scene.id === 'sun';
  const isAsteroidBelt = scene.id === 'asteroid-belt';
  const planet =
    !isIntro && !isOverview && !isSun && !isAsteroidBelt ? PLANET_MAP[scene.id] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 md:p-12 pt-24 sm:pt-28">
      <AnimatePresence mode="wait">
        {isIntro && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="my-auto max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-pill text-[11px] font-mono uppercase tracking-[0.22em] text-sky-300 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              Interactive 3D Cosmic Voyage
            </div>
            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white text-glow leading-[1.02]">
              THE SOLAR SYSTEM
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              An extraordinary journey through our cosmic neighborhood.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4 pointer-events-auto">
              <button
                onClick={onStartExploration}
                className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-white text-slate-950 font-display text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase hover:bg-sky-300 transition-all duration-300 shadow-[0_0_30px_rgba(255,255,255,0.25)]"
              >
                Start Exploration
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full glass-pill text-xs sm:text-sm font-display tracking-[0.14em] uppercase text-white/90 hover:bg-white/15 transition-all"
              >
                <Compass className="w-4 h-4 text-sky-400" />
                Free Explore
              </Link>
            </div>
          </motion.div>
        )}

        {isSun && (
          <motion.div
            key="sun"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.55 }}
            className="mt-auto mb-6 max-w-md glass-panel rounded-2xl p-6 pointer-events-auto"
          >
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400 mb-1">
              00 // Central Star
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white solar-glow">
              {SUN_DATA.name}
            </h2>
            <p className="text-xs font-mono text-amber-200/80 mt-1">{SUN_DATA.subtitle}</p>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              {SUN_DATA.description}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Type</div>
                <div className="text-white font-medium mt-0.5">G-type main-sequence</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Age</div>
                <div className="text-white font-medium mt-0.5">{SUN_DATA.age}</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Surface Temp</div>
                <div className="text-white font-medium mt-0.5">~5,500 °C</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Diameter</div>
                <div className="text-white font-medium mt-0.5">~1.39 million km</div>
              </div>
            </div>
          </motion.div>
        )}

        {isAsteroidBelt && (
          <motion.div
            key="asteroid-belt"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.55 }}
            className="mt-auto mb-6 max-w-md glass-panel rounded-2xl p-6 pointer-events-auto"
          >
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 mb-1">
              04.5 // Main Belt Region
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Asteroid Belt
            </h2>
            <p className="text-xs font-mono text-slate-300/80 mt-0.5">
              Primordial Remnants Between Mars &amp; Jupiter
            </p>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              A vast torus of rocky and metallic planetesimals orbiting between 2.2 and 3.2 AU, sculpted by Jupiter’s gravitational resonances.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Location</div>
                <div className="text-white font-medium mt-0.5">2.2 – 3.2 AU</div>
              </div>
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Largest Body</div>
                <div className="text-white font-medium mt-0.5">Ceres (940 km)</div>
              </div>
            </div>
          </motion.div>
        )}

        {planet && (
          <motion.div
            key={planet.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.5 }}
            className="mt-auto mb-6 max-w-md glass-panel rounded-2xl p-6 pointer-events-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-mono uppercase tracking-[0.2em]"
                style={{ color: planet.accentColor }}
              >
                0{planet.order} // {planet.category}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {planet.moonsCount} {planet.moonsCount === 1 ? 'Moon' : 'Moons'}
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
              {planet.name}
            </h2>
            <p className="text-xs font-mono text-slate-300/80 mt-0.5">{planet.subtitle}</p>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">{planet.tagline}</p>

            <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
              <div>
                <div className="text-slate-400 font-mono text-[10px] uppercase">Distance</div>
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
                <div className="text-slate-400 font-mono text-[10px] uppercase">Temperature</div>
                <div className="text-white font-medium mt-0.5">{planet.surfaceTemp}</div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <Link
                to={`/planet/${planet.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-display tracking-[0.14em] uppercase text-white transition-all"
              >
                Planet Dossier
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <span className="text-[10px] font-mono text-slate-400">
                Scroll to continue
              </span>
            </div>
          </motion.div>
        )}

        {isOverview && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.6 }}
            className="mt-auto mb-8 mx-auto text-center max-w-2xl glass-panel rounded-3xl p-7 sm:p-9 pointer-events-auto"
          >
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-sky-300 mb-2">
              Heliocentric Overview
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-glow">
              ONE STAR. EIGHT PLANETS. INFINITE WONDERS.
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-300">
              Visual scale optimized for exploration. Switch to Free Explore to inspect any orbit or restart the voyage.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={onExploreAgain}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-slate-950 font-display text-xs font-semibold tracking-[0.15em] uppercase hover:bg-sky-300 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Explore Again
              </button>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-pill text-xs font-display tracking-[0.15em] uppercase text-white hover:bg-white/15 transition-all"
              >
                <Compass className="w-3.5 h-3.5 text-sky-400" />
                Open Interactive Map
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
