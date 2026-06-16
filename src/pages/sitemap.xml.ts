// src/pages/sitemap.xml.ts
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

function urlEntry(loc: string, lastmod: string, changefreq: string, priority: string): string {
  return (
    `  <url>\n` +
    `    <loc>${esc(loc)}</loc>\n` +
    `    <lastmod>${lastmod}</lastmod>\n` +
    `    <changefreq>${changefreq}</changefreq>\n` +
    `    <priority>${priority}</priority>\n` +
    `  </url>`
  );
}

// يُبنى مرة واحدة وقت git push — لا استدعاء Supabase عند زيارة Googlebot
export async function getStaticPaths() {
  return [{ params: {} }];
}

export async function GET(): Promise<Response> {
  const today = toDate();
  const supabase = getSupabaseAdmin();

  // Static pages
  const staticEntries = [
    urlEntry(`${SITE}/`,               today, 'daily',   '1.0'),
    urlEntry(`${SITE}/about`,          today, 'monthly', '0.6'),
    urlEntry(`${SITE}/contact`,        today, 'monthly', '0.5'),
    urlEntry(`${SITE}/privacy-policy`, today, 'yearly',  '0.3'),
    urlEntry(`${SITE}/terms`,          today, 'yearly',  '0.3'),
  ];

  // Category pages
  const categoryEntries = Object.entries(CATEGORY_SLUG_MAP).map(([, slug]) =>
    urlEntry(`${SITE}/category/${slug}`, today, 'daily', '0.9')
  );

  // Articles
  let articleEntries: string[] = [];
  try {
    const { data: articles, error } = await supabase
      .from('posts')
      .select('slug, created_at, sitemap_priority, sitemap_changefreq')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[sitemap] error:', error.message);
    } else {
      articleEntries = (articles ?? []).map((a) =>
        urlEntry(
          `${SITE}/${a.slug}`,
          toDate(a.created_at),
          a.sitemap_changefreq ?? 'weekly',
          String(a.sitemap_priority ?? 0.8),
        )
      );
    }
  } catch (err: any) {
    console.error('[sitemap] catch:', err?.message);
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...staticEntries, ...categoryEntries, ...articleEntries].join('\n') +
    `\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}