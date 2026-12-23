import type { MetadataRoute } from 'next';
import { en } from './en';
import { ko } from './ko';
import type { Locale } from './index';

export default function manifest(lang: Locale = 'ko'): MetadataRoute.Manifest {
  const messages = lang === 'en' ? en : ko;
  return {
    id: '/',
    name: messages['app.manifest.1'],
    short_name: messages['app.manifest.2'],
    description: messages['app.manifest.3'],
    lang,
    start_url: lang === 'en' ? '/?lang=en' : '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#101013',
    theme_color: '#101013',
    categories: ['games', 'sports'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
