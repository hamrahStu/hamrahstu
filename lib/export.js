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
 * Fetches a university logo as a base64 data URL from Clearbit.
 * Returns null silently on any failure.
 *
 * @param {string} domain
 * @returns {Promise<string|null>}
 */
async function fetchLogoDataUrl(domain) {
  if (!domain) return null;
  try {
    const res = await fetch(`https://logo.clearbit.com/${domain}?size=48`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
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
 * Exports programs to a PDF file and triggers a download.
 *
 * @param {Array} programs - Array of program objects
 * @param {string} [filename] - Output filename without extension
 * @param {string} [userEmail] - Email of the currently logged-in user
 * @param {string} [userName] - Full name of the currently logged-in user
 * @param {string} [userPhone] - Phone number of the currently logged-in user
 */
export async function exportToPDF(programs, filename = 'programs', userEmail = '', userName = '', userPhone = '') {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Columns — Website removed
  const COLUMNS = [
    'University', 'Program', 'Faculty', 'Degree', 'Language',
    'Study Period', 'Country', 'City', 'Currency',
    'Discounted Tuition', 'Cash Fees', 'Deposit Fee for Visa', 'Language Course Fee',
  ];

  // Sanitize all cell values to handle Turkish characters
  const rows = programs.map((p) => {
    const flat = flattenProgram(p);
    return COLUMNS.map((c) => sanitizeText(flat[c] ?? ''));
  });

  // ── Header ─────────────────────────────────────────────────────────────
  // Title
  doc.setFontSize(14);
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text('Programs Export', 14, 15);

  // Date + record count
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Generated ${new Date().toLocaleString()} — ${programs.length} records`, 14, 21);

  // User info block (name, phone, email)
  let tableStartY = 26;
  if (userEmail || userName || userPhone) {
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105); // slate-600

    let currentY = 27;

    if (userName) {
      doc.setFont(undefined, 'bold');
      doc.text(`Name: ${userName}`, 14, currentY);
      doc.setFont(undefined, 'normal');
      currentY += 5;
    }

    if (userPhone) {
      doc.text(`Phone: ${userPhone}`, 14, currentY);
      currentY += 5;
    }

    if (userEmail) {
      doc.text(`Email: ${userEmail}`, 14, currentY);
      currentY += 5;
    }

    tableStartY = currentY + 2;
  }

  // ── Collect unique institution→website mapping for logos ───────────────
  const institutionWebsiteMap = new Map();
  for (const p of programs) {
    if (p.institution && !institutionWebsiteMap.has(p.institution)) {
      institutionWebsiteMap.set(p.institution, p.official_website ?? '');
    }
  }

  // Pre-fetch logos for all unique institutions in parallel (best-effort)
  const logoCache = new Map(); // institution name → base64 data URL | null
  await Promise.all(
    Array.from(institutionWebsiteMap.entries()).map(async ([name, website]) => {
      const domain = extractDomain(website);
      const logo = await fetchLogoDataUrl(domain);
      logoCache.set(name, logo);
    })
  );

  // ── Table ──────────────────────────────────────────────────────────────
  // Track which institutions we've already drawn a logo for
  const logosDrawn = new Set();

  autoTable(doc, {
    head: [COLUMNS],
    body: rows,
    startY: tableStartY,
    styles: {
      fontSize: 7,
      cellPadding: 1.5,
      overflow: 'linebreak',
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [225, 29, 72],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7,
    },
    alternateRowStyles: { fillColor: [255, 241, 242] },
    columnStyles: {
      0: { cellWidth: 28 }, // University
      1: { cellWidth: 28 }, // Program
      2: { cellWidth: 22 }, // Faculty
    },
    margin: { left: 10, right: 10 },

    // Draw university logo in the University cell on first occurrence
    didDrawCell(data) {
      if (data.section !== 'body' || data.column.index !== 0) return;

      const program = programs[data.row.index];
      if (!program) return;

      const institutionName = program.institution;
      if (!institutionName || logosDrawn.has(institutionName)) return;

      const logo = logoCache.get(institutionName);
      if (!logo) return;

      // Draw a small logo in the top-right corner of the university cell
      const logoSize = 6; // mm
      const x = data.cell.x + data.cell.width - logoSize - 1;
      const y = data.cell.y + (data.cell.height - logoSize) / 2;

      try {
        doc.addImage(logo, 'PNG', x, y, logoSize, logoSize);
        logosDrawn.add(institutionName);
      } catch {
        // Ignore image errors silently
      }
    },
  });

  doc.save(`${filename}.pdf`);
}
