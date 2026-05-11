const SITE_URL = 'https://www.solidtrader.biz';

export type IndexingResult = {
  success: boolean;
  url: string;
  status?: number;
  google?: object;
  error?: string;
};

export async function notifyGoogleIndexing(
  slug: string,
  type: 'URL_UPDATED' | 'URL_DELETED' = 'URL_UPDATED',
): Promise<IndexingResult> {
  const url = `${SITE_URL}/${slug}`;

  try {
    const email = import.meta.env.GOOGLE_CLIENT_EMAIL as string;
    const key   = (import.meta.env.GOOGLE_PRIVATE_KEY as string).replace(/\\n/g, '\n');

    if (!email || !key) {
      throw new Error('GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY env var is missing');
    }

    // Dynamic import keeps Vite from trying to statically resolve the CJS package
    const { google } = await import('googleapis');

    const auth = new google.auth.JWT({
      email,
      key,
      scopes: ['https://www.googleapis.com/auth/indexing'],
    });

    const indexing = google.indexing({ version: 'v3', auth });

    const res = await indexing.urlNotifications.publish({
      requestBody: { url, type },
    });

    console.log(`[Google Indexing] ✓ ${type} submitted → ${url}`, res.data);
    return { success: true, url, status: res.status, google: res.data as object };

  } catch (err: any) {
    const status  = err?.response?.status;
    const message = err?.response?.data?.error?.message ?? err.message;
    console.error(`[Google Indexing] ✗ ${type} failed${status ? ` (${status})` : ''} → ${url}: ${message}`);
    return { success: false, url, status, error: message };
  }
}
