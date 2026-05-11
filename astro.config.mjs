import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Required for @astrojs/sitemap and canonical URL generation.
  site: 'https://www.solidtrader.biz',

  // 'server' — full SSR. Every page is rendered on request (required for Supabase).
  // 'hybrid' — static by default; individual pages opt into SSR with
  //            `export const prerender = false`. Better for SEO on static pages
  //            (about, contact, terms) but requires changing those page files.
  output: 'server',

  adapter: vercel({
    webAnalytics: { enabled: true },
  }),

  integrations: [
    react(),
  ],

  redirects: {
    '/post/[...slug]': '/[...slug]',
    '/posts/[...slug]': '/[...slug]',
  },

  image: {
    remotePatterns: [{ protocol: 'https' }],
    formats: ['avif', 'webp', 'png', 'jpg'],
    cacheDir: './.cache/images',
  },

  security: {
    checkOrigin: false,
  },

  vite: {
    build: {
      minify: 'terser',
    },
    plugins: [tailwindcss()],
  },

  build: {
    assets: '_astro',
    format: 'file',
  },

  trailingSlash: 'never',
});
