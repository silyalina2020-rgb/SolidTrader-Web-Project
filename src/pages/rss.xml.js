import { getSupabaseAdmin } from '../lib/supabase';

export const prerender = false;

export async function GET() {
  const supabase = getSupabaseAdmin();
  const { data: posts } = await supabase
    .from('posts')
    .select('title, slug, description, created_at, category, image_url')
    .order('created_at', { ascending: false })
    .limit(50);

  const siteUrl = 'https://www.solidtrader.biz';

  const escapeXml = (str = '') =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const items = (posts || []).map(p => `
    <item>
      <title><![CDATA[${p.title || ''}]]></title>
      <link>${siteUrl}/${p.slug}</link>
      <guid isPermaLink="true">${siteUrl}/${p.slug}</guid>
      <description><![CDATA[${p.description || ''}]]></description>
      <pubDate>${new Date(p.created_at).toUTCString()}</pubDate>
      ${p.category ? `<category><![CDATA[${p.category}]]></category>` : ''}
      ${p.image_url ? `<enclosure url="${escapeXml(p.image_url)}" type="image/jpeg" length="0" />` : ''}
    </item>`).join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>SolidTrader — Crypto &amp; Trading News</title>
    <link>${siteUrl}</link>
    <description>Real-time cryptocurrency news, expert forex trading strategies, and in-depth market analysis.</description>
    <language>en-us</language>
    <copyright>Copyright ${new Date().getFullYear()} SolidTrader</copyright>
    <managingEditor>solidtrader0biz@gmail.com (SolidTrader)</managingEditor>
    <webMaster>solidtrader0biz@gmail.com (SolidTrader)</webMaster>
    <image>
      <url>${siteUrl}/favicon.png</url>
      <title>SolidTrader</title>
      <link>${siteUrl}</link>
    </image>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
}
