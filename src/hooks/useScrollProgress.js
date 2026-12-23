import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCENES } from '../animations/scrollAnimations';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export function useScrollProgress(containerRef, enabled = true) {
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    const trigger = ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        progressRef.current = p;
        setProgress(p);

        const maxIdx = SCENES.length - 1;
        const idx = Math.min(maxIdx, Math.max(0, Math.round(p * maxIdx)));
        setActiveSceneIndex((prev) => (prev !== idx ? idx : prev));
      },
    });

    const onOrientationOrResize = () => ScrollTrigger.refresh();
    window.addEventListener('orientationchange', onOrientationOrResize);

    return () => {
      window.removeEventListener('orientationchange', onOrientationOrResize);
      trigger.kill();
    };
  }, [containerRef, enabled]);

  const scrollToScene = (index) => {
    if (!containerRef.current) return;
    const maxIdx = SCENES.length - 1;
    const targetProgress = index / maxIdx;
    const totalScrollable =
      containerRef.current.scrollHeight - window.innerHeight;
    const targetY = containerRef.current.offsetTop + totalScrollable * targetProgress;

    window.scrollTo({
      top: targetY,
      behavior: 'smooth',
    });
  };

  return { progressRef, progress, activeSceneIndex, scrollToScene };
}
