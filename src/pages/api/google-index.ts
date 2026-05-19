export const prerender = false;

/**
 * Supabase Database Webhook handler → Google Indexing API
 *
 * Set up in Supabase:
 *   Dashboard → Database → Webhooks → Create webhook
 *   Table:    posts
 *   Events:   INSERT, UPDATE
 *   URL:      https://www.solidtrader.biz/api/google-index
 *   Headers:  x-webhook-secret: <your WEBHOOK_SECRET value>
 *
 * Required env vars:
 *   GOOGLE_CLIENT_EMAIL   – service account email
 *   GOOGLE_PRIVATE_KEY    – PEM private key (newlines as \n in .env)
 *   WEBHOOK_SECRET        – any random string you choose (also set in Supabase webhook headers)
 */

import { notifyGoogleIndexing } from '../../lib/google-indexing';

export async function POST({ request }: { request: Request }) {
  // ── 1. Verify webhook secret ─────────────────────────────────────────────
  const expectedSecret = import.meta.env.WEBHOOK_SECRET as string | undefined;
  if (expectedSecret) {
    const incoming = request.headers.get('x-webhook-secret');
    if (incoming !== expectedSecret) {
      console.warn('[Google Indexing Webhook] Rejected request — bad secret');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
  }

  // ── 2. Parse Supabase webhook payload ────────────────────────────────────
  let payload: { type?: string; record?: Record<string, any>; old_record?: Record<string, any> };
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400 });
  }

  const { type, record } = payload;

  // Only care about INSERT and UPDATE
  if (type !== 'INSERT' && type !== 'UPDATE') {
    return new Response(
      JSON.stringify({ skipped: true, reason: `Unhandled event type: ${type}` }),
      { status: 200 },
    );
  }

  const slug = record?.slug as string | undefined;
  if (!slug) {
    return new Response(
      JSON.stringify({ skipped: true, reason: 'Record has no slug' }),
      { status: 200 },
    );
  }

  // ── 3. Notify Google ─────────────────────────────────────────────────────
  const result = await notifyGoogleIndexing(slug, 'URL_UPDATED');

  return new Response(JSON.stringify(result), {
    status: result.success ? 200 : 500,
    headers: { 'Content-Type': 'application/json' },
  });
}
