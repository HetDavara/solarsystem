import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Loader() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1150;
    let rafId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setVisible(false), 180);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          className="fixed inset-0 z-50 bg-[#02040a] flex flex-col items-center justify-center px-6"
        >
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-sky-400/20 animate-ping" />
            <div className="absolute inset-1 rounded-full border border-t-sky-400 border-r-transparent border-b-amber-400/70 border-l-transparent animate-spin" />
            <div
              className="absolute inset-3.5 rounded-full border border-b-sky-300/60 border-l-transparent border-t-transparent border-r-indigo-400/50 animate-spin"
              style={{ animationDirection: 'reverse', animationDuration: '2.2s' }}
            />
            <div className="w-3.5 h-3.5 rounded-full bg-amber-400 shadow-[0_0_24px_rgba(251,146,60,0.95)]" />
          </div>

          <div className="mt-7 font-display text-base sm:text-lg font-bold tracking-[0.42em] uppercase text-white">
            SOLARIS <span className="text-sky-400">2.0</span>
          </div>
          <div className="mt-1.5 font-mono text-[10px] tracking-[0.24em] uppercase text-slate-400">
            Initializing Planetary Telemetry
          </div>

          <div className="mt-6 w-52 h-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-sky-400 to-indigo-400 transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 font-mono text-[10px] tracking-[0.2em] text-sky-300/90">
            {progress}%
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
