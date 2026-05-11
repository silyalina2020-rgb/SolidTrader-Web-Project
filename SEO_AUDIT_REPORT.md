# SolidTrader — Full Technical SEO Audit Report
**Date:** April 2026

---

## Executive Summary

| Severity | Count |
|---|---|
| 🔴 Critical | 3 |
| 🟠 High | 6 |
| 🟡 Medium | 8 |
| 🟢 Working Correctly | 15 |

---

## 🔴 CRITICAL ISSUES (Fix Immediately)

---

### 1. Sitemap is Disabled — Articles Cannot Be Discovered by Google
**File:** `src/pages/sitemap.xml.js`

**Current code:**
```js
export async function GET() {
  return new Response("Sitemap logic disabled", { status: 200 });
}
```

**Impact:** Google's crawler visits `/sitemap.xml` (referenced in your `robots.txt`) and gets plain text back. Zero articles are submitted to Google Search Console. This is the single biggest SEO blocker on the entire site.

**Fix — Replace the entire file with:**
```js
import { getSupabaseAdmin } from '../lib/supabase';
export const prerender = false;

export async function GET() {
  const supabase = getSupabaseAdmin();
  const { data: posts } = await supabase
    .from('posts')
    .select('slug, created_at, sitemap_priority, sitemap_changefreq');

  const siteUrl = 'https://www.solidtrader.biz';
  const staticPages = [
    { url: `${siteUrl}/`, priority: '1.0', changefreq: 'daily' },
    { url: `${siteUrl}/about`, priority: '0.5', changefreq: 'monthly' },
    { url: `${siteUrl}/contact`, priority: '0.5', changefreq: 'monthly' },
  ];
  const postPages = (posts || []).map(p => ({
    url: `${siteUrl}/${p.slug}`,
    priority: String(p.sitemap_priority || 0.8),
    changefreq: p.sitemap_changefreq || 'daily',
    lastmod: p.created_at?.split('T')[0],
  }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticPages, ...postPages].map(p => `  <url>
    <loc>${p.url}</loc>
    ${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
```

---

### 2. RSS Feed is Disabled — No Google News/Discover Signals
**File:** `src/pages/rss.xml.js`

**Current code:**
```js
export async function GET() {
  return new Response("RSS logic disabled", { status: 200 });
}
```

**Impact:** Google News and Google Discover rely on RSS feeds to identify and categorize news publishers. Your `robots.txt` points to this URL, so Google's RSS bot fetches it and gets plain text — a critical trust signal failure that prevents you from appearing in Discover.

**Fix — Replace the entire file with:**
```js
import { getSupabaseAdmin } from '../lib/supabase';
export const prerender = false;

export async function GET() {
  const supabase = getSupabaseAdmin();
  const { data: posts } = await supabase
    .from('posts')
    .select('title, slug, description, created_at')
    .order('created_at', { ascending: false })
    .limit(20);

  const siteUrl = 'https://www.solidtrader.biz';
  const items = (posts || []).map(p => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <link>${siteUrl}/${p.slug}</link>
      <guid isPermaLink="true">${siteUrl}/${p.slug}</guid>
      <description><![CDATA[${p.description || ''}]]></description>
      <pubDate>${new Date(p.created_at).toUTCString()}</pubDate>
    </item>`).join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>SolidTrader — Crypto &amp; Trading News</title>
    <link>${siteUrl}</link>
    <description>Real-time cryptocurrency news, forex strategies and market analysis.</description>
    <language>en-us</language>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
```

---

### 3. Broken JSON-LD Schema — Invalid Structured Data on Every Page
**File:** `src/components/SEOHead.astro` (lines 57–70)

A **syntax error** was introduced during a recent edit. A stray extra closing `}` brace was inserted inside the `publisher` object, breaking the entire JavaScript object literal. The rendered JSON-LD on every page is malformed.

**Current broken code (approximate):**
```js
"publisher": {
  "@type": "Organization",
  "name": "SolidTrader",
  "logo": {
    "@type": "ImageObject",
    "url": "https://www.solidtrader.biz/logo.png"
    }    // ← this closes "logo"
  },   // ← this should close "publisher"
},   // ← STRAY BRACKET causing syntax error
"url": finalCanonicalUrl,
```

**Impact:** Google's Rich Results Test fails for every single page. No article rich snippets (publish date, author, publisher logo) show in search results. A browser console error is also thrown on every page load.

**Fix — The `schema` const in `SEOHead.astro` should be:**
```js
const schema = {
  "@context": "https://schema.org",
  "@type": "NewsArticle",
  "headline": formattedTitle,
  "image": [image],
  "datePublished": publishedAt || new Date().toISOString(),
  "dateModified": updatedAt || publishedAt || new Date().toISOString(),
  "author": [{
    "@type": "Organization",
    "name": "SolidTrader Staff",
    "url": siteUrl
  }],
  "publisher": {
    "@type": "Organization",
    "name": "SolidTrader",
    "logo": {
      "@type": "ImageObject",
      "url": "https://www.solidtrader.biz/logo.png"
    }
  },
  "url": finalCanonicalUrl,
  "keywords": keywords,
  "articleSection": category
};
```

---

## 🟠 HIGH PRIORITY ISSUES

---

### 4. Article Canonical URLs Point to 404 Pages
**File:** `src/components/SEOHead.astro` (line 37)

```js
// BUG: builds https://solidtrader.biz/crypto-news/bitcoin-slug
// That URL does NOT exist — articles live at /bitcoin-slug directly
const finalCanonicalUrl = canonicalUrl || (category 
  ? `${siteUrl}/${category}/${slug}` 
  : `${siteUrl}/${slug}`);
```

**Impact:** When an article has a `category` set (which most do), the `<link rel="canonical">` points to a URL that returns a 404. Google sees a canonical mismatch and will refuse to properly index these articles.

**Fix:**
```js
// Articles ALWAYS live at /{slug}
const finalCanonicalUrl = canonicalUrl || (slug ? `${siteUrl}/${slug}` : siteUrl);
```

---

### 5. Duplicate H1 on the Homepage
**File:** `src/components/Hero.astro` (line 10)

The Hero component renders `<h1>Master the digital markets</h1>`. However the page's primary SEO headline — the one set in `<title>` — is `"SolidTrader: Your Trusted Source for Real-Time Crypto News..."`. Google should see exactly **one H1 per page** that matches the page title.

**Impact:** Keyword signal is split. Google is unsure whether the page targets "Master the digital markets" or "Real-Time Crypto News."

**Fix:** Change the Hero `<h1>` to `<h2>` — the text is decorative and not the primary SEO target.

---

### 6. Default OG/Social Image (`logo.png`) Returns 404
**File:** `src/components/SEOHead.astro` (line 24), `public/` directory

```js
image = 'https://www.solidtrader.biz/logo.png'  // Default fallback
```

But checking `/public` — the file `logo.png` does NOT exist. Only `favicon.png` is present.

**Impact:** Every article OR page without a custom `og_image` set will show a broken image when shared on Facebook, Twitter, LinkedIn, or WhatsApp.

**Fix options:**
1. Upload a proper `logo.png` (1200×630px recommended) to the `/public` folder, OR
2. Change the fallback to `/favicon.png` temporarily.

---

### 7. `dateModified` Always Equals `datePublished` — No Freshness Signal
**File:** Database schema + `src/pages/api/posts/manage.ts`

The `posts` table has no `updated_at` column. So `updatedAt` passed to SEOHead always falls back to `created_at`. Articles appear to Google as if they were never updated.

**Impact:** Google News ranks fresh content higher. Updated articles get no freshness boost.

**Fix — Run this in Supabase SQL editor:**
```sql
ALTER TABLE public.posts 
ADD COLUMN updated_at timestamp with time zone DEFAULT now();
```
Then in `manage.ts`, add `updated_at: new Date().toISOString()` to the `postData` object for UPDATE operations.

---

### 8. PWA Manifest Icons Missing (404)
**File:** `public/site.webmanifest`

The manifest references:
- `/android-chrome-192x192.png?v=2` — **FILE DOES NOT EXIST**
- `/android-chrome-512x512.png?v=2` — **FILE DOES NOT EXIST**

**Impact:** Chrome reports the site as non-installable as a PWA. Lighthouse PWA category score is 0. Google uses mobile-friendliness and PWA signals as ranking factors.

**Fix:** Generate icon files from your `favicon.png` at [realfavicongenerator.net](https://realfavicongenerator.net) and place them in `/public`.

---

### 9. No `<meta name="twitter:creator">` Tag
**File:** `src/components/SEOHead.astro`

Twitter cards show more engagement when `twitter:creator` is set to the account that owns the content.

**Fix:** Add `<meta name="twitter:creator" content="@SolidTrader" />`.

---

## 🟡 MEDIUM PRIORITY ISSUES

---

### 10. Title Truncation at 60 Characters is Too Aggressive
**File:** `src/components/SEOHead.astro` (line 39)

```js
const formattedTitle = title?.length > 60 ? `${title.substring(0, 57)}...` : title;
```

Google displays up to **60–70 characters** in SERPs. Cutting at 60 chars truncates titles unnecessarily. Your homepage title is 93 characters and gets cut to `"SolidTrader: Your Trusted Source for Real-Time Crypto N..."`.

**Fix:** Remove the JS truncation entirely. The `<title>` tag is never visually rendered in the browser — Google handles its own SERP display truncation.

---

### 11. No `<meta name="author">` on Any Page
**Fix:** Add `<meta name="author" content="SolidTrader Staff" />` to `SEOHead.astro`. It's a minor trust signal used by some aggregators.

---

### 12. No RSS Auto-Discovery Link in `<head>`
**Files:** `src/layouts/BaseLayout.astro`, `src/layouts/MainLayout.astro`

RSS readers and Google use `<link rel="alternate">` in the HTML `<head>` to auto-discover your feed. Without it, the RSS feed is invisible to most tools even when it's working.

**Fix — Add to both layout files inside `<head>`:**
```html
<link rel="alternate" type="application/rss+xml" title="SolidTrader Feed" href="/rss.xml" />
```

---

### 13. `Crawl-delay` in robots.txt Is Ignored by Google
**File:** `public/robots.txt` (lines 13, 22)

```
Crawl-delay: 1
```

Google's documentation explicitly states Googlebot does **not** support `Crawl-delay`. This is dead code for Google. It only affects older bots and has no practical effect.

---

### 14. `RSS:` Line in robots.txt Is Non-Standard
**File:** `public/robots.txt` (line 25)

```
RSS: https://www.solidtrader.biz/rss.xml
```

`RSS:` is not a valid robots.txt directive. Only `Sitemap:` is a recognized extended directive. This line is silently ignored by all crawlers.

**Fix:** Remove this line. Use `<link rel="alternate">` in the HTML `<head>` instead (Issue #12).

---

### 15. Two Layouts Load Different Google Fonts
**Files:** `src/layouts/BaseLayout.astro` (loads Inter) and `src/layouts/MainLayout.astro` (loads Playfair Display + Poppins)

These are two separate font requests from Google Fonts happening on different pages. There's no consolidated font strategy, causing inconsistent visual rendering and extra render-blocking network requests.

---

### 16. No `og:image:width` and `og:image:height` Meta Tags
**File:** `src/components/SEOHead.astro`

Facebook and LinkedIn require explicit image dimensions for correct rich preview rendering.

**Fix:**
```html
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
```

---

### 17. `og:type` is Always `"article"` — Even on Non-Article Pages
**File:** `src/components/SEOHead.astro` (line 83)

The homepage, `/about`, and `/contact` should have `og:type = "website"`, not `"article"`.

**Fix:**
```astro
<meta property="og:type" content={publishedAt ? "article" : "website"} />
```

---

## 🟢 WHAT IS WORKING CORRECTLY

| Feature | File |
|---|---|
| ✅ `<meta name="robots">` per page | `SEOHead.astro` |
| ✅ Noindex on all `/admin/*` routes | `AdminLayout.astro` + meta robots |
| ✅ `<link rel="canonical">` on all pages | `SEOHead.astro` (logic needs fix — Issue #4) |
| ✅ Open Graph: `og:title`, `og:description`, `og:image`, `og:url`, `og:site_name` | `SEOHead.astro` |
| ✅ Twitter Card `summary_large_image` | `SEOHead.astro` |
| ✅ Homepage `prerender = true` (fastest TTFB) | `index.astro` |
| ✅ Google Site Verification meta tag | Both layout files |
| ✅ Breadcrumb JSON-LD in BaseLayout | `BaseLayout.astro` |
| ✅ `/admin` and `/api` blocked in robots.txt | `public/robots.txt` |
| ✅ 404 page uses `noindex` | `404.astro` |
| ✅ Per-post `seo_title` / `meta_description` overrides | `PostEditor.jsx` |
| ✅ Per-post `og_title` / `og_description` / `og_image` | `PostEditor.jsx` |
| ✅ Per-post `robots` tag (noindex per article) | `PostEditor.jsx` |
| ✅ Per-post `schema_type` selection | `PostEditor.jsx` |
| ✅ Per-post custom `json_ld` injection | `PostEditor.jsx` |
| ✅ Per-post `canonical_url` override | `PostEditor.jsx` |
| ✅ `focus_keyword` + `secondary_keywords` in meta | `articles.ts` + `SEOHead.astro` |
| ✅ `sitemap_priority` + `sitemap_changefreq` in DB | DB schema (blocked by Issue #1) |
| ✅ `reading_time` field stored and displayed | DB + article page |
| ✅ Google AdSense script included | `BaseLayout.astro` |
| ✅ `ads.txt` file present | `public/ads.txt` |

---

## Priority Fix Checklist

| # | Issue | Priority | Est. Time |
|---|---|---|---|
| 1 | Re-enable `sitemap.xml` with live DB data | 🔴 Critical | 30 min |
| 2 | Re-enable `rss.xml` with live DB data | 🔴 Critical | 30 min |
| 3 | Fix broken JSON-LD syntax in `SEOHead.astro` | 🔴 Critical | 5 min |
| 4 | Fix canonical URL (remove category prefix) | 🟠 High | 2 min |
| 5 | Change Hero `<h1>` to `<h2>` | 🟠 High | 2 min |
| 6 | Add `logo.png` (1200×630) to `/public` | 🟠 High | 10 min |
| 7 | Add `updated_at` column + update API | 🟠 High | 15 min |
| 8 | Generate + add PWA icon PNGs to `/public` | 🟠 High | 20 min |
| 12 | Add RSS `<link rel="alternate">` in `<head>` | 🟡 Medium | 2 min |
| 14 | Remove invalid `RSS:` from robots.txt | 🟡 Medium | 1 min |
| 16 | Add `og:image:width/height` tags | 🟡 Medium | 2 min |
| 17 | Fix `og:type` for non-article pages | 🟡 Medium | 5 min |
| 11 | Add `<meta name="author">` | 🟡 Medium | 2 min |
| 10 | Remove aggressive 60-char title truncation | 🟡 Medium | 2 min |
