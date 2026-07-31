/**
 * app/api/universities/[id]/route.js
 *
 * Route Handler: GET /api/universities/:id
 * Returns university details for the modal.
 * Requires authentication (enforced by middleware).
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

  return NextResponse.json({ data });
}
