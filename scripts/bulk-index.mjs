/**
 * One-time script: submit all existing article URLs to the Google Indexing API.
 *
 * Usage:
 *   node scripts/bulk-index.mjs
 *
 * Reads credentials from .env in the project root.
 * Rate-limit safe: 500 ms delay between requests (Google quota: 200 req/day).
 */

import { createClient }   from '@supabase/supabase-js';
import { google }         from 'googleapis';
import { config }         from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath }  from 'url';

// ── Load .env from project root ───────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const SITE_URL    = 'https://www.solidtrader.biz';
const DELAY_MS    = 500;

// ── Validate env vars ─────────────────────────────────────────────────────────
const {
  PUBLIC_SUPABASE_URL:    supabaseUrl,
  SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
  GOOGLE_CLIENT_EMAIL:    clientEmail,
  GOOGLE_PRIVATE_KEY:     rawPrivateKey,
} = process.env;

const missing = [
  !supabaseUrl        && 'PUBLIC_SUPABASE_URL',
  !serviceRoleKey     && 'SUPABASE_SERVICE_ROLE_KEY',
  !clientEmail        && 'GOOGLE_CLIENT_EMAIL',
  !rawPrivateKey      && 'GOOGLE_PRIVATE_KEY',
].filter(Boolean);

if (missing.length) {
  console.error('❌  Missing env vars:', missing.join(', '));
  process.exit(1);
}

const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

// ── Supabase admin client ─────────────────────────────────────────────────────
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ── Google Indexing API client ────────────────────────────────────────────────
const auth = new google.auth.JWT({
  email:  clientEmail,
  key:    privateKey,
  scopes: ['https://www.googleapis.com/auth/indexing'],
});
const indexing = google.indexing({ version: 'v3', auth });

// ── Helpers ───────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function submitUrl(url) {
  const res = await indexing.urlNotifications.publish({
    requestBody: { url, type: 'URL_UPDATED' },
  });
  return { status: res.status, data: res.data };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('📡  Fetching all slugs from Supabase…');

  const { data: posts, error } = await supabase
    .from('posts')
    .select('slug, title')
    .not('slug', 'is', null)
    .neq('slug', '')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('❌  Supabase error:', error.message);
    process.exit(1);
  }

  if (!posts?.length) {
    console.log('⚠️   No posts found with a slug. Nothing to submit.');
    return;
  }

  console.log(`✅  Found ${posts.length} article(s). Submitting with ${DELAY_MS}ms delay…\n`);

  const results = { ok: 0, failed: 0, errors: [] };

  for (let i = 0; i < posts.length; i++) {
    const { slug, title } = posts[i];
    const url = `${SITE_URL}/${slug}`;
    const prefix = `[${i + 1}/${posts.length}]`;

    try {
      const { status, data } = await submitUrl(url);
      console.log(`${prefix} ✓  ${url}  →  HTTP ${status}`, data?.urlNotificationMetadata ? `(notified: ${data.urlNotificationMetadata.latestUpdate?.type})` : '');
      results.ok++;
    } catch (err) {
      const code    = err?.response?.status;
      const message = err?.response?.data?.error?.message ?? err.message;
      console.error(`${prefix} ✗  ${url}  →  ${code ?? 'ERR'}: ${message}`);
      results.errors.push({ url, code, message });
      results.failed++;
    }

    // Delay between requests — skip after the last one
    if (i < posts.length - 1) await sleep(DELAY_MS);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n──────────────────────────────────────────');
  console.log(`✅  Submitted:  ${results.ok}`);
  console.log(`❌  Failed:     ${results.failed}`);

  if (results.errors.length) {
    console.log('\nFailed URLs:');
    results.errors.forEach(({ url, code, message }) =>
      console.log(`  • ${url}  [${code}] ${message}`),
    );
  }

  console.log('──────────────────────────────────────────');
}

main().catch((err) => {
  console.error('Unhandled error:', err);
  process.exit(1);
});
