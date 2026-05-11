// src/data/articles.ts
// Re-enabled real Supabase fetching logic
import { getSupabaseAdmin } from '../lib/supabase';

const supabase = getSupabaseAdmin();

export interface Article {
  id: number;
  title: string;
  description: string;
  content: string;
  image_url: string;
  category: string;
  slug: string;
  author: string;
  authorId?: string;
  authorInitial: string;
  created_at: string;
  readTime: number;
  wordCount: number;
  tags: string[];
  seo_title?: string;
  meta_description?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  canonical_url?: string;
  focus_keyword?: string;
  secondary_keywords?: string[];
  schema_type?: string;
  json_ld?: any;
  robots?: string;
  sitemap_priority?: number;
  sitemap_changefreq?: string;
  reading_time?: number;
}

export async function getArticles(): Promise<Article[]> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
       console.warn('[getArticles] Supabase error, returning empty list:', error.message);
       return [];
    }

    const dbArticles = data || [];

    return dbArticles.map(post => ({
      id: post.id,
      title: post.title || 'Untitled',
      description: post.description || '',
      content: post.content || '',
      image_url: post.image_url || '',
      category: post.category || '',
      slug: post.slug || `post-${post.id}`,
      author: "SolidTrader Staff",
      authorInitial: "I",
      created_at: post.created_at || new Date().toISOString(),
      readTime: post.reading_time || Math.max(1, Math.ceil((post.content || '').split(' ').length / 200)),
      wordCount: (post.content || '').split(' ').length,
      tags: Array.isArray(post.tags) ? post.tags : [post.category || 'General'],
      seo_title: post.seo_title,
      meta_description: post.meta_description,
      og_title: post.og_title,
      og_description: post.og_description,
      og_image: post.og_image,
      canonical_url: post.canonical_url,
      focus_keyword: post.focus_keyword,
      secondary_keywords: post.secondary_keywords,
      schema_type: post.schema_type,
      json_ld: post.json_ld,
      robots: post.robots,
      sitemap_priority: post.sitemap_priority,
      sitemap_changefreq: post.sitemap_changefreq,
      reading_time: post.reading_time,
    }));
  } catch (e: any) {
    console.error('[getArticles] Critical error fetching articles:', e?.message);
    return [];
  }
}

export async function getStaffPicks(): Promise<Article[]> {
  const articles = await getArticles();
  return articles.slice(0, 3);
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      title: data.title || 'Untitled',
      description: data.description || '',
      content: data.content || '',
      image_url: data.image_url || '',
      category: data.category || '',
      slug: data.slug || `post-${data.id}`,
      author: "SolidTrader Staff",
      authorInitial: "I",
      created_at: data.created_at || new Date().toISOString(),
      readTime: data.reading_time || Math.max(1, Math.ceil((data.content || '').split(' ').length / 200)),
      wordCount: (data.content || '').split(' ').length,
      tags: Array.isArray(data.tags) ? data.tags : [data.category || 'General'],
      seo_title: data.seo_title,
      meta_description: data.meta_description,
      og_title: data.og_title,
      og_description: data.og_description,
      og_image: data.og_image,
      canonical_url: data.canonical_url,
      focus_keyword: data.focus_keyword,
      secondary_keywords: data.secondary_keywords,
      schema_type: data.schema_type,
      json_ld: data.json_ld,
      robots: data.robots,
      sitemap_priority: data.sitemap_priority,
      sitemap_changefreq: data.sitemap_changefreq,
      reading_time: data.reading_time,
    };
  } catch (e: any) {
    console.error(`[getArticleBySlug] Error fetching slug "${slug}":`, e?.message);
    return null;
  }
}

export const PRIMARY_CATEGORIES = [
  'Live Airdrops',
  'Testnets (Free)',
  'Alpha / Strategies',
] as const;

export type PrimaryCategory = typeof PRIMARY_CATEGORIES[number];

export const CATEGORY_SLUG_MAP: Record<PrimaryCategory, string> = {
  'Live Airdrops':      'live-airdrops',
  'Testnets (Free)':    'testnets-free',
  'Alpha / Strategies': 'alpha-strategies',
};

export const SLUG_CATEGORY_MAP: Record<string, PrimaryCategory> = {
  'live-airdrops':    'Live Airdrops',
  'testnets-free':    'Testnets (Free)',
  'alpha-strategies': 'Alpha / Strategies',
};

export const toSlug = (category: string): string =>
  category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const topics = [...PRIMARY_CATEGORIES];

export const topicTags = ['For you', ...PRIMARY_CATEGORIES];

export async function getActiveCategories(): Promise<string[]> {
  return [...PRIMARY_CATEGORIES];
}
