import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Loader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 1100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="fixed inset-0 z-50 bg-[#02040a] flex flex-col items-center justify-center"
        >
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-sky-400/25 animate-ping" />
            <div className="absolute inset-2 rounded-full border border-t-sky-400 border-r-transparent border-b-amber-400/60 border-l-transparent animate-spin" />
            <div className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_20px_rgba(251,146,60,0.9)]" />
          </div>
          <div className="mt-6 font-display text-sm tracking-[0.35em] uppercase text-white">
            SOLARIS
          </div>
          <div className="mt-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-slate-400">
            Initializing Planetary Telemetry
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
