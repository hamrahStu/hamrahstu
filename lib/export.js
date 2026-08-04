/**
 * lib/export.js
 *
 * Client-side export utilities for programs data.
 * Exports to Excel (.xlsx) and PDF using jsPDF + jspdf-autotable.
 */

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
    'Deposit Fee': program.deposit_amount ? `${program.deposit_amount} ${currency}`.trim() : '',
    'Deposit Info': program.deposit_info ?? '',
    'Prep School Fee': program.foundation_fee ? `${program.foundation_fee} ${currency}`.trim() : '',
    'Prep School Info': program.foundation_info ?? '',
    Website: program.official_website ?? '',
    Remarks: program.remarks ?? '',
  };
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
 */
export async function exportToPDF(programs, filename = 'programs') {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const COLUMNS = [
    'University', 'Program', 'Faculty', 'Degree', 'Language',
    'Study Period', 'Country', 'City', 'Currency',
    'Discounted Tuition', 'Cash Fees', 'Deposit Fee', 'Prep School Fee', 'Website',
  ];

  const rows = programs.map((p) => {
    const flat = flattenProgram(p);
    return COLUMNS.map((c) => flat[c] ?? '');
  });

  // Title
  doc.setFontSize(14);
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text('Programs Export', 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Generated ${new Date().toLocaleString()} — ${programs.length} records`, 14, 21);

  autoTable(doc, {
    head: [COLUMNS],
    body: rows,
    startY: 26,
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
  });

  doc.save(`${filename}.pdf`);
}
