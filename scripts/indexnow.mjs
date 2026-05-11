/**
 * scripts/indexnow.mjs
 *
 * Post-build IndexNow submission for solidtrader.biz.
 * Runs via npm lifecycle hooks — NEVER crashes the Vercel build on failure.
 *
 * Modes (controlled by process.argv):
 *   --setup   Write the IndexNow key verification file to /public only.
 *             Called by the `prebuild` hook so astro build copies the file
 *             into the deployment before the server starts.
 *
 *   (no flag) Full run — key file + URL collection + IndexNow submission.
 *             Called by the `postbuild` hook after astro build completes.
 *             Skips silently when not in a production environment.
 *
 * Required env vars (Vercel dashboard → Environment Variables):
 *   INDEXNOW_KEY              — verification key (any UUID-like string)
 *   PUBLIC_SUPABASE_URL       — Supabase project URL
 *   SUPABASE_SERVICE_ROLE_KEY — Supabase service-role secret
 */

import { createClient }                          from '@supabase/supabase-js';
import { config }                                from 'dotenv';
import { resolve, dirname }                      from 'path';
import { fileURLToPath }                         from 'url';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const __dirname  = dirname(fileURLToPath(import.meta.url));
const ROOT       = resolve(__dirname, '..');
const SETUP_ONLY = process.argv.includes('--setup');
const SITE       = 'https://www.solidtrader.biz';

// ── Load .env (no-op on Vercel where vars are injected directly) ──────────────
config({ path: resolve(ROOT, '.env') });

// ── Production guard ──────────────────────────────────────────────────────────
// Vercel sets VERCEL_ENV to 'production', 'preview', or 'development'.
// We only submit URLs on production deployments to avoid polluting IndexNow
// with preview or branch URLs. Setup (key file write) always runs.
const VERCEL_ENV = process.env.VERCEL_ENV;        // 'production' | 'preview' | undefined
const IS_VERCEL  = process.env.VERCEL === '1';
const IS_PROD    = !IS_VERCEL || VERCEL_ENV === 'production';

// ── Graceful exit helper ──────────────────────────────────────────────────────
// All errors warn to console and exit 0 so they never fail the Vercel build.
function warn(msg) {
  console.warn(`\n⚠️  [IndexNow] ${msg}`);
  console.warn('   Build continues normally.\n');
}

// ── Key validation ────────────────────────────────────────────────────────────
const INDEXNOW_KEY = process.env.INDEXNOW_KEY;

if (!INDEXNOW_KEY) {
  warn('INDEXNOW_KEY is not set. Add it to Vercel Environment Variables.\n' +
       '   Skipping IndexNow setup and submission.');
  process.exit(0);  // exit 0 — build must not fail
}

// ── 1. Write the IndexNow key verification file ───────────────────────────────
// Bing verifies domain ownership by fetching:
//   https://www.solidtrader.biz/{key}.txt  →  must contain exactly the key string.
//
// We write to multiple locations so it is always present in the deployed output:
//   /public           → astro build copies this to .vercel/output/static/
//   dist/client       → Astro SSR adapter static asset output
//   .vercel/output/static → Vercel Build Output API (direct write as backup)

const KEY_FILENAME = `${INDEXNOW_KEY}.txt`;

function writeKeyFile(dir, label) {
  try {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, KEY_FILENAME), INDEXNOW_KEY, 'utf8');
    console.log(`  ✓  ${label}/${KEY_FILENAME}`);
  } catch (err) {
    console.warn(`  ⚠️  Could not write to ${label}: ${err.message}`);
  }
}

console.log('\n[IndexNow] Writing key verification file...');
writeKeyFile(resolve(ROOT, 'public'),                          'public');
writeKeyFile(resolve(ROOT, 'dist', 'client'),                  'dist/client');
writeKeyFile(resolve(ROOT, '.vercel', 'output', 'static'),     '.vercel/output/static');

if (SETUP_ONLY) {
  console.log('\n✅  [IndexNow] Setup complete.\n');
  process.exit(0);
}

// ── Production-only submission ────────────────────────────────────────────────
if (!IS_PROD) {
  console.log(
    `\n[IndexNow] Skipping URL submission — environment is '${VERCEL_ENV ?? 'local'}' (not production).`,
  );
  console.log('   URLs will be submitted on your next production deployment.\n');
  process.exit(0);
}

// ── 2. Collect all URLs ───────────────────────────────────────────────────────
const staticUrls = [
  `${SITE}/`,
  `${SITE}/category/live-airdrops`,
  `${SITE}/category/testnets-free`,
  `${SITE}/category/alpha-strategies`,
  `${SITE}/about`,
  `${SITE}/contact`,
];

// Try to read a pre-built sitemap-index.xml from the dist folder.
// This project uses a dynamic SSR sitemap (src/pages/sitemap.xml.ts) so no
// static file is generated — the sitemap check is a graceful attempt only.
// Supabase is the reliable URL source.
const SITEMAP_CANDIDATES = [
  resolve(ROOT, 'dist', 'client', 'sitemap-index.xml'),
  resolve(ROOT, 'dist', 'sitemap-index.xml'),
  resolve(ROOT, '.vercel', 'output', 'static', 'sitemap-index.xml'),
];

let sitemapFound = false;
for (const p of SITEMAP_CANDIDATES) {
  if (existsSync(p)) {
    console.log(`\n[IndexNow] Found sitemap at: ${p.replace(ROOT, '.')}`);
    sitemapFound = true;
    break;
  }
}
if (!sitemapFound) {
  console.log('\n[IndexNow] No static sitemap-index.xml found in dist (expected — sitemap is dynamic SSR).');
  console.log('           Using Supabase as the URL source instead.');
}

// ── 3. Fetch article slugs from Supabase ─────────────────────────────────────
const { PUBLIC_SUPABASE_URL: supabaseUrl, SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey } = process.env;

let articleUrls = [];

if (!supabaseUrl || !serviceRoleKey) {
  warn('PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.\n' +
       '   Submitting static pages only.');
} else {
  console.log('\n[IndexNow] Fetching article slugs from Supabase...');
  try {
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: posts, error } = await supabase
      .from('posts')
      .select('slug')
      .not('slug', 'is', null)
      .neq('slug', '')
      .order('created_at', { ascending: false });

    if (error) {
      warn(`Supabase query failed: ${error.message}\n   Submitting static pages only.`);
    } else {
      articleUrls = (posts ?? []).map(p => `${SITE}/${p.slug}`);
      console.log(`  ✓  ${articleUrls.length} article(s) fetched`);
    }
  } catch (err) {
    warn(`Supabase connection error: ${err.message}\n   Submitting static pages only.`);
  }
}

const allUrls = [...staticUrls, ...articleUrls];
console.log(`\n[IndexNow] ${staticUrls.length} static + ${articleUrls.length} articles = ${allUrls.length} URLs`);

// ── 4. Submit to IndexNow ─────────────────────────────────────────────────────
// api.indexnow.org broadcasts to all participating engines (Bing, Yandex, etc.).
// www.bing.com/indexnow is also included as an explicit Bing submission.
const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
];

const BATCH_SIZE = 10_000;

async function submitBatch(endpoint, urls) {
  const res = await fetch(endpoint, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host:        'www.solidtrader.biz',
      key:         INDEXNOW_KEY,
      keyLocation: `${SITE}/${KEY_FILENAME}`,
      urlList:     urls,
    }),
    signal: AbortSignal.timeout(15_000),  // 15s timeout — never hangs the build
  });
  return res;
}

console.log('\n[IndexNow] Submitting URLs...\n');

let totalOk     = 0;
let totalFailed = 0;

for (const endpoint of ENDPOINTS) {
  console.log(`  → ${endpoint}`);
  let batchNum = 0;

  for (let i = 0; i < allUrls.length; i += BATCH_SIZE) {
    batchNum++;
    const batch = allUrls.slice(i, i + BATCH_SIZE);

    try {
      const res = await submitBatch(endpoint, batch);

      if (res.status === 200 || res.status === 202) {
        console.log(`    ✅  Batch ${batchNum}: ${batch.length} URLs → HTTP ${res.status}`);
        totalOk += batch.length;
      } else {
        const body = await res.text().catch(() => '');
        console.warn(`    ⚠️  Batch ${batchNum}: HTTP ${res.status} — ${body.slice(0, 200)}`);
        totalFailed += batch.length;
      }
    } catch (err) {
      // Network errors (timeout, DNS, etc.) warn but never fail the build
      console.warn(`    ⚠️  Batch ${batchNum}: ${err.message}`);
      totalFailed += batch.length;
    }
  }
  console.log('');
}

// ── 5. Summary ────────────────────────────────────────────────────────────────
console.log('────────────────────────────────────────────');
console.log(`  ✅  Submitted : ${totalOk} URL submissions`);
if (totalFailed > 0)
  console.log(`  ⚠️  Warned    : ${totalFailed} (build unaffected)`);
console.log(`  🔑  Key URL   : ${SITE}/${KEY_FILENAME}`);
console.log('────────────────────────────────────────────\n');

// Always exit 0 — IndexNow submission is non-critical infrastructure.
// A Bing API timeout must never take down a production deployment.
process.exit(0);
