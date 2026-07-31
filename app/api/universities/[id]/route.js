/**
 * app/api/universities/[id]/route.js
 *
 * Route Handler: GET /api/universities/:id
 * Returns university details for the modal.
 * Requires authentication (enforced by middleware).
 *
 * Caching:
 * - Browser / CDN: public, max-age=300 (5 min), stale-while-revalidate=3600 (1 hr)
 *   University data changes rarely; this eliminates repeat Supabase round-trips.
 */

import { NextResponse } from 'next/server';
import { getUniversityById } from '../../../../lib/db/universities';

export async function GET(request, { params }) {
  const { id } = await params;

  if (!id || isNaN(Number(id))) {
    return NextResponse.json({ error: 'Invalid university ID' }, { status: 400 });
  }

  const { data, error } = await getUniversityById(id);

  if (error) {
    return NextResponse.json({ error }, { status: 404 });
  }

  return NextResponse.json(
    { data },
    {
      headers: {
        // Serve from browser / CDN cache for 5 min; revalidate in background for up to 1 hr
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      },
    }
  );
}
