/**
 * lib/export.js
 *
 * Client-side export utilities for programs data.
 * Exports to Excel (.xlsx) and PDF using jsPDF + jspdf-autotable.
 */

/**
 * Transliterates Turkish-specific characters to ASCII equivalents.
 * jsPDF's built-in fonts do not support Unicode outside Latin-1,
 * so characters like İ, ş, ğ, ü, ö, ç would render as garbled text.
 *
 * @param {string} str
 * @returns {string}
 */
function sanitizeText(str) {
  if (!str) return str;
  return str
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 'S')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'G')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'U')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'O')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'C')
    .replace(/ç/g, 'c');
}

/**
 * Flattens a program object into a plain row for export.
 */
function flattenProgram(program) {
  const pricing = Array.isArray(program.pricing) ? program.pricing[0] : null;
  const standardTuition = pricing?.standardTuition ?? '';
  const discountedTuition = pricing?.discountedTuition ?? '';
  const cashFees = pricing?.cashPaymentAmount ?? '';
  const term = pricing?.academicTerm ?? '';
  const currency = program.currency_code ?? '';

  return {
    University: program.institution ?? '',
    Program: program.title ?? '',
    Faculty: program.academic_unit ?? '',
    Degree: program.qualification ?? '',
    Language: program.instruction_language ?? '',
    'Study Period': program.study_period ?? '',
    Country: program.country ?? '',
    City: program.city ?? '',
    Campus: program.campus_name ?? '',
    Location: program.location ?? '',
    Currency: currency,
    Term: term,
    'Standard Tuition': standardTuition ? `${standardTuition} ${currency}`.trim() : '',
    'Discounted Tuition': discountedTuition ? `${discountedTuition} ${currency}`.trim() : '',
    'Cash Fees': cashFees ? `${cashFees} ${currency}`.trim() : '',
    'Deposit Fee for Visa': program.deposit_amount ? `${program.deposit_amount} ${currency}`.trim() : '',
    'Deposit Info': program.deposit_info ?? '',
    'Language Course Fee': program.foundation_fee ? `${program.foundation_fee} ${currency}`.trim() : '',
    'Language Course Info': program.foundation_info ?? '',
    Website: program.official_website ?? '',
    Remarks: program.remarks ?? '',
  };
}

/**
 * Extracts the root domain from a URL for use with the Clearbit logo API.
 * Returns null if the URL is invalid or empty.
 *
 * @param {string} url
 * @returns {string|null}
 */
function extractDomain(url) {
  if (!url) return null;
  try {
    const u = new URL(url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Fetches a university logo as a PNG base64 data URL suitable for jsPDF.
 *
 * Routes through /api/favicon (a Next.js server-side proxy) so that the
 * browser receives a same-origin response. This means drawing the image onto
 * a <canvas> never causes a CORS taint error and canvas.toDataURL() always
 * succeeds.
 *
 * @param {{ type: 'url'|'domain', value: string } | null} src
 * @returns {Promise<string|null>}
 */
async function fetchLogoDataUrl(src) {
  if (!src?.value) return null;

  // Build the proxy URL — ?url= for direct image URLs, ?domain= for favicon lookup
  // Logos stored in /public are same-origin already and need no proxy
  const proxyUrl = src.value.startsWith('/')
    ? src.value
    : src.type === 'url'
    ? `/api/favicon?url=${encodeURIComponent(src.value)}`
    : `/api/favicon?domain=${encodeURIComponent(src.value)}`;

  let objectUrl = null;
  try {
    const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return null;

    const blob = await res.blob();
    // Blob URLs are same-origin: the canvas is never tainted
    objectUrl = URL.createObjectURL(blob);

    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
        if (img.naturalWidth < 8 || img.naturalHeight < 8) {
          resolve(null);
          return;
        }
        const sz = Math.min(Math.max(img.naturalWidth, img.naturalHeight), 128);
        const canvas = document.createElement('canvas');
        const scale = sz / Math.max(img.naturalWidth, img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        canvas.width  = sz;
        canvas.height = sz;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, sz, sz);
        ctx.drawImage(img, (sz - w) / 2, (sz - h) / 2, w, h); // keep aspect ratio
        try {
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => {
        if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
        resolve(null);
      };
      img.src = objectUrl;
    });
  } catch {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    return null;
  }
}



/**
 * Loads the full-colour HD Education logo (1200×212) for the PDF title bar.
 * Returns null on failure so the export still works without it.
 */
async function fetchBrandLogo() {
  try {
    const res = await fetch('/brand/logo-horizontal-color.png', { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Exports programs to an Excel (.xlsx) file and triggers a download.
 *
 * @param {Array} programs - Array of program objects
 * @param {string} [filename] - Output filename without extension
 */
export async function exportToExcel(programs, filename = 'programs') {
  const { utils, writeFile } = await import('xlsx');

  const rows = programs.map(flattenProgram);
  const worksheet = utils.json_to_sheet(rows);

  // Auto column widths
  const headers = Object.keys(rows[0] ?? {});
  worksheet['!cols'] = headers.map((h) => ({
    wch: Math.max(h.length + 2, 14),
  }));

  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, worksheet, 'Programs');

  writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Formats a numeric/string amount with comma separators.
 * @param {string|number} val
 * @returns {string}
 */
function formatAmount(val) {
  if (!val) return '';
  const num = parseFloat(String(val).replace(/,/g, ''));
  if (isNaN(num)) return String(val);
  return num.toLocaleString();
}

/**
 * jsPDF has no built-in ellipsis: keep the first line that fits the width.
 */
function clampText(doc, text, maxWidth) {
  if (!text) return '';
  return doc.splitTextToSize(text, maxWidth)[0] ?? '';
}

function roundedRect(doc, x, y, w, h, r, style = 'S') {
  doc.roundedRect(x, y, w, h, r, r, style);
}

/**
 * Curated domain map keyed by institution_id.
 * Mirrors the SOURCES map in components/ui/UniversityLogo.jsx so the PDF
 * always fetches the correct favicon even when official_website is empty.
 */
const DOMAIN_BY_ID = {
  144: 'galata.edu.tr',
  88:  'bezmialem.edu.tr',
  87:  'fsm.edu.tr',
  53:  'dogus.edu.tr',
  51:  'ticaret.edu.tr',
  50:  'ku.edu.tr',
  47:  'ihu.edu.tr',
  46:  'sabanciuniv.edu',
  45:  'khas.edu.tr',
  41:  'esenyurt.edu.tr',
  38:  'fbu.edu.tr',
  33:  'gedik.edu.tr',
  32:  'topkapi.edu.tr',
  30:  'yeditepe.edu.tr',
  28:  'uskudar.edu.tr',
  27:  'ozyegin.edu.tr',
  25:  'okan.edu.tr',
  24:  'nisantasi.edu.tr',
  23:  'maltepe.edu.tr',
  21:  'istinye.edu.tr',
  20:  'yeniyuzyil.edu.tr',
  19:  'izu.edu.tr',
  18:  'medipol.edu.tr',
  17:  'ikc.edu.tr',
  16:  'kent.edu.tr',
  15:  'gelisim.edu.tr',
  14:  'bilgi.edu.tr',
  13:  'aydin.edu.tr',
  12:  'atlas.edu.tr',
  11:  'istanbularel.edu.tr',
  10:  'isikun.edu.tr',
  9:   'halic.edu.tr',
  8:   'biruni.edu.tr',
  7:   'beykoz.edu.tr',
  6:   'beykent.edu.tr',
  5:   'bau.edu.tr',
  1:   'altinbas.edu.tr',
};

/**
 * Curated DIRECT logo URLs keyed by institution_id.
 * These mirror the first (highest-priority) entry in the SOURCES map in
 * components/ui/UniversityLogo.jsx for universities where a plain favicon
 * lookup returns the wrong image or nothing at all.
 *
 * When an entry exists here the PDF proxy fetches this URL directly instead
 * of going through Google Favicon / Clearbit, guaranteeing the PDF logo
 * matches the logo shown in the web grid.
 */
const DIRECT_LOGO_BY_ID = {
  33:  'https://international.gedik.edu.tr/images/logo.png',
  27:  'https://www.ozyegin.edu.tr/sites/all/themes/basic/images/ikon/152.png',
  24:  'https://aday.nisantasi.edu.tr/apple-icon.png',
  15:  '/university-logos/gelisim.png',
  11:  'https://international.arel.edu.tr/wp-content/uploads/2022/04/cropped-istanbul-arel-universitesi-logo-e1649331234428-192x192.png',
  9:   'https://halic.edu.tr/wp-content/uploads/2025/05/halic-universitesi-fav_512x512.png',
};


// HD Education palette (R, G, B)
const RED = [214, 40, 57];
const NAVY = [7, 44, 80];
const WHITE = [255, 255, 255];
const GREY = [100, 116, 139];
const LINE = [225, 230, 238];
const TINT = [244, 246, 250];

const STATUS_STYLES = {
  closed: { fill: [254, 228, 228], text: [153, 27, 27] },
  'quota full': { fill: [255, 237, 213], text: [154, 52, 18] },
  default: { fill: [220, 247, 232], text: [6, 95, 70] },
};

/** Sets font, size and colour in one call. */
function type(doc, size, color, weight = 'normal') {
  doc.setFont('helvetica', weight);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

/** First line of `text` that fits in `width`, with "..." if it was cut. */
function fit(doc, text, width) {
  if (doc.getTextWidth(text) <= width) return text;
  let cut = text;
  while (cut && doc.getTextWidth(`${cut}...`) > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}...`;
}

/** The red-and-navy brand rule. */
function brandRule(doc, x, y, w, h) {
  doc.setFillColor(...RED);
  doc.rect(x, y, w * 0.65, h, 'F');
  doc.setFillColor(...NAVY);
  doc.rect(x + w * 0.65, y, w * 0.35, h, 'F');
}

/**
 * Exports programs to an A4 PDF: a header with the advisor's contact details,
 * then one three-column card per program, matching the on-screen card.
 *
 * @param {Array}  programs  - Array of program objects
 * @param {string} filename  - Output filename without extension
 * @param {string} userEmail - Email of the currently logged-in user
 * @param {string} userName  - Full name of the currently logged-in user
 * @param {string} userPhone - Phone number of the currently logged-in user
 */
export async function exportToPDF(programs, filename = 'programs', userEmail = '', userName = '', userPhone = '') {
  const { default: jsPDF } = await import('jspdf');

  const PAGE_W = 210;
  const PAGE_H = 297;
  const M = 10; // side margin
  const W = PAGE_W - M * 2;
  const BOTTOM = PAGE_H - 14; // content stops here; the footer sits below

  // Pre-fetch one logo per university
  const logoCache = new Map();
  const firstByUniversity = new Map(programs.map((p) => [p.institution_id, p]));
  await Promise.all(
    [...firstByUniversity].map(async ([id, p]) => {
      const domain = DOMAIN_BY_ID[id] ?? extractDomain(p.official_website);
      const src = DIRECT_LOGO_BY_ID[id]
        ? { type: 'url', value: DIRECT_LOGO_BY_ID[id] }
        : domain && { type: 'domain', value: domain };
      logoCache.set(id, await fetchLogoDataUrl(src));
    })
  );
  const brandLogo = await fetchBrandLogo();

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

  const drawBrand = (x, y, w) => {
    if (brandLogo) {
      doc.addImage(brandLogo, 'PNG', x, y, w, (w * 212) / 1200, 'brand');
    } else {
      type(doc, w / 4, NAVY, 'bold');
      doc.text('HD Education', x, y + w / 10);
    }
  };

  // ── First page header ──────────────────────────────────────────────────
  brandRule(doc, 0, 0, PAGE_W, 2.5);
  drawBrand(M, 9, 68);

  type(doc, 17, NAVY, 'bold');
  doc.text('University Programs', PAGE_W - M, 14.5, { align: 'right' });
  type(doc, 8, GREY);
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.text(`Prepared on ${date}`, PAGE_W - M, 20, { align: 'right' });

  const panelY = 27;
  doc.setFillColor(...NAVY);
  doc.roundedRect(M, panelY, W, 22, 3, 3, 'F');

  const muted = [163, 184, 208];
  type(doc, 6.5, muted, 'bold');
  doc.text('YOUR ADVISOR', M + 6, panelY + 7);
  type(doc, 13, WHITE, 'bold');
  doc.text(fit(doc, sanitizeText(userName || 'HD Education'), 66), M + 6, panelY + 14.5);

  type(doc, 6.5, muted, 'bold');
  doc.text('CONTACT', M + 78, panelY + 7);
  type(doc, 9, WHITE);
  [userPhone, userEmail].filter(Boolean).forEach((line, i) => {
    doc.text(fit(doc, sanitizeText(line), 66), M + 78, panelY + 12.5 + i * 5);
  });

  [[programs.length, 'PROGRAMS', W - 24], [firstByUniversity.size, 'UNIVERSITIES', W - 4]].forEach(([n, label, x]) => {
    type(doc, 15, WHITE, 'bold');
    doc.text(String(n), M + x - 2, panelY + 12, { align: 'right' });
    type(doc, 5.5, muted, 'bold');
    doc.text(label, M + x - 2, panelY + 17, { align: 'right' });
  });

  let y = panelY + 22 + 5;

  const newPage = () => {
    doc.addPage();
    brandRule(doc, 0, 0, PAGE_W, 1.5);
    drawBrand(M, 5, 38);
    type(doc, 8, GREY);
    doc.text('University Programs', PAGE_W - M, 10, { align: 'right' });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, 14, PAGE_W - M, 14);
    curY = 18;
  };

  // ── Program cards: logo and university in the middle column ────────────
  const COL_L = 52;
  const COL_M = 50;
  const COL_R = W - COL_L - COL_M;
  const CARD_PAD = 3;
  const CARD_MIN_H = 31;
  const CARD_RADIUS = 3;
  const CARD_GAP = 2;
  const MARGIN = M;
  const USABLE_W = W;
  let curY = y;

  for (const p of programs) {
    const pricing  = Array.isArray(p.pricing) ? p.pricing[0] : null;
    const stdTuit  = formatAmount(pricing?.standardTuition);
    const discTuit = formatAmount(pricing?.discountedTuition);
    const cashFees = formatAmount(pricing?.cashPaymentAmount);
    const termLbl  = sanitizeText(pricing?.academicTerm ?? '2026 Full Semester');
    const currency = p.currency_code ?? 'USD';
    const hasDisc  = discTuit && stdTuit && discTuit !== stdTuit;

    const depFee   = formatAmount(p.deposit_amount);
    const langFee  = formatAmount(p.foundation_fee);

    const availability = pricing?.availability ?? 'Available';
    const statusKey    = availability.toLowerCase();
    const isClosed     = statusKey === 'closed';
    const isQuotaFull  = statusKey === 'quota full';

    const locationText = [p.city, p.country].filter(Boolean).join(', ');
    const displayWeb   = p.official_website
      ? p.official_website.replace(/^https?:\/\//, '').replace(/\/$/, '')
      : null;

    // ── Measure card height ──────────────────────────────────────────
    const kvRows    = 3 + (depFee ? 1 : 0) + (langFee ? 1 : 0); // faculty, degree, years always
    const termH     = discTuit || stdTuit ? 3.5 : 0;
    const cashH     = cashFees && cashFees !== '0' ? 5 : 0;
    const cardH     = Math.max(CARD_MIN_H, CARD_PAD * 2 + 2 + kvRows * 3.5 + 2.5 + termH + cashH);

    // ── Page break ────────────────────────────────────────────────────
    if (curY + cardH > BOTTOM) newPage();

    const cx = MARGIN;
    const cy = curY;
    const cw = USABLE_W;
    const ch = cardH;

    // ── Card background ───────────────────────────────────────────────
    doc.setFillColor(...WHITE);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.roundedRect(cx, cy, cw, ch, CARD_RADIUS, CARD_RADIUS, 'FD');

    // Tinted university column and a red edge
    doc.setFillColor(...TINT);
    doc.rect(cx + COL_L, cy + 0.2, COL_M, ch - 0.4, 'F');
    doc.setFillColor(...RED);
    doc.rect(cx, cy + 3, 1, ch - 6, 'F');

    const midX1 = cx + COL_L;
    const midX2 = cx + COL_L + COL_M;

    // ═══════════════════════════════════════════════════════════════════
    // LEFT COLUMN — title, language, badge, location
    // ═══════════════════════════════════════════════════════════════════
    const lx = cx + CARD_PAD;
    let   ly = cy + CARD_PAD + 2;

    // Program title
    doc.setFont(undefined, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...NAVY);
    const titleLines = doc.splitTextToSize(sanitizeText(p.title ?? '—'), COL_L - CARD_PAD * 2);
    doc.text(titleLines.slice(0, 2), lx, ly);
    ly += Math.min(titleLines.length, 2) * 4;

    // Language
    if (p.instruction_language) {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...GREY);
      doc.text(`(${sanitizeText(p.instruction_language)})`, lx, ly);
      ly += 3.8;
    }

    // Availability badge
    ly += 0.5;
    const badgeW = 22;
    const badgeH = 4.5;
    const badge = STATUS_STYLES[statusKey] ?? STATUS_STYLES.default;
    const badgeFill = badge.fill;
    const badgeText = badge.text;

    doc.setFillColor(...badgeFill);
    roundedRect(doc, lx, ly, badgeW, badgeH, 2.2, 'F');
    doc.setFont(undefined, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...badgeText);
    doc.text(sanitizeText(availability), lx + badgeW / 2, ly + 3, { align: 'center' });
    ly += badgeH + 2;

    // Location
    if (locationText) {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6);
      doc.setTextColor(...GREY);
      doc.text(sanitizeText(locationText), lx, ly);
    }

    // ═══════════════════════════════════════════════════════════════════
    // MIDDLE COLUMN — logo, university name, website
    // ═══════════════════════════════════════════════════════════════════
    const mx     = midX1 + CARD_PAD;
    const mw     = COL_M - CARD_PAD * 2;
    const mCentX = midX1 + COL_M / 2;

    // Logo box
    const logoSz = 14;
    const logoX  = mCentX - logoSz / 2;
    const logoY  = cy + CARD_PAD + 1;

    const logo = logoCache.get(p.institution_id);
    if (logo) {
      // white rounded square behind logo
      doc.setFillColor(...WHITE);
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.2);
      roundedRect(doc, logoX - 1.5, logoY - 1.5, logoSz + 3, logoSz + 3, 2, 'FD');
      try {
        doc.addImage(logo, 'PNG', logoX, logoY, logoSz, logoSz, `uni-${p.institution_id}`);
      } catch (e) {
        // If PNG decode fails, try as JPEG
        try { doc.addImage(logo, 'JPEG', logoX, logoY, logoSz, logoSz); } catch { /* ignore */ }
      }
    } else {
      // Initials badge fallback
      const initials = p.institution
        ? p.institution.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
        : 'UN';
      doc.setFillColor(...NAVY);
      roundedRect(doc, logoX, logoY, logoSz, logoSz, 2, 'F');
      doc.setFont(undefined, 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...WHITE);
      doc.text(initials, mCentX, logoY + logoSz / 2 + 2.8, { align: 'center' });
    }

    let myLbl = logoY + logoSz + 3;

    // University name
    doc.setFont(undefined, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...NAVY);
    const uniNameLines = doc.splitTextToSize(
      sanitizeText((p.institution ?? '—').toUpperCase()),
      mw
    );
    doc.text(uniNameLines.slice(0, 2), mCentX, myLbl, { align: 'center' });
    myLbl += Math.min(uniNameLines.length, 2) * 3.5;

    // Website
    if (displayWeb) {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(...RED);
      doc.text(clampText(doc, displayWeb, mw), mCentX, myLbl + 0.5, { align: 'center' });
    }

    // ═══════════════════════════════════════════════════════════════════
    // RIGHT COLUMN — specs + pricing
    // ═══════════════════════════════════════════════════════════════════
    const rx  = midX2 + CARD_PAD;
    const rw  = COL_R - CARD_PAD * 2;
    let   ry  = cy + CARD_PAD + 2;
    const rowH = 3.5;

    /** Helper: draws a key-value row */
    const kvRow = (label, value) => {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6);
      doc.setTextColor(...GREY);
      doc.text(label, rx, ry);

      doc.setFont(undefined, 'bold');
      doc.setTextColor(...NAVY);
      doc.text(clampText(doc, value, rw * 0.55), rx + rw, ry, { align: 'right' });
      ry += rowH;
    };

    kvRow('Faculty', sanitizeText(p.academic_unit ?? '—'));
    kvRow('Degree',  sanitizeText(p.qualification ?? '—'));
    kvRow('Years',   sanitizeText(String(p.study_period ?? '—')));
    if (depFee)  kvRow('Deposit Fee for Visa',  `${depFee} ${currency}`);
    if (langFee) kvRow('Language Course Fee',   `${langFee} ${currency}`);

    // Divider
    ry += 0.5;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(rx, ry, rx + rw, ry);
    ry += 2;

    // Term pricing row
    if (discTuit || stdTuit) {
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...RED);
      doc.text(termLbl, rx, ry);

      const priceX = rx + rw;
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...RED);
      const priceStr = `${discTuit || stdTuit} ${currency}`;
      doc.text(priceStr, priceX, ry, { align: 'right' });

      // Strikethrough standard tuition
      if (hasDisc) {
        doc.setFont(undefined, 'normal');
        doc.setTextColor(...GREY);
        const strW = doc.getTextWidth(`${stdTuit}`);
        const strX = priceX - doc.getTextWidth(priceStr) - strW - 2;
        doc.text(`${stdTuit}`, strX, ry);
        // Draw strikethrough line
        doc.setDrawColor(...GREY);
        doc.setLineWidth(0.2);
        const sw = doc.getTextWidth(`${stdTuit}`);
        doc.line(strX, ry - 0.8, strX + sw, ry - 0.8);
      }
      ry += rowH;
    }

    // Cash fees amber box
    if (cashFees && cashFees !== '0') {
      const boxH = 5.5;
      ry += 0.5;
      doc.setFillColor(...NAVY);
      roundedRect(doc, rx - 1, ry - 1, rw + 2, boxH, 1.5, 'F');
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...WHITE);
      doc.text('Cash Fees', rx + 1, ry + 3);
      doc.text(`${cashFees} ${currency}`, rx + rw, ry + 3, { align: 'right' });
    }

    curY += ch + CARD_GAP;
  }

  // ── Footer on every page ───────────────────────────────────────────────
  const contact = [userName, userPhone, userEmail].filter(Boolean).map(sanitizeText).join('  |  ');
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, PAGE_H - 10.5, PAGE_W - M, PAGE_H - 10.5);
    type(doc, 7, RED, 'bold');
    doc.text('HD Education', M, PAGE_H - 6);
    const brandW = doc.getTextWidth('HD Education');
    type(doc, 7, GREY);
    doc.text(contact, M + brandW + 4, PAGE_H - 6);
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - M, PAGE_H - 6, { align: 'right' });
  }

  doc.save(`${filename}.pdf`);
}
