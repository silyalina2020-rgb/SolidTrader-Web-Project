export const prerender = false;
import { getSupabaseAdmin } from '../../../lib/supabase';
import { generateSlug } from '../../../lib/helpers';
import { notifyGoogleIndexing } from '../../../lib/google-indexing';

export async function POST({ request }: { request: Request }) {
  const supabase = getSupabaseAdmin();
  
  try {
    const payload = await request.json();
    const { 
      mode, id, title, description, content, category, image_url, slug: providedSlug, action,
      seo_title, meta_description, og_title, og_description, og_image, canonical_url,
      focus_keyword, secondary_keywords, schema_type, json_ld, robots,
      sitemap_priority, sitemap_changefreq, reading_time
    } = payload;

    // Handle Delete
    if (action === 'delete') {
      const { error: delErr } = await supabase.from('posts').delete().eq('id', id);
      if (delErr) throw delErr;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    const rawSlug = providedSlug || generateSlug(title);
    const slug = rawSlug
      .toLowerCase()
      .replace(/[^\w-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);

    // Normalize array/jsonb fields for Postgres compatibility
    const filteredKeywords = Array.isArray(secondary_keywords)
      ? secondary_keywords.filter((k: any) => typeof k === 'string' && k.trim() !== '')
      : [];
    const normalizedSecondaryKeywords: string[] | null = filteredKeywords.length > 0 ? filteredKeywords : null;

    const normalizedJsonLd: object | null = (json_ld !== null && json_ld !== undefined && typeof json_ld === 'object')
      ? json_ld
      : null;

    const postData: Record<string, any> = {
      title,
      description,
      content,
      category,
      image_url,
      slug,
      seo_title,
      meta_description,
      og_title,
      og_description,
      og_image,
      canonical_url,
      focus_keyword,
      secondary_keywords: normalizedSecondaryKeywords,
      schema_type,
      json_ld: normalizedJsonLd,
      robots,
      sitemap_priority,
      sitemap_changefreq,
      reading_time,
    };

    if (mode === 'create') {
      const { data, error } = await supabase
        .from('posts')
        .insert([{ ...postData, created_at: new Date().toISOString() }])
        .select();
      if (error) throw error;
      notifyGoogleIndexing(slug).catch(() => {});
      return new Response(JSON.stringify({ success: true, data }), { status: 200 });
    } else {
      // Add updated_at for freshness signals (add this column to the DB if not present)
      postData.updated_at = new Date().toISOString();
      const { data, error } = await supabase
        .from('posts')
        .update(postData)
        .eq('id', id)
        .select();
      if (error) {
        // If updated_at column doesn't exist yet, retry without it
        if (error.message?.includes('updated_at')) {
          delete postData.updated_at;
          const { data: data2, error: error2 } = await supabase
            .from('posts').update(postData).eq('id', id).select();
          if (error2) throw error2;
          notifyGoogleIndexing(slug).catch(() => {});
          return new Response(JSON.stringify({ success: true, data: data2 }), { status: 200 });
        }
        throw error;
      }
      notifyGoogleIndexing(slug).catch(() => {});
      return new Response(JSON.stringify({ success: true, data }), { status: 200 });
    }
  } catch (err: any) {
    console.error('API Manage Error:', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
