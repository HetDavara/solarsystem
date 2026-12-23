import { Compass, Eye, Film, Orbit, Pause, Play, RotateCcw, Tag } from 'lucide-react';

export default function NavigationControls({
  mode,
  onToggleMode,
  showOrbits,
  onToggleOrbits,
  showLabels,
  onToggleLabels,
  paused,
  onTogglePause,
  onResetCamera,
  allowModeSwitch = true,
}) {
  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-wrap items-center justify-end gap-2">
      {allowModeSwitch && (
        <button
          onClick={onToggleMode}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-display tracking-[0.14em] uppercase transition-all ${
            mode === 'explore'
              ? 'bg-sky-500 text-slate-950 font-semibold shadow-[0_0_24px_rgba(56,189,248,0.45)]'
              : 'glass-pill text-white hover:bg-white/15'
          }`}
          title="Switch between Cinematic Scroll and Free Exploration"
        >
          {mode === 'cinematic' ? (
            <>
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              <span>Free Explore</span>
            </>
          ) : (
            <>
              <Film className="w-3.5 h-3.5" />
              <span>Cinematic Mode</span>
            </>
          )}
        </button>
      )}

      <div className="flex items-center gap-1 p-1 rounded-full glass-pill">
        <button
          onClick={onTogglePause}
          className="p-2 rounded-full hover:bg-white/10 text-slate-200 transition-colors"
          title={paused ? 'Resume planetary motion' : 'Pause planetary motion'}
          aria-label={paused ? 'Resume planetary motion' : 'Pause planetary motion'}
        >
          {paused ? <Play className="w-3.5 h-3.5 text-sky-400" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleOrbits}
          className={`p-2 rounded-full transition-colors ${
            showOrbits ? 'bg-white/15 text-sky-300' : 'text-slate-400 hover:bg-white/10'
          }`}
          title="Toggle orbital paths"
          aria-label="Toggle orbital paths"
        >
          <Orbit className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onToggleLabels}
          className={`p-2 rounded-full transition-colors ${
            showLabels ? 'bg-white/15 text-sky-300' : 'text-slate-400 hover:bg-white/10'
          }`}
          title="Toggle planet labels"
          aria-label="Toggle planet labels"
        >
          <Tag className="w-3.5 h-3.5" />
        </button>

        {mode === 'explore' && (
          <button
            onClick={onResetCamera}
            className="p-2 rounded-full hover:bg-white/10 text-slate-200 transition-colors"
            title="Reset camera"
            aria-label="Reset camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {mode === 'explore' && (
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-pill text-[10px] font-mono text-slate-300">
          <Eye className="w-3 h-3 text-sky-400" />
          Drag to orbit · Scroll to zoom · Click planet to focus
        </div>
      )}
    </div>
  );
}
