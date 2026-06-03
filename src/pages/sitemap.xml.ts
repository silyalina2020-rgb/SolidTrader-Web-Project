export const prerender = true;

import { getSupabaseAdmin } from '../lib/supabase';
import { CATEGORY_SLUG_MAP } from '../data/articles';

const SITE = 'https://www.solidtrader.biz';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function toDate(iso?: string | null): string {
  return (iso ?? new Date().toISOString()).split('T')[0];
}

function urlEntry(
  loc: string,
  lastmod: string,
  changefreq: string,
  priority: string,
): string {
  return (
    `  <url>\n` +
    `    <loc>${esc(loc)}</loc>\n` +
    `    <lastmod>${lastmod}</lastmod>\n` +
    `    <changefreq>${changefreq}</changefreq>\n` +
    `    <priority>${priority}</priority>\n` +
    `  </url>`
  );
}

export async function GET(): Promise<Response> {
  const today = toDate();

  // ── 1. Static pages ───────────────────────────────────────────────────────
  const staticEntries: string[] = [
    urlEntry(`${SITE}/`,               today, 'daily',   '1.0'),
    urlEntry(`${SITE}/about`,          today, 'monthly', '0.6'),
    urlEntry(`${SITE}/contact`,        today, 'monthly', '0.5'),
    urlEntry(`${SITE}/privacy-policy`, today, 'yearly',  '0.3'),
    urlEntry(`${SITE}/terms`,          today, 'yearly',  '0.3'),
  ];

  // ── 2. Category hub pages ─────────────────────────────────────────────────
  // These are the main landing hubs Google should treat as top-level sections.
  // Priority 0.9 (just below homepage) signals they are primary entry points.
  // lastmod is seeded from the most-recently-published article in each category
  // so Google knows the hub has fresh content and re-crawls it.
  let categoryEntries: string[] = [];
  let articleEntries:  string[] = [];

  try {
    const supabase = getSupabaseAdmin();

    // Fetch latest article date per category in one query
    const { data: catData } = await supabase
      .from('posts')
      .select('category, created_at')
      .in('category', Object.keys(CATEGORY_SLUG_MAP))
      .order('created_at', { ascending: false })
      .limit(20);

    // Build a map: category → most recent article date
    const latestPerCat = new Map<string, string>();
    for (const row of catData ?? []) {
      if (row.category && !latestPerCat.has(row.category)) {
        latestPerCat.set(row.category, toDate(row.created_at));
      }
    }

    // Emit one <url> per primary category
    for (const [name, slug] of Object.entries(CATEGORY_SLUG_MAP)) {
      categoryEntries.push(
        urlEntry(
          `${SITE}/category/${slug}`,
          latestPerCat.get(name) ?? today,
          'daily',
          '0.9',
        ),
      );
    }

    // ── 3. Individual article pages ──────────────────────────────────────────
    const { data: articles, error } = await supabase
      .from('posts')
      .select('slug, created_at, sitemap_priority, sitemap_changefreq')
      .order('created_at', { ascending: false })
      .limit(50000);

    if (error) {
      console.error('[sitemap] Supabase article fetch error:', error.message);
    } else {
      // Use created_at as lastmod — add an updated_at column to posts table
      // later and switch to: toDate(a.updated_at ?? a.created_at)
      articleEntries = (articles ?? []).map((a) =>
        urlEntry(
          `${SITE}/${a.slug}`,
          toDate(a.created_at),
          a.sitemap_changefreq ?? 'weekly',
          String(a.sitemap_priority ?? 0.8),
        ),
      );
    }
  } catch (err: any) {
    console.error('[sitemap] Unexpected error:', err?.message);
  }

  // ── 4. Assemble XML ───────────────────────────────────────────────────────
  // Order: homepage → category hubs → articles (highest → lowest priority)
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...staticEntries, ...categoryEntries, ...articleEntries].join('\n') +
    `\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      // 15-minute cache: Googlebot sees new articles and category updates quickly
      // without hammering Supabase on every crawl request.
      'Cache-Control': 'public, max-age=900',
    },
  });
}
