/**
 * app/api/favicon/route.js
 *
 * Server-side favicon proxy for the PDF export.
 *
 * Why this exists:
 *   - Browser fetch() is subject to CORS. Many university websites (.edu.tr)
 *     do not send CORS headers, so a client-side fetch returns an opaque
 *     response that cannot be drawn onto a <canvas>.
 *   - Next.js API routes run on the server, which has no same-origin policy.
 *     We fetch here and stream the response back to the browser as a
 *     same-origin response, so the client can draw it on canvas without
 *     a security-origin taint error.
 *
 * Usage:
 *   GET /api/favicon?domain=altinbas.edu.tr
 *
 * Returns:
 *   200 image/*  — favicon bytes
 *   404          — no favicon found for this domain
 */

/** Minimum byte size of a real favicon vs Google's generic 16x16 globe (~420 B) */
const MIN_REAL_FAVICON_BYTES = 300;

/** Ordered list of URLs to try for a given domain. */
function candidateUrls(domain) {
  return [
    `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
    `https://logo.clearbit.com/${domain}?size=128`,
    `https://${domain}/favicon.ico`,
    `https://www.${domain}/favicon.ico`,
    `https://${domain}/favicon.png`,
  ];
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const directUrl = searchParams.get('url');
  const domain    = searchParams.get('domain');

  // ── Direct URL mode (?url=https://...) ───────────────────────────────────
  // Used for universities with curated logo URLs (Arel, Özyeğin, Nişantaşı, …).
  // Fetches the given URL directly, bypassing the Google/Clearbit/favicon chain.
  if (directUrl) {
    if (!/^https?:\/\//i.test(directUrl)) {
      return new Response('Invalid URL', { status: 400 });
    }
    try {
      const res = await fetch(directUrl, {
        signal: AbortSignal.timeout(6000),
        next: { revalidate: 86400 },
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HamrahBot/1.0)' },
      });
      if (res.ok) {
        const contentType = res.headers.get('Content-Type') ?? '';
        if (!contentType.includes('text/html')) {
          const buffer = await res.arrayBuffer();
          if (buffer.byteLength >= MIN_REAL_FAVICON_BYTES) {
            return new Response(buffer, {
              status: 200,
              headers: {
                'Content-Type': contentType || 'image/png',
                'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
              },
            });
          }
        }
      }
    } catch { /* fall through to 404 */ }
    return new Response(null, { status: 404 });
  }

  // ── Domain mode (?domain=altinbas.edu.tr) ───────────────────────────────
  if (!domain || !/^[a-z0-9.-]+$/i.test(domain)) {
    return new Response('Missing or invalid domain', { status: 400 });
  }

  for (const url of candidateUrls(domain)) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 86400 },
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HamrahBot/1.0)' },
      });

      if (!res.ok) continue;

      const contentType = res.headers.get('Content-Type') ?? '';
      if (contentType.includes('text/html')) continue;

      const buffer = await res.arrayBuffer();

      // Google's generic 16x16 globe is ~420 B — skip it
      if (buffer.byteLength < MIN_REAL_FAVICON_BYTES) continue;

      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType || 'image/png',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
        },
      });
    } catch {
      // Timeout or network error — try next candidate
    }
  }

  return new Response(null, { status: 404 });
}
