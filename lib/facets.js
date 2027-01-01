/**
 * Linked ("faceted") filter options: each dropdown only offers values that
 * still return results given the search text and every OTHER dropdown.
 * A dropdown ignores its own selection, so several values can be picked in it.
 */

/** URL filter key, database column, options key */
export const FACETS = [
  ['university', 'institution', 'universities'],
  ['faculty', 'academic_unit', 'faculties'],
  ['program', 'title', 'programs'],
  ['degree', 'qualification', 'degrees'],
  ['language', 'instruction_language', 'languages'],
  ['country', 'country', 'countries'],
  ['city', 'city', 'cities'],
  ['studyPeriod', 'study_period', 'studyPeriods'],
  ['currency', 'currency_code', 'currencies'],
];

/**
 * @param {Array<Array<string>>} rows - one array per program, in FACETS order
 * @param {Object} filters - URL params: comma-separated selections and `search`
 */
export function buildFilterOptions(rows, filters = {}) {
  const selected = FACETS.map(([key]) =>
    String(filters[key] ?? '').split(',').map((v) => v.trim()).filter(Boolean)
  );
  const wanted = selected.map((values) => (values.length ? new Set(values) : null));
  const search = String(filters.search ?? '').toLowerCase();

  // Selected values stay listed even if another filter now excludes them
  const found = selected.map((values) => new Set(values));
  const titleAt = FACETS.findIndex(([, column]) => column === 'title');
  const universityAt = FACETS.findIndex(([, column]) => column === 'institution');

  for (const row of rows) {
    if (search && !`${row[titleAt]}\n${row[universityAt]}`.toLowerCase().includes(search)) continue;

    // A row that fails exactly one filter still counts for that filter's list
    let failed = -1;
    let failures = 0;
    for (let i = 0; i < wanted.length && failures < 2; i++) {
      if (wanted[i] && !wanted[i].has(row[i])) {
        failed = i;
        failures++;
      }
    }

    if (failures === 0) row.forEach((value, i) => value && found[i].add(value));
    else if (failures === 1 && row[failed]) found[failed].add(row[failed]);
  }

  return Object.fromEntries(
    FACETS.map(([, , name], i) => [
      name,
      [...found[i]].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })),
    ])
  );
}
