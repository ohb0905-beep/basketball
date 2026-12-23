import type { Metadata } from 'next';
import { en } from './en';
import { ko } from './ko';
import type { Locale } from './index';

const koreanDescriptions = {
  '/terms': '로드 투 MVP(Road to MVP) 서비스 이용약관 안내',
  '/privacy': '로드 투 MVP(Road to MVP) 개인정보처리방침 안내',
  '/patch-notes': '로드 투 MVP(Road to MVP) 버전별 업데이트 안내',
};
const descriptions = {
  '/terms': 'Read the terms of use for Road to MVP.',
  '/privacy': 'Learn how Road to MVP handles your personal information.',
  '/patch-notes': 'See what’s new in each version of Road to MVP.',
};
export const titles = {
  '/terms': 'Terms of use',
  '/privacy': 'Privacy policy',
  '/patch-notes': 'Patch notes',
};

export function pageInfo(path: string, locale: Locale) {
  const english = locale === 'en';
  const messages = english ? en : ko;
  const page = Object.hasOwn(titles, path) ? path as keyof typeof titles : null;
  const app = messages['app.layout.1'];
  return {
    app,
    appleTitle: messages['app.layout.3'],
    title: english && page ? titles[page] + ' · ' + app : app,
    description: page ? (english ? descriptions : koreanDescriptions)[page] : messages['app.layout.2'],
    manifest: '/manifest.webmanifest' + (english ? '?lang=en' : ''),
  };
}

export function localizedMetadata(path: string, korean: Metadata = {}) {
  return async ({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> => {
    if ((await searchParams).lang !== 'en') return korean;
    const { title, description, app, appleTitle, manifest } = pageInfo(path, 'en');
    return {
      title, description, manifest, applicationName: app,
      appleWebApp: { capable: true, title: appleTitle, statusBarStyle: 'black-translucent' },
      openGraph: { title, description, type: 'website', locale: 'en_US' },
      twitter: { title, description, card: 'summary_large_image' },
    };
  };
}
