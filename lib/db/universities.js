/**
 * lib/db/universities.js
 *
 * Database query functions for the universities table.
 * Server-only — never import in Client Components.
 */

import { cache } from 'react';
import { createSupabaseServerClient } from '../supabase/server';

/**
 * Fetches a single university by its universityId (not the surrogate `id`).
 *
 * @param {number|string} universityId - The universityId field value
 * @returns {{ data: Object|null, error: string|null }}
 */
export const getUniversityById = cache(async function getUniversityById(universityId) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('universities')
    .select('*')
    .eq('university_id', Number(universityId))
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // Row not found
      return { data: null, error: 'University not found.' };
    }
    console.error('[getUniversityById] Supabase error:', error.message);
    return { data: null, error: error.message };
  }

  return { data, error: null };
});

/**
 * Fetches all universities (for listing purposes, minimal fields).
 *
 * @returns {{ data: Array, error: string|null }}
 */
export async function getAllUniversities() {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('universities')
    .select('university_id, name, country, city, website')
    .order('name');

  if (error) {
    console.error('[getAllUniversities] Supabase error:', error.message);
    return { data: [], error: error.message };
  }

  return { data: data ?? [], error: null };
}
