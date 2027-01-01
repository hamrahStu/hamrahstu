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
  const proxyUrl = src.type === 'url'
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
        canvas.width  = sz;
        canvas.height = sz;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, sz, sz);
        ctx.drawImage(img, 0, 0, sz, sz);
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
 * Draws a rounded rectangle path (jsPDF doesn't have a native one before v2.5).
 * We simulate it with lines + arcs.
 */
function roundedRect(doc, x, y, w, h, r, style = 'S') {
  doc.roundedRect(x, y, w, h, r, r, style);
}

/**
 * Clamps text so it never overflows a given width (in mm at the current font size).
 * jsPDF measures in internal units; we use a rough char-width approximation.
 */
function clampText(doc, text, maxWidth) {
  if (!text) return '';
  const lines = doc.splitTextToSize(text, maxWidth);
  return lines[0] ?? '';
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
  // 15 (Gelişim): intentionally omitted — domain lookup returns Google's 64×64 PNG
  11:  'https://international.arel.edu.tr/wp-content/uploads/2022/04/cropped-istanbul-arel-universitesi-logo-e1649331234428-192x192.png',
  9:   'https://halic.edu.tr/wp-content/uploads/2025/05/halic-universitesi-fav_512x512.png',
};


/**
 * Exports programs to a PDF where each program is rendered as a visual card
 * matching the on-screen ProgramCard grid design.
 *
 * Layout per card (A4 portrait, 210 × 297 mm, margin 8 mm):
 *   Total usable width  = 194 mm
 *   Left column width   = 52 mm  (title, language, badge, location)
 *   Middle column width = 50 mm  (logo + university name + website)
 *   Right column width  = 92 mm  (faculty/degree/years + pricing)
 *
 * @param {Array}  programs  - Array of program objects
 * @param {string} filename  - Output filename without extension
 * @param {string} userEmail - Email of the currently logged-in user
 * @param {string} userName  - Full name of the currently logged-in user
 * @param {string} userPhone - Phone number of the currently logged-in user
 */
export async function exportToPDF(programs, filename = 'programs', userEmail = '', userName = '', userPhone = '') {
  const { default: jsPDF } = await import('jspdf');

  // ── Page geometry ──────────────────────────────────────────────────────
  const PAGE_W = 210;   // A4 portrait
  const PAGE_H = 297;
  const MARGIN = 8;
  const USABLE_W = PAGE_W - MARGIN * 2;

  const COL_L = 52;   // left column
  const COL_M = 50;   // middle column
  const COL_R = USABLE_W - COL_L - COL_M; // right column ≈ 92 mm

  const CARD_PAD = 3;        // internal padding inside card
  const CARD_MIN_H = 31;     // minimum card height mm (fits a two-line university name)
  const CARD_RADIUS = 3;
  const CARD_GAP = 2;        // vertical gap between cards

  // Colours (R, G, B)
  const C_ROSE    = [214, 40,  57];  // HD Education red #d62839
  const C_SLATE9  = [15,  23,  42];
  const C_SLATE7  = [51,  65,  85];
  const C_SLATE5  = [100, 116, 139];
  const C_SLATE2  = [226, 232, 240];
  const C_WHITE   = [255, 255, 255];
  const C_AMBER50 = [255, 251, 235];
  const C_AMBER2  = [253, 230, 138];
  const C_ROSE_DK = [184, 29,  47];

  // ── Pre-fetch logos ────────────────────────────────────────────────────
  // Key the cache by institution_id.
  // logoSrcMap: institution_id → { type: 'url'|'domain', value: string }
  const logoSrcMap = new Map();
  for (const p of programs) {
    const id = p.institution_id;
    if (id != null && !logoSrcMap.has(id)) {
      if (DIRECT_LOGO_BY_ID[id]) {
        // Use the curated direct URL — same source as the web grid
        logoSrcMap.set(id, { type: 'url', value: DIRECT_LOGO_BY_ID[id] });
      } else {
        const domain = DOMAIN_BY_ID[id] ?? extractDomain(p.official_website);
        if (domain) logoSrcMap.set(id, { type: 'domain', value: domain });
      }
    }
  }

  // logoCache: institution_id → base64 PNG data URL | null
  const logoCache = new Map();
  await Promise.all(
    Array.from(logoSrcMap.entries()).map(async ([id, src]) => {
      const logo = await fetchLogoDataUrl(src);
      logoCache.set(id, logo);
    })
  );

  // ── Create PDF ─────────────────────────────────────────────────────────
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const brandLogo = await fetchBrandLogo();

  // ── Title bar: logo left, title and record count right ────────────────
  const BAR_H = 18;
  const C_NAVY = [7, 44, 80]; // #072c50

  if (brandLogo) {
    doc.addImage(brandLogo, 'PNG', MARGIN, (BAR_H - 9.19) / 2, 52, 9.19);
  } else {
    doc.setFont(undefined, 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...C_ROSE);
    doc.text('HD Education', MARGIN, 11);
  }

  doc.setFont(undefined, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...C_NAVY);
  doc.text('Programs Export', PAGE_W - MARGIN, 8.5, { align: 'right' });

  const recLabel = `${programs.length} record${programs.length !== 1 ? 's' : ''}`;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...C_SLATE5);
  doc.text(recLabel, PAGE_W - MARGIN, 13.5, { align: 'right' });

  // Two-colour rule, as on the login card
  doc.setFillColor(...C_ROSE);
  doc.rect(MARGIN, BAR_H, USABLE_W * 0.65, 1, 'F');
  doc.setFillColor(...C_NAVY);
  doc.rect(MARGIN + USABLE_W * 0.65, BAR_H, USABLE_W * 0.35, 1, 'F');

  // ── Info card ─────────────────────────────────────────────────────────
  const hasUser = !!(userName || userPhone || userEmail);
  const cardTop  = BAR_H + 4;
  const cardH    = hasUser ? 18 : 10;

  // Card background + border
  doc.setFillColor(250, 250, 252);
  doc.setDrawColor(...C_SLATE2);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, cardTop, USABLE_W, cardH, 2.5, 2.5, 'FD');

  // Left rose accent stripe
  doc.setFillColor(...C_ROSE);
  doc.roundedRect(MARGIN, cardTop, 2.5, cardH, 1.5, 1.5, 'F');
  // Cover the right half of the stripe rounded corners to make it flush-right
  doc.rect(MARGIN + 1.2, cardTop, 1.3, cardH, 'F');

  // "Generated …" label inside card
  const genText = `Generated ${new Date().toLocaleString()}`;
  doc.setFont(undefined, 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...C_SLATE5);
  doc.text(genText, MARGIN + 6, cardTop + 5.5);

  // Vertical separator
  const sepX = MARGIN + 6 + doc.getTextWidth(genText) + 3;
  doc.setDrawColor(...C_SLATE2);
  doc.setLineWidth(0.2);
  doc.line(sepX, cardTop + 3, sepX, cardTop + 8);

  // Company name
  doc.setFont(undefined, 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...C_ROSE);
  doc.text('HD Education - Hamrah Daneshju', sepX + 3, cardTop + 5.5);

  // ── User info pills ───────────────────────────────────────────────────
  if (hasUser) {
    // Thin divider inside card
    doc.setDrawColor(...C_SLATE2);
    doc.setLineWidth(0.2);
    doc.line(MARGIN + 4, cardTop + 10, MARGIN + USABLE_W - 4, cardTop + 10);

    // Draw each field as a small labelled pill
    const fields = [];
    if (userName)  fields.push({ label: 'Name',  value: sanitizeText(userName) });
    if (userPhone) fields.push({ label: 'Phone', value: sanitizeText(userPhone) });
    if (userEmail) fields.push({ label: 'Email', value: sanitizeText(userEmail) });

    let pillX = MARGIN + 6;
    const pillY = cardTop + 13.5;

    for (const f of fields) {
      // Label badge
      doc.setFont(undefined, 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(...C_SLATE5);
      const lblW = doc.getTextWidth(f.label) + 4;
      doc.setFillColor(240, 242, 248);
      doc.setDrawColor(...C_SLATE2);
      doc.setLineWidth(0.15);
      doc.roundedRect(pillX, pillY - 3.2, lblW, 4.5, 1, 1, 'FD');
      doc.text(f.label, pillX + 2, pillY);
      pillX += lblW + 1.5;

      // Value text
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...C_SLATE9);
      const valW = doc.getTextWidth(f.value);
      doc.text(f.value, pillX, pillY);
      pillX += valW + 8;
    }
  }

  const headerEndY = cardTop + cardH + 3;

  // ── Draw cards ─────────────────────────────────────────────────────────
  let curY = headerEndY + CARD_GAP;


  for (let pi = 0; pi < programs.length; pi++) {
    const p = programs[pi];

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
    // Mirrors the right column's layout so the cash box stays inside the card
    const kvRows    = 3 + (depFee ? 1 : 0) + (langFee ? 1 : 0); // faculty, degree, years always
    const termH     = discTuit || stdTuit ? 3.5 : 0;
    const cashH     = cashFees && cashFees !== '0' ? 5 : 0;
    const rightColH = CARD_PAD + 2 + kvRows * 3.5 + 2.5 + termH + cashH + 2;

    const cardH = Math.max(CARD_MIN_H, rightColH);

    // ── Page break ────────────────────────────────────────────────────
    if (curY + cardH > PAGE_H - MARGIN) {
      doc.addPage();
      curY = MARGIN;
    }

    const cx = MARGIN;
    const cy = curY;
    const cw = USABLE_W;
    const ch = cardH;

    // ── Card background ───────────────────────────────────────────────
    doc.setFillColor(...C_WHITE);
    doc.setDrawColor(...C_SLATE2);
    doc.setLineWidth(0.25);
    roundedRect(doc, cx, cy, cw, ch, CARD_RADIUS, 'FD');

    // ── Column dividers ───────────────────────────────────────────────
    const midX1 = cx + COL_L;
    const midX2 = cx + COL_L + COL_M;
    doc.setDrawColor(...C_SLATE2);
    doc.setLineWidth(0.2);
    doc.line(midX1, cy + 3, midX1, cy + ch - 3);
    doc.line(midX2, cy + 3, midX2, cy + ch - 3);

    // ═══════════════════════════════════════════════════════════════════
    // LEFT COLUMN — title, language, badge, location
    // ═══════════════════════════════════════════════════════════════════
    const lx = cx + CARD_PAD;
    let   ly = cy + CARD_PAD + 2;

    // Program title
    doc.setFont(undefined, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C_ROSE);
    const titleLines = doc.splitTextToSize(sanitizeText(p.title ?? '—'), COL_L - CARD_PAD * 2);
    doc.text(titleLines.slice(0, 2), lx, ly);
    ly += Math.min(titleLines.length, 2) * 4;

    // Language
    if (p.instruction_language) {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...C_SLATE5);
      doc.text(`(${sanitizeText(p.instruction_language)})`, lx, ly);
      ly += 3.8;
    }

    // Availability badge
    ly += 0.5;
    const badgeW = 22;
    const badgeH = 4.5;
    const badgeFill = isClosed ? [254, 226, 226] : isQuotaFull ? [255, 237, 213] : [209, 250, 229];
    const badgeBorder = isClosed ? [252, 165, 165] : isQuotaFull ? [253, 186, 116] : [110, 231, 183];
    const badgeText  = isClosed ? [153, 27,  27] : isQuotaFull ? [154, 52, 18] : [6, 95, 70];

    doc.setFillColor(...badgeFill);
    doc.setDrawColor(...badgeBorder);
    doc.setLineWidth(0.2);
    roundedRect(doc, lx, ly, badgeW, badgeH, 1.5, 'FD');
    doc.setFont(undefined, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...badgeText);
    doc.text(sanitizeText(availability), lx + badgeW / 2, ly + 3, { align: 'center' });
    ly += badgeH + 2;

    // Location
    if (locationText) {
      doc.setFont(undefined, 'normal');
      doc.setFontSize(6);
      doc.setTextColor(...C_SLATE5);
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
      doc.setFillColor(...C_WHITE);
      doc.setDrawColor(...C_SLATE2);
      doc.setLineWidth(0.2);
      roundedRect(doc, logoX - 1.5, logoY - 1.5, logoSz + 3, logoSz + 3, 2, 'FD');
      try {
        doc.addImage(logo, 'PNG', logoX, logoY, logoSz, logoSz);
      } catch (e) {
        // If PNG decode fails, try as JPEG
        try { doc.addImage(logo, 'JPEG', logoX, logoY, logoSz, logoSz); } catch { /* ignore */ }
      }
    } else {
      // Initials badge fallback
      const initials = p.institution
        ? p.institution.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
        : 'UN';
      doc.setFillColor(...C_ROSE);
      roundedRect(doc, logoX, logoY, logoSz, logoSz, 2, 'F');
      doc.setFont(undefined, 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...C_WHITE);
      doc.text(initials, mCentX, logoY + logoSz / 2 + 2.8, { align: 'center' });
    }

    let myLbl = logoY + logoSz + 3;

    // University name
    doc.setFont(undefined, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...C_SLATE9);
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
      doc.setTextColor(...C_ROSE);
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
      doc.setTextColor(...C_SLATE5);
      doc.text(label, rx, ry);

      doc.setFont(undefined, 'bold');
      doc.setTextColor(...C_SLATE9);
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
    doc.setDrawColor(...C_SLATE2);
    doc.setLineWidth(0.2);
    doc.line(rx, ry, rx + rw, ry);
    ry += 2;

    // Term pricing row
    if (discTuit || stdTuit) {
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...C_ROSE);
      doc.text(termLbl, rx, ry);

      const priceX = rx + rw;
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...C_SLATE9);
      const priceStr = `${discTuit || stdTuit} ${currency}`;
      doc.text(priceStr, priceX, ry, { align: 'right' });

      // Strikethrough standard tuition
      if (hasDisc) {
        doc.setFont(undefined, 'normal');
        doc.setTextColor(...C_SLATE5);
        const strW = doc.getTextWidth(`${stdTuit}`);
        const strX = priceX - doc.getTextWidth(priceStr) - strW - 2;
        doc.text(`${stdTuit}`, strX, ry);
        // Draw strikethrough line
        doc.setDrawColor(...C_SLATE5);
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
      doc.setFillColor(...C_AMBER50);
      doc.setDrawColor(...C_AMBER2);
      doc.setLineWidth(0.2);
      roundedRect(doc, rx - 1, ry - 1, rw + 2, boxH, 1.5, 'FD');
      doc.setFont(undefined, 'bold');
      doc.setFontSize(6);
      doc.setTextColor(120, 53, 15); // amber-950
      doc.text('Cash Fees', rx + 1, ry + 3);
      doc.setTextColor(...C_ROSE);
      doc.text(`${cashFees} ${currency}`, rx + rw, ry + 3, { align: 'right' });
    }

    curY += ch + CARD_GAP;
  }

  // ── Footer: contact details and page number on every page ─────────────
  const contact = ['HD Education', userName, userPhone].filter(Boolean).map(sanitizeText).join('  |  ');
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(...C_ROSE_DK);
    doc.text(contact, MARGIN, PAGE_H - 3.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(...C_SLATE5);
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN, PAGE_H - 3.5, { align: 'right' });
  }

  doc.save(`${filename}.pdf`);
}
