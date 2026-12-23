import { Suspense, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import SpaceBackground from '../components/SpaceBackground';
import Sun from '../components/Sun';
import { useSpaceAudio } from '../audio/AudioContext';

const SECTIONS = [
  {
    tag: '01 // Overview',
    title: 'What is the Solar System?',
    body: 'The Solar System is the gravitationally bound cosmic neighborhood anchored by our Sun. Formed 4.6 billion years ago, it encompasses eight major planets, over 290 known moons, dwarf planets like Pluto and Ceres, millions of asteroids, and countless icy comets orbiting within the Milky Way’s Orion Spur.',
  },
  {
    tag: '02 // Origins',
    title: 'Formation of the Solar System',
    body: 'Our Solar System began as a vast, rotating molecular cloud of hydrogen, helium, and heavier stardust. Triggered by a nearby shockwave—likely from a supernova—the cloud collapsed under gravity into a spinning protoplanetary disk. The dense center ignited into the Sun, while dust grains collided and accreted into planetesimals and eventually planets.',
  },
  {
    tag: '03 // Central Star',
    title: 'The Sun',
    body: 'Containing 99.86% of the Solar System’s entire mass, the Sun is a G-type main-sequence star. Every second, nuclear fusion in its 15-million-degree core converts 600 million tons of hydrogen into helium, radiating the light and warmth that sustains planetary climates and life on Earth.',
  },
  {
    tag: '04 // Inner System',
    title: 'Terrestrial Planets',
    body: 'Mercury, Venus, Earth, and Mars are compact, rocky worlds forged close to the young Sun where only metals and silicate minerals could condense. They feature solid crusts, craters, mountains, volcanoes, and relatively thin or moderate atmospheres.',
  },
  {
    tag: '05 // Outer Giants',
    title: 'Gas Giants',
    body: 'Beyond the frost line lie Jupiter and Saturn—colossal worlds composed predominantly of hydrogen and helium. Their immense gravity sculpted the early Solar System, while their rapid rotation drives supersonic jet streams, towering storms, and extensive moon and ring systems.',
  },
  {
    tag: '06 // Distant Worlds',
    title: 'Ice Giants',
    body: 'Uranus and Neptune are rich in heavier volatile “ices” such as water, ammonia, and methane beneath hydrogen-helium envelopes. Methane absorbs red sunlight, lending both worlds their signature cyan and deep cobalt hues.',
  },
  {
    tag: '07 // Inner Debris',
    title: 'Asteroid Belt',
    body: 'Situated between the orbits of Mars and Jupiter (2.2 to 3.2 AU), the Asteroid Belt is a torus of rocky and metallic remnants prevented from coalescing into a planet by Jupiter’s powerful gravitational resonances.',
  },
  {
    tag: '08 // Outer Disk',
    title: 'Kuiper Belt',
    body: 'Extending beyond Neptune’s orbit from 30 to 50 AU, the Kuiper Belt is a vast, cold frontier of icy bodies and dwarf planets—including Pluto, Eris, and Haumea—preserving pristine material from the Solar System’s birth.',
  },
  {
    tag: '09 // Cosmic Frontier',
    title: 'Oort Cloud',
    body: 'Far beyond the Kuiper Belt, stretching up to 100,000 AU from the Sun, lies the theoretical Oort Cloud—a spherical shell of trillions of icy planetesimals that serves as the birthplace of long-period comets.',
  },
];

export default function About() {
  const { setActiveBodyId } = useSpaceAudio();

  useEffect(() => {
    setActiveBodyId('overview');
  }, [setActiveBodyId]);

  return (
    <div className="relative min-h-screen bg-[#02040a] text-white">
      {/* Ambient 3D Space & Sun Backdrop */}
      <div className="fixed inset-0 z-0 opacity-85">
        <Canvas camera={{ position: [0, 8, 28], fov: 45 }} gl={{ antialias: true }}>
          <Suspense fallback={null}>
            <SpaceBackground showAsteroidBelt={false} />
            <group position={[12, 2, -10]}>
              <Sun radius={4.5} />
            </group>
          </Suspense>
        </Canvas>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pt-28 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl"
        >
          <div className="text-xs font-mono uppercase tracking-[0.22em] text-sky-300 mb-2">
            Astrophysics & Scale
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white text-glow">
            About the Solar System
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            A scientific guide to the structure, origins, and regions of our planetary system—plus how SOLARIS balances visual explorability with astronomical accuracy.
          </p>
        </motion.div>

        {/* Scale Disclaimer Banner */}
        <div className="mt-8 glass-panel rounded-2xl p-5 border-l-2 border-l-sky-400">
          <div className="text-xs font-mono uppercase tracking-[0.18em] text-sky-300">
            Visual Scale vs. True Astronomical Scale
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            In reality, if the Sun were the size of a basketball, Earth would be a tiny 2 mm speck 26 meters away, and Neptune would orbit nearly 800 meters out. To keep all worlds visible and explorable in 3D, SOLARIS uses an artistic visual scale for radii and orbital distances while presenting exact scientific measurements in every telemetry panel.
          </p>
        </div>

        {/* 9 Educational Sections */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {SECTIONS.map((sec, idx) => (
            <motion.article
              key={sec.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: (idx % 2) * 0.08 }}
              className={`glass-panel rounded-2xl p-6 ${
                idx === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-sky-400">
                {sec.tag}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white mt-1.5">
                {sec.title}
              </h2>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{sec.body}</p>
            </motion.article>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-slate-950 font-display text-xs font-semibold tracking-[0.15em] uppercase hover:bg-sky-300 transition-all"
          >
            Launch 3D Explorer
            <ArrowUpRight className="w-4 h-4" />
          </Link>

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full glass-pill text-xs font-display tracking-[0.14em] uppercase text-slate-200 hover:bg-white/15 transition-all"
          >
            <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
            Back to Top
          </button>
        </div>
      </div>
    </div>
  );
}
