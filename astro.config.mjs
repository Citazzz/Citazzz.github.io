// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import noteSyntax from './src/note-syntax.mjs';
import figureCaptions from './src/figure-captions.mjs';

export default defineConfig({
  site: 'https://citazzz.github.io',
  markdown: {
    remarkPlugins: [remarkMath, noteSyntax, figureCaptions],
    rehypePlugins: [[rehypeKatex, { trust: false, errorColor: '#bf616a' }]],
    shikiConfig: {
      theme: {
        name: 'nord-gallery',
        type: 'light',
        colors: { 'editor.background': '#e5e9f0', 'editor.foreground': '#2e3440' },
        settings: [
          { scope: ['comment', 'punctuation'], settings: { foreground: '#4c566a' } },
          { scope: ['keyword', 'storage', 'entity.name.function'], settings: { foreground: '#395779' } },
          { scope: ['string', 'constant'], settings: { foreground: '#386166' } },
        ],
      },
    },
  },
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
