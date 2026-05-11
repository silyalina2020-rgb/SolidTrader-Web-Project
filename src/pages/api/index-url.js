export const prerender = false;

export async function GET() {
  return new Response(JSON.stringify({ hello: true, route: '/api/index-url' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST({ request }) {
  const SITE_URL = 'https://www.solidtrader.biz';

  const expectedSecret = import.meta.env.WEBHOOK_SECRET;
  if (expectedSecret) {
    const incoming = request.headers.get('x-webhook-secret');
    if (incoming !== expectedSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400 });
  }

  const { type, record } = payload;

  if (type !== 'INSERT' && type !== 'UPDATE') {
    return new Response(
      JSON.stringify({ skipped: true, reason: `Unhandled event type: ${type}` }),
      { status: 200 },
    );
  }

  const slug = record?.slug;
  if (!slug) {
    return new Response(
      JSON.stringify({ skipped: true, reason: 'Record has no slug' }),
      { status: 200 },
    );
  }

  const url = `${SITE_URL}/${slug}`;

  try {
    const email = import.meta.env.GOOGLE_CLIENT_EMAIL;
    const key = (import.meta.env.GOOGLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n');

    if (!email || !key) {
      throw new Error('GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY env var is missing');
    }

    const { google } = await import('googleapis');

    const auth = new google.auth.JWT({
      email,
      key,
      scopes: ['https://www.googleapis.com/auth/indexing'],
    });

    const indexing = google.indexing({ version: 'v3', auth });
    const res = await indexing.urlNotifications.publish({
      requestBody: { url, type: 'URL_UPDATED' },
    });

    console.log(`[Google Indexing] ✓ URL_UPDATED → ${url}`, res.data);
    return new Response(
      JSON.stringify({ success: true, url, status: res.status, google: res.data }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const status  = err?.response?.status;
    const message = err?.response?.data?.error?.message ?? err.message;
    console.error(`[Google Indexing] ✗ failed${status ? ` (${status})` : ''} → ${url}: ${message}`);
    return new Response(
      JSON.stringify({ success: false, url, error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
