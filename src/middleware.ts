/**
 * SolidTrader Middleware
 * 1. URL Normalization (301 redirects)
 * 2. Admin + API auth enforcement via Supabase session
 * 3. Security & cache headers
 * 4. 404 → 301 catch-all redirect (preserves domain authority)
 */
import { createSupabaseServer } from './lib/supabase';

// Matches any path that looks like a file (has a dotted extension).
// Covers public/ assets, /_astro/ bundles, robots.txt, sitemap.xml, rss.xml, etc.
const STATIC_ASSET_RE = /\.[a-z0-9]{1,10}$/i;

export const onRequest = async (context: any, next: any) => {
  const { pathname } = context.url;

  // ── 1. URL Normalization ──────────────────────────────────────────────────
  if (pathname.startsWith('/post/') || pathname.startsWith('/posts/')) {
    const cleanPath = pathname.replace(/^\/(post|posts)/, '');
    return context.redirect(cleanPath || '/', 301);
  }

  // ── 2. Auth Guard ─────────────────────────────────────────────────────────
  const isAdminRoute   = pathname.startsWith('/admin');
  const isLoginPage    = pathname === '/admin/login';
  const isApiMutation  = pathname.startsWith('/api/posts') &&
                         context.request.method !== 'GET';

  if ((isAdminRoute && !isLoginPage) || isApiMutation) {
    const cookieHeaders = new Headers();
    const supabase = createSupabaseServer(context.request, cookieHeaders);

    // getUser() verifies the JWT server-side (more secure than getSession())
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      if (isApiMutation) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const loginUrl = new URL('/admin/login', context.url);
      loginUrl.searchParams.set('next', pathname);
      return context.redirect(loginUrl.toString(), 302);
    }

    // Forward any token-refresh Set-Cookie headers
    const response = await next();
    cookieHeaders.forEach((value, key) => response.headers.append(key, value));

    applySecurityHeaders(response, pathname);
    return response;
  }

  // ── 3. Non-protected routes ───────────────────────────────────────────────
  const response = await next();

  // ── 4. 404 → 301 catch-all (authority preservation) ──────────────────────
  // Redirect unknown public URLs to the homepage so Google transfers link
  // equity from any old/deleted paths instead of hitting dead ends.
  // Excluded: API endpoints (should keep their own status codes) and anything
  // that looks like a static file (robots.txt, sitemap.xml, images, etc.).
  if (
    response.status === 404 &&
    !pathname.startsWith('/api/') &&
    !STATIC_ASSET_RE.test(pathname)
  ) {
    return new Response(null, {
      status: 301,
      headers: { Location: '/' },
    });
  }

  applySecurityHeaders(response, pathname);
  return response;
};

function applySecurityHeaders(response: Response, pathname: string) {
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (!pathname.includes('.')) {
    if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) {
      // Admin and API routes must never be cached — they show session-specific data.
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    } else {
      // Public article/category pages: Vercel's CDN serves from edge for 2 minutes,
      // then revalidates in the background (stale-while-revalidate). This eliminates
      // the per-visitor Supabase round-trip for repeated hits on popular pages while
      // keeping freshness lag under ~5 minutes after a publish.
      response.headers.set('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    }
  } else if (/\.(woff2?|ttf|otf|eot|svg|png|jpg|jpeg|gif|webp|avif)$/.test(pathname)) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  }

  response.headers.set('Server', 'SolidTrader/2.0');
}
