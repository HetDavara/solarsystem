import { Link } from 'react-router-dom';
import { Compass, Film, Globe, Pause, Play, RotateCcw } from 'lucide-react';
import { PLANETS } from '../data/planets';

export default function SolarNavigator({
  selectedId = null,
  onSelectPlanet,
  onReturnOverview,
  paused = false,
  onTogglePause,
  mode = 'explore',
  onToggleMode,
  allowModeSwitch = false,
  showExploreLink = false,
}) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1.5rem)] pointer-events-auto">
      <div className="glass-panel rounded-2xl sm:rounded-full px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
        {/* Return to Overview */}
        <button
          onClick={onReturnOverview}
          className={`px-2.5 py-1.5 rounded-full text-[11px] font-display tracking-[0.12em] uppercase transition-all flex items-center gap-1.5 ${
            !selectedId || selectedId === 'overview'
              ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
              : 'text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
          title="Return to Solar System Overview"
        >
          <Globe className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden md:inline">Overview</span>
        </button>

        <div className="hidden sm:block w-px h-5 bg-white/10 mx-0.5" />

        {/* 8 Planets Quick Selector */}
        <div className="flex flex-wrap items-center justify-center gap-1">
          {PLANETS.map((p) => {
            const active = selectedId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPlanet(p.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-display tracking-[0.08em] uppercase transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-slate-950 font-semibold shadow-[0_0_16px_rgba(255,255,255,0.35)]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                title={`Focus on ${p.name}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full transition-transform ${
                    active ? 'scale-125' : ''
                  }`}
                  style={{ backgroundColor: p.accentColor }}
                />
                <span className="hidden lg:inline">{p.name}</span>
                <span className="lg:hidden">{p.name.slice(0, 3)}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block w-px h-5 bg-white/10 mx-0.5" />

        {/* Quick Controls */}
        <div className="flex items-center gap-1">
          {onTogglePause && (
            <button
              onClick={onTogglePause}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-200 transition-colors"
              title={paused ? 'Resume simulation' : 'Pause simulation'}
              aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
            >
              {paused ? (
                <Play className="w-3.5 h-3.5 text-sky-400" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {allowModeSwitch && onToggleMode && (
            <button
              onClick={onToggleMode}
              className={`px-2.5 py-1.5 rounded-full text-[10px] font-display tracking-[0.12em] uppercase transition-all flex items-center gap-1 ${
                mode === 'cinematic'
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              title="Toggle Cinematic Scroll Mode"
            >
              <Film className="w-3 h-3" />
              <span className="hidden md:inline">
                {mode === 'cinematic' ? 'Cinematic' : 'Free'}
              </span>
            </button>
          )}

          {showExploreLink && (
            <Link
              to="/explore"
              className="px-2.5 py-1.5 rounded-full bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-[10px] font-display tracking-[0.12em] uppercase text-sky-200 transition-all flex items-center gap-1"
              title="Open Dedicated 3D Explorer"
            >
              <Compass className="w-3 h-3" />
              <span className="hidden md:inline">Explore</span>
            </Link>
          )}

          {onReturnOverview && (
            <button
              onClick={onReturnOverview}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors sm:hidden"
              title="Reset camera"
              aria-label="Reset camera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
