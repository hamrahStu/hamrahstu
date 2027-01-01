/**
 * components/ui/UniversityLogo.jsx
 *
 * Shared component: renders a university logo using a curated per-university
 * source list with fallback to the colored initials badge.
 *
 * Source strategy per university:
 *  - Explicitly curated direct favicon/logo URL from the university's own website
 *  - Google Favicon API (sz=128) — reliable CDN, high coverage
 *  - Initials badge — always works
 *
 * Note: We avoid DuckDuckGo as it returns a full-size generic grey arrow icon
 * for unknown domains which cannot be detected by naturalWidth checks.
 *
 * Usage:
 *   <UniversityLogo
 *     universityId={program.institution_id}   // number
 *     name={program.institution}               // string
 *     size="md"                                // "sm" | "md" | "lg"
 *     className=""                             // extra wrapper classes
 *   />
 */

'use client';

import { useState, useCallback, useRef } from 'react';

// ---------------------------------------------------------------------------
// Per-university source lists.
// Each entry is an array of image URLs tried in order until one loads successfully.
// The Google favicon is always appended as a reliable general fallback.
// ---------------------------------------------------------------------------
function googleFavicon(domain) {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}
function directFavicon(domain, path = '/favicon.ico') {
  return `https://${domain}${path}`;
}

const SOURCES = {
  144: [googleFavicon('galata.edu.tr'),        directFavicon('galata.edu.tr')],
  88:  [googleFavicon('bezmialem.edu.tr'),      directFavicon('bezmialem.edu.tr')],
  87:  [googleFavicon('fsm.edu.tr'),            directFavicon('fsm.edu.tr')],
  53:  [googleFavicon('dogus.edu.tr'),          directFavicon('dogus.edu.tr')],
  51:  [googleFavicon('ticaret.edu.tr'),        directFavicon('ticaret.edu.tr')],
  50:  [googleFavicon('ku.edu.tr'),             directFavicon('ku.edu.tr')],
  47:  [googleFavicon('ihu.edu.tr'),            directFavicon('ihu.edu.tr')],
  46:  [googleFavicon('sabanciuniv.edu'),       directFavicon('sabanciuniv.edu')],
  45:  [googleFavicon('khas.edu.tr'),           directFavicon('khas.edu.tr')],
  41:  [googleFavicon('esenyurt.edu.tr'),       directFavicon('esenyurt.edu.tr')],
  38:  [googleFavicon('fbu.edu.tr'),            directFavicon('fbu.edu.tr')],
  33:  ['https://international.gedik.edu.tr/images/logo.png', googleFavicon('gedik.edu.tr'), directFavicon('international.gedik.edu.tr')],
  32:  [googleFavicon('topkapi.edu.tr'),        directFavicon('topkapi.edu.tr')],
  30:  [googleFavicon('yeditepe.edu.tr'),       directFavicon('yeditepe.edu.tr')],
  28:  [googleFavicon('uskudar.edu.tr'),        directFavicon('uskudar.edu.tr')],
  27:  ['https://www.ozyegin.edu.tr/sites/all/themes/basic/images/ikon/152.png', googleFavicon('ozyegin.edu.tr')],
  25:  [googleFavicon('okan.edu.tr'),           directFavicon('okan.edu.tr')],
  24:  ['https://aday.nisantasi.edu.tr/apple-icon.png', googleFavicon('nisantasi.edu.tr')],
  23:  [googleFavicon('maltepe.edu.tr'),        directFavicon('maltepe.edu.tr')],
  21:  [googleFavicon('istinye.edu.tr'),        directFavicon('istinye.edu.tr')],
  20:  [googleFavicon('yeniyuzyil.edu.tr'),     directFavicon('yeniyuzyil.edu.tr')],
  19:  [googleFavicon('izu.edu.tr'),            directFavicon('izu.edu.tr')],
  18:  [googleFavicon('medipol.edu.tr'),        directFavicon('medipol.edu.tr')],
  17:  [googleFavicon('ikc.edu.tr'),            directFavicon('ikc.edu.tr')],
  16:  [googleFavicon('kent.edu.tr'),           directFavicon('kent.edu.tr')],
  15:  ['/university-logos/gelisim.png'], // their favicon.ico is a generic icon
  14:  [googleFavicon('bilgi.edu.tr'),          directFavicon('bilgi.edu.tr')],
  13:  [googleFavicon('aydin.edu.tr'),          directFavicon('aydin.edu.tr')],
  12:  [googleFavicon('atlas.edu.tr'),          directFavicon('atlas.edu.tr')],
  11:  ['https://international.arel.edu.tr/wp-content/uploads/2022/04/cropped-istanbul-arel-universitesi-logo-e1649331234428-192x192.png', googleFavicon('istanbularel.edu.tr')],
  10:  [googleFavicon('isikun.edu.tr'),         directFavicon('isikun.edu.tr')],
  9:   ['https://halic.edu.tr/wp-content/uploads/2025/05/halic-universitesi-fav_512x512.png', googleFavicon('halic.edu.tr'), directFavicon('halic.edu.tr')],
  8:   [googleFavicon('biruni.edu.tr'),         directFavicon('biruni.edu.tr')],
  7:   [googleFavicon('beykoz.edu.tr'),         directFavicon('beykoz.edu.tr')],
  6:   [googleFavicon('beykent.edu.tr'),        directFavicon('beykent.edu.tr')],
  5:   [googleFavicon('bau.edu.tr'),            directFavicon('bau.edu.tr')],
  1:   [googleFavicon('altinbas.edu.tr'),       directFavicon('altinbas.edu.tr')],
};

// ---------------------------------------------------------------------------
// Size config
// ---------------------------------------------------------------------------
const SIZE = {
  sm: { wrapper: 'h-9 w-9 rounded-xl text-xs',     px: 28 },
  md: { wrapper: 'h-16 w-16 rounded-2xl text-base', px: 56 },
  lg: { wrapper: 'h-20 w-20 rounded-3xl text-xl',  px: 64 },
};

/** 
 * Google returns a 16×16 generic globe when it has no favicon for a domain.
 * Reject images at or below this threshold and try the next source.
 */
const GENERIC_THRESHOLD_PX = 16;

// ---------------------------------------------------------------------------
// Initials badge fallback
// ---------------------------------------------------------------------------
function InitialsBadge({ name, sizeClass }) {
  const initials = name
    ? name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
    : 'UN';

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center bg-gradient-to-br from-rose-600 to-rose-700 text-white font-extrabold shadow-sm shadow-rose-600/30 flex-shrink-0 ${sizeClass}`}
    >
      {initials}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export function UniversityLogo({
  universityId,
  name = '',
  size = 'md',
  className = '',
}) {
  const sources = SOURCES[universityId] ?? [];
  const [srcIndex, setSrcIndex] = useState(0);

  const handleError = useCallback(() => {
    setSrcIndex((prev) => prev + 1);
  }, []);

  // Detect Google's generic 16x16 globe and advance to next source
  const handleLoad = useCallback((e) => {
    const img = e.currentTarget;
    if (img.naturalWidth <= GENERIC_THRESHOLD_PX || img.naturalHeight <= GENERIC_THRESHOLD_PX) {
      setSrcIndex((prev) => prev + 1);
    }
  }, []);

  const { wrapper: wrapperCls, px } = SIZE[size] ?? SIZE.md;
  const outerCls = `overflow-hidden flex-shrink-0 ${wrapperCls} ${className}`;

  if (sources.length === 0 || srcIndex >= sources.length) {
    return <InitialsBadge name={name} sizeClass={outerCls} />;
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <div className={`${outerCls} bg-white border border-slate-200/60 shadow-sm flex items-center justify-center p-1.5`}>
      <img
        key={srcIndex}
        src={sources[srcIndex]}
        alt={name ? `${name} logo` : 'University logo'}
        width={px}
        height={px}
        className="object-contain w-full h-full"
        onLoad={handleLoad}
        onError={handleError}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
