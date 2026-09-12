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
 * Converts a Blob/Response to a base64 data URL.
 */
async function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

/**
 * Fetches a university logo as a base64 data URL.
 * Tries Google Favicon API first (same source as the live web component, very
 * reliable for .edu.tr domains), then falls back to Clearbit.
 * Returns null silently on any failure.
 *
 * Google returns a 16×16 generic globe for unknown domains — we detect and
 * skip it by checking naturalWidth after drawing onto a canvas.
 *
 * @param {string} domain
 * @returns {Promise<string|null>}
 */
async function fetchLogoDataUrl(domain) {
  if (!domain) return null;

  // ── 1. Google Favicon API (sz=128) ────────────────────────────────────
  try {
    const googleUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    const res = await fetch(googleUrl, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const blob = await res.blob();
      // Detect the generic 16×16 globe by decoding size via an Image element
      const dataUrl = await blobToDataUrl(blob);
      if (dataUrl) {
        const valid = await new Promise((resolve) => {
          const img = new Image();
          img.onload  = () => resolve(img.naturalWidth > 16 || img.naturalHeight > 16);
          img.onerror = () => resolve(false);
          img.src = dataUrl;
        });
        if (valid) return dataUrl;
      }
    }
  } catch { /* fall through */ }

  // ── 2. Clearbit fallback ───────────────────────────────────────────────
  try {
    const res = await fetch(`https://logo.clearbit.com/${domain}?size=64`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const blob = await res.blob();
      return await blobToDataUrl(blob);
    }
  } catch { /* ignore */ }

  return null;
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
 * Exports programs to a PDF where each program is rendered as a visual card
 * matching the on-screen ProgramCard grid design.
 *
 * Layout per card (A4 landscape, 297 × 210 mm, margin 10 mm):
 *   Total usable width  = 277 mm
 *   Left column width   = 65 mm  (title, language, badge, location)
 *   Middle column width = 72 mm  (logo + university name + website)
 *   Right column width  = 140 mm (faculty/degree/years + pricing)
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
  const PAGE_W = 297;
  const PAGE_H = 210;
  const MARGIN = 10;
  const USABLE_W = PAGE_W - MARGIN * 2;

  const COL_L = 65;   // left column
  const COL_M = 72;   // middle column
  const COL_R = USABLE_W - COL_L - COL_M; // right column ≈ 140 mm

  const CARD_PAD = 3;        // internal padding inside card
  const CARD_MIN_H = 36;     // minimum card height mm
  const CARD_RADIUS = 3;
  const CARD_GAP = 3;        // vertical gap between cards

  // Colours (R, G, B)
  const C_ROSE    = [225, 29,  72];
  const C_SLATE9  = [15,  23,  42];
  const C_SLATE7  = [51,  65,  85];
  const C_SLATE5  = [100, 116, 139];
  const C_SLATE2  = [226, 232, 240];
  const C_WHITE   = [255, 255, 255];
  const C_AMBER50 = [255, 251, 235];
  const C_AMBER2  = [253, 230, 138];
  const C_ROSE50  = [255, 241, 242];

  // ── Pre-fetch logos ────────────────────────────────────────────────────
  // Key the cache by institution_id (number) so we don't fetch the same logo
  // multiple times and so we can look it up cheaply inside the card loop.
  const idDomainMap = new Map(); // institution_id → domain string
  for (const p of programs) {
    const id = p.institution_id;
    if (id != null && !idDomainMap.has(id)) {
      // Prefer the curated DOMAIN_BY_ID map; fall back to the official_website field.
      const domain = DOMAIN_BY_ID[id] ?? extractDomain(p.official_website);
      idDomainMap.set(id, domain ?? null);
    }
  }

  // logoCache: institution_id → base64 data URL | null
  const logoCache = new Map();
  await Promise.all(
    Array.from(idDomainMap.entries()).map(async ([id, domain]) => {
      const logo = await fetchLogoDataUrl(domain);
      logoCache.set(id, logo);
    })
  );

  // ── Create PDF ─────────────────────────────────────────────────────────
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // ── Cover / header page ───────────────────────────────────────────────
  // Top accent bar
  doc.setFillColor(...C_ROSE);
  doc.rect(0, 0, PAGE_W, 12, 'F');

  doc.setFont(undefined, 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...C_WHITE);
  doc.text('Programs Export', MARGIN, 8.5);

  doc.setFont(undefined, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...C_SLATE5);
  const headerMeta = `Generated ${new Date().toLocaleString()} — ${programs.length} record${programs.length !== 1 ? 's' : ''}`;
  doc.text(headerMeta, MARGIN, 18);

  // User info
  let headerEndY = 22;
  if (userName || userPhone || userEmail) {
    doc.setFontSize(8);
    doc.setTextColor(...C_SLATE7);
    let uy = 23;
    if (userName)  { doc.setFont(undefined, 'bold');   doc.text(`Name:  ${sanitizeText(userName)}`,  MARGIN, uy); doc.setFont(undefined, 'normal'); uy += 4.5; }
    if (userPhone) { doc.text(`Phone: ${sanitizeText(userPhone)}`, MARGIN, uy); uy += 4.5; }
    if (userEmail) { doc.text(`Email: ${sanitizeText(userEmail)}`, MARGIN, uy); uy += 4.5; }
    headerEndY = uy + 2;
  }

  // Divider
  doc.setDrawColor(...C_SLATE2);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, headerEndY, PAGE_W - MARGIN, headerEndY);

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
    // Right col rows: faculty, degree, years, deposit, langfee, divider, term, (cash)
    let rightRows = 3; // faculty, degree, years always
    if (depFee)   rightRows++;
    if (langFee)  rightRows++;
    rightRows++;           // divider + term row
    if (cashFees && cashFees !== '0') rightRows += 1.5; // cash box taller

    const cardH = Math.max(CARD_MIN_H, CARD_PAD * 2 + rightRows * 3.8 + 4);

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
    const logoSz = 12;
    const logoX  = mCentX - logoSz / 2;
    const logoY  = cy + CARD_PAD + 2;

    const logo = logoCache.get(p.institution_id);
    if (logo) {
      // white rounded square behind logo
      doc.setFillColor(...C_WHITE);
      doc.setDrawColor(...C_SLATE2);
      doc.setLineWidth(0.2);
      roundedRect(doc, logoX - 1, logoY - 1, logoSz + 2, logoSz + 2, 1.5, 'FD');
      try {
        doc.addImage(logo, 'PNG', logoX, logoY, logoSz, logoSz);
      } catch { /* ignore */ }
    } else {
      // Initials badge fallback
      const initials = p.institution
        ? p.institution.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
        : 'UN';
      doc.setFillColor(...C_ROSE);
      roundedRect(doc, logoX, logoY, logoSz, logoSz, 1.5, 'F');
      doc.setFont(undefined, 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...C_WHITE);
      doc.text(initials, mCentX, logoY + logoSz / 2 + 2.5, { align: 'center' });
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
    const rowH = 3.8;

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

  // ── Page numbers ──────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(...C_SLATE5);
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN, PAGE_H - 4, { align: 'right' });
  }

  doc.save(`${filename}.pdf`);
}
