import type { MetadataRoute } from 'next';
import { getLocale, t } from '../src/i18n';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: t('app.manifest.1'),
    short_name: t('app.manifest.2'),
    description: t('app.manifest.3'),
    lang: getLocale(),
    start_url: '/',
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
