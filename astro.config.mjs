import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://www.solidtrader.biz',
  output: 'server',
  adapter: vercel({
    webAnalytics: { enabled: true },
    isr: {
      expiration: 60 * 60 * 24, // 24 ساعة cache
    },
  }),
  integrations: [react()],
  redirects: {
    '/post/[slug]': '/[slug]',
    '/posts/[slug]': '/[slug]',
  },
  image: {
    remotePatterns: [{ protocol: 'https' }],
    formats: ['avif', 'webp', 'png', 'jpg'],
    cacheDir: './.cache/images',
  },
  security: { checkOrigin: false },
  vite: {
    build: { minify: 'terser' },
    plugins: [tailwindcss()],
  },
  build: { assets: '_astro', format: 'file' },
  trailingSlash: 'never',
});
