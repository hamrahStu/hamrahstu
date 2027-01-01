/**
 * lib/db/programs.js
 *
 * All database query functions for the programs table.
 * These are server-only functions — never import in Client Components.
 */

import { unstable_cache } from 'next/cache';
import { createSupabaseServerClient, createSupabaseAnonClient } from '../supabase/server';
import { FACETS, buildFilterOptions } from '../facets';

/**
 * Fetches a paginated, filtered, sorted list of programs from PostgreSQL.
 *
 * All filtering happens in the database — nothing is downloaded to the browser.
 *
 * @param {Object} params
 * @param {string} [params.search]         - Full-text search on title + institution
 * @param {string} [params.university]     - Filter by institution name (exact)
 * @param {string} [params.faculty]        - Filter by academic_unit (exact)
 * @param {string} [params.program]        - Filter by title (exact)
 * @param {string} [params.degree]         - Filter by qualification (exact)
 * @param {string} [params.language]       - Filter by instruction_language (exact)
 * @param {string} [params.city]           - Filter by city (exact)
 * @param {string} [params.country]        - Filter by country (exact)
 * @param {boolean} [params.scholarship]   - If true, only programs with discount
 * @param {number} [params.page]           - 1-based page number (default: 1)
 * @param {number} [params.pageSize]       - Rows per page (default: 50)
 * @param {string} [params.sortBy]         - Column to sort by (default: 'institution')
 * @param {string} [params.sortDir]        - 'asc' or 'desc' (default: 'asc')
 *
 * @returns {{ data: Array, count: number, error: string|null }}
 */
export async function getPrograms({
  search = '',
  university = '',
  faculty = '',
  program = '',
  degree = '',
  language = '',
  city = '',
  country = '',
  studyPeriod = '',
  currency = '',
  page = 1,
  pageSize = 50,
  sortBy = 'institution',
  sortDir = 'asc',
} = {}) {
  const supabase = await createSupabaseServerClient();

  // Allowed sort columns (whitelist to prevent SQL injection)
  const ALLOWED_SORT_COLS = [
    'institution',
    'title',
    'academic_unit',
    'qualification',
    'instruction_language',
    'study_period',
    'country',
    'city',
    'campus_name',
    'location',
    'currency_code',
    'deposit_amount',
    'foundation_fee',
  ];
  const safeSortBy = ALLOWED_SORT_COLS.includes(sortBy) ? sortBy : 'institution';
  const safeSortDir = sortDir === 'desc';

  // Calculate pagination range
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('programs')
    .select(
      `
      id,
      program_id,
      title,
      qualification,
      academic_unit,
      instruction_language,
      study_period,
      institution_id,
      institution,
      official_website,
      country,
      city,
      campus_name,
      location,
      currency_code,
      deposit_amount,
      deposit_info,
      foundation_fee,
      foundation_info,
      remarks,
      pricing
    `,
      { count: 'exact' }
    )
    .order(safeSortBy, { ascending: !safeSortDir })
    .range(from, to);

  // Helper: apply eq or in depending on whether the value is multi-select (comma-separated)
  function applyFilter(q, col, val) {
    if (!val) return q;
    const parts = val.split(',').map((v) => v.trim()).filter(Boolean);
    if (parts.length === 0) return q;
    if (parts.length === 1) return q.eq(col, parts[0]);
    return q.in(col, parts);
  }

  // Apply filters
  query = applyFilter(query, 'institution', university);
  query = applyFilter(query, 'academic_unit', faculty);
  query = applyFilter(query, 'title', program);
  query = applyFilter(query, 'qualification', degree);
  query = applyFilter(query, 'instruction_language', language);
  query = applyFilter(query, 'city', city);
  query = applyFilter(query, 'country', country);
  query = applyFilter(query, 'study_period', studyPeriod);
  query = applyFilter(query, 'currency_code', currency);

  // Full-text search across title and institution using ilike
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,institution.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    console.error('[getPrograms] Supabase error:', error.message);
    return { data: [], count: 0, error: error.message };
  }

  return { data: data ?? [], count: count ?? 0, error: null };
}

/**
 * Loads the filterable columns of every program, as compact arrays in FACETS
 * order. Throws on error so a failed load is never cached.
 */
async function _getFilterIndex() {
  // Cookie-free client: this runs inside unstable_cache where cookies() is forbidden.
  const supabase = createSupabaseAnonClient();
  const columns = FACETS.map(([, column]) => column);
  const PAGE = 1000; // Supabase returns at most 1000 rows per request

  const fetchPage = async (index, options) => {
    const { data, error, count } = await supabase
      .from('programs')
      .select(columns.join(','), options)
      .order('id')
      .range(index * PAGE, (index + 1) * PAGE - 1);
    if (error) throw new Error(error.message);
    return { data, count };
  };

  // The first request also returns the total, so the rest can run in parallel
  const first = await fetchPage(0, { count: 'exact' });
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, Math.ceil(first.count / PAGE) - 1) }, (_, i) => fetchPage(i + 1))
  );

  return [first, ...rest].flatMap(({ data }) =>
    data.map((r) => columns.map((column) => r[column] ?? ''))
  );
}

/** Cached for 5 minutes, so changing a filter doesn't reload the whole table. */
const getFilterIndex = unstable_cache(_getFilterIndex, ['filter-index'], {
  revalidate: 300,
  tags: ['filter-options'],
});

/**
 * Dropdown options that match the current search and filter selections.
 *
 * @param {Object} filters - URL search params
 * @returns {Object} - { universities, faculties, programs, degrees, languages, cities, countries, studyPeriods, currencies }
 */
export async function getFilterOptions(filters) {
  try {
    return buildFilterOptions(await getFilterIndex(), filters);
  } catch (err) {
    console.error('[getFilterOptions]', err.message);
    return buildFilterOptions([], filters);
  }
}
