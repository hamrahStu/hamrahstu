/**
 * components/auth/BrandArt.jsx
 *
 * Decorative artwork for the login brand panel: the HD mark in a glass disc
 * with study icons orbiting it. Purely visual, so hidden from screen readers.
 */

import Image from 'next/image';
import styles from './BrandArt.module.css';

const ICONS = {
  cap: 'M12 4 2 9l10 5 10-5-10-5ZM6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.500M22 9v6',
  book: 'M12 6.500C10 5 7 4.500 3 5v13c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V5c-4-.5-7 0-9 1.500Zm0 0v13',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  award: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM8.500 14 7 21l5-2.500 5 2.500-1.500-7',
  building: 'M3 21h18M4 10h16L12 4l-8 6Zm2 0v11m4-11v11m4-11v11m4-11v11',
};

// angle is in degrees, clockwise from the top of the ring
const RINGS = [
  {
    size: '100%', duration: '70s', direction: 'normal', border: 'border-dashed border-white/20',
    items: [{ icon: 'cap', angle: 35 }, { icon: 'globe', angle: 155 }, { icon: 'award', angle: 275 }],
  },
  {
    size: '68%', duration: '48s', direction: 'reverse', border: 'border-white/15',
    items: [{ icon: 'book', angle: 100 }, { icon: 'building', angle: 290 }],
  },
];

const STARS = [
  { top: '4%', left: '12%', size: 4, delay: '0s' },
  { top: '14%', left: '88%', size: 6, delay: '1.2s' },
  { top: '46%', left: '-4%', size: 3, delay: '2.1s' },
  { top: '82%', left: '6%', size: 5, delay: '0.6s' },
  { top: '93%', left: '72%', size: 3, delay: '1.8s' },
  { top: '56%', left: '103%', size: 4, delay: '3s' },
];

export function BrandArt() {
  return (
    <div aria-hidden="true" className="relative aspect-square w-[min(100%,30rem,62vh)]">
      {/* Soft glow behind the disc */}
      <div className="absolute inset-[18%] rounded-full bg-[#ff5a6a]/30 blur-3xl" />

      {RINGS.map((ring) => (
        <div
          key={ring.size}
          className="absolute inset-0 m-auto"
          style={{ width: ring.size, height: ring.size, '--duration': ring.duration, '--direction': ring.direction }}
        >
          <div className={`${styles.orbit} absolute inset-0 rounded-full border ${ring.border}`}>
            {ring.items.map(({ icon, angle }) => (
              // Full-size layer rotated to the angle, so the icon sits on the ring
              <div key={icon} className="absolute inset-0" style={{ transform: `rotate(${angle}deg)` }}>
                <div className="absolute left-1/2 top-0 h-12 w-12 -translate-x-1/2 -translate-y-1/2">
                  <div className="h-full w-full" style={{ transform: `rotate(${-angle}deg)` }}>
                    <div className={`${styles.upright} flex h-full w-full items-center justify-center rounded-2xl border border-white/25 bg-white/10 shadow-lg shadow-black/20 backdrop-blur-md`}>
                      <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                        <path d={ICONS[icon]} />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Glass disc holding the mark */}
      <div className="absolute inset-[31%]">
        <div className={`${styles.float} flex h-full w-full items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-white/20 to-white/5 shadow-2xl shadow-black/30 backdrop-blur-xl`}>
          <Image src="/brand/mark-white.png" alt="" width={480} height={310} loading="eager" className="h-auto w-[68%]" />
        </div>
      </div>

      {STARS.map((star) => (
        <span
          key={star.delay}
          className={`${styles.twinkle} absolute rounded-full bg-white/80`}
          style={{ top: star.top, left: star.left, width: star.size, height: star.size, animationDelay: star.delay }}
        />
      ))}
    </div>
  );
}

/** A light travelling along the upper swoosh line. Rendered inside the panel's arc SVG. */
export function SwooshGlint({ d }) {
  return <path d={d} pathLength="100" className={styles.glint} strokeWidth="0.35" strokeLinecap="round" />;
}
