/**
 * lib/db/programs.js
 *
 * All database query functions for the programs table.
 * These are server-only functions — never import in Client Components.
 */

import { unstable_cache } from 'next/cache';
import { createSupabaseServerClient, createSupabaseAnonClient } from '../supabase/server';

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
 * Internal implementation — fetches distinct filter values from the DB.
 * Not exported directly; use the cached `getFilterOptions` below.
 */
async function _getFilterOptions() {
  // Use the cookie-free anon client — filter options are public data and
  // this function runs inside unstable_cache where cookies() is forbidden.
  const supabase = createSupabaseAnonClient();

  try {
    const { data, error } = await supabase.rpc('get_filter_options');

    if (!error && data) {
      return {
        universities: Array.isArray(data.universities) ? data.universities : [],
        faculties: Array.isArray(data.faculties) ? data.faculties : [],
        programs: Array.isArray(data.programs) ? data.programs : [],
        degrees: Array.isArray(data.degrees) ? data.degrees : [],
        languages: Array.isArray(data.languages) ? data.languages : [],
        cities: Array.isArray(data.cities) ? data.cities : [],
        countries: Array.isArray(data.countries) ? data.countries : [],
        studyPeriods: Array.isArray(data.studyPeriods) ? data.studyPeriods : [],
        currencies: Array.isArray(data.currencies) ? data.currencies : [],
      };
    }

    if (error) {
      console.warn('[getFilterOptions] RPC failed, using fallback queries:', error.message);
    }
  } catch (err) {
    console.warn('[getFilterOptions] RPC call threw error, using fallback queries:', err);
  }

  // Fallback if RPC is unavailable
  const [
    universities,
    faculties,
    programs,
    degrees,
    languages,
    cities,
    countries,
    studyPeriods,
    currencies,
  ] = await Promise.all([
    supabase.from('programs').select('institution').range(0, 5000),
    supabase.from('programs').select('academic_unit').range(0, 5000),
    supabase.from('programs').select('title').range(0, 5000),
    supabase.from('programs').select('qualification').range(0, 5000),
    supabase.from('programs').select('instruction_language').range(0, 5000),
    supabase.from('programs').select('city').range(0, 5000),
    supabase.from('programs').select('country').range(0, 5000),
    supabase.from('programs').select('study_period').range(0, 5000),
    supabase.from('programs').select('currency_code').range(0, 5000),
  ]);

  function unique(rows, key) {
    return [...new Set((rows.data ?? []).map((r) => r[key]).filter(Boolean))].sort();
  }

  return {
    universities: unique(universities, 'institution'),
    faculties: unique(faculties, 'academic_unit'),
    programs: unique(programs, 'title'),
    degrees: unique(degrees, 'qualification'),
    languages: unique(languages, 'instruction_language'),
    cities: unique(cities, 'city'),
    countries: unique(countries, 'country'),
    studyPeriods: unique(studyPeriods, 'study_period'),
    currencies: unique(currencies, 'currency_code'),
  };
}

/**
 * Fetches distinct values for all filter dropdowns across ALL database records.
 * Uses the PostgreSQL RPC function `get_filter_options()` for high performance.
 *
 * Results are cached server-side for 5 minutes (revalidate: 300) to avoid
 * a DB round-trip on every page navigation.
 *
 * @returns {Object} - { universities, faculties, programs, degrees, languages, cities, countries, studyPeriods, currencies }
 */
export const getFilterOptions = unstable_cache(
  _getFilterOptions,
  ['filter-options'],
  { revalidate: 300, tags: ['filter-options'] }
);

