import { SCENES } from '../animations/scrollAnimations';

export default function ScrollProgress({ progress, activeSceneIndex, onSelectScene }) {
  return (
    <div className="fixed right-4 md:right-6 top-1/2 -translate-y-1/2 z-30 hidden sm:flex flex-col items-end gap-2.5">
      {SCENES.map((scene, idx) => {
        const isActive = idx === activeSceneIndex;
        return (
          <button
            key={scene.id}
            onClick={() => onSelectScene(idx)}
            className="group flex items-center gap-2.5 py-0.5 focus:outline-none"
            aria-label={`Jump to ${scene.label}`}
          >
            <span
              className={`text-[10px] font-mono uppercase tracking-[0.18em] transition-all duration-300 ${
                isActive
                  ? 'opacity-100 text-sky-300 translate-x-0'
                  : 'opacity-0 group-hover:opacity-80 text-slate-300 translate-x-2 group-hover:translate-x-0'
              }`}
            >
              {scene.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'w-2.5 h-2.5 bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.9)]'
                  : 'w-1.5 h-1.5 bg-white/30 group-hover:bg-white/75'
              }`}
            />
          </button>
        );
      })}

      <div className="mt-2 text-[10px] font-mono text-slate-400 tracking-widest">
        {Math.round(progress * 100)}%
      </div>
    </div>
  );
}
