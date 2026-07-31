/**
 * app/api/heartbeat/route.js
 *
 * Route Handler: GET /api/heartbeat
 * Updates the last_ping timestamp in the heartbeat table.
 * Called by GitHub Actions on a schedule.
 *
 * Protected by a shared secret to prevent abuse.
 */

import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '../../../lib/supabase/server';

export async function GET(request) {
  // Validate the secret token
  const token = request.nextUrl.searchParams.get('token');
  const expected = process.env.HEARTBEAT_SECRET;

  if (!expected || token !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createSupabaseAdminClient();

  // Update the single heartbeat row
  const { error } = await supabase
    .from('heartbeat')
    .update({ last_ping: new Date().toISOString() })
    .eq('id', 1);

  if (error) {
    console.error('[heartbeat] Supabase error:', error.message);
    return NextResponse.json({ error: 'Failed to update heartbeat' }, { status: 500 });
  }

  return NextResponse.json({
    status: 'ok',
    pinged_at: new Date().toISOString(),
  });
}
