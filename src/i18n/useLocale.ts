'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE, getLocale, isSupportedLocale, loadStoredLocale, setLocale } from './index';
import { pageInfo } from './metadata';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  const requested = new URLSearchParams(location.search).get('lang');
  if (isSupportedLocale(requested)) setLocale(requested);
  else loadStoredLocale();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useLocale(pageTitle?: string) {
  const locale = useSyncExternalStore(subscribe, getLocale, () => DEFAULT_LOCALE);
  useEffect(() => {
    document.documentElement.lang = locale;
    const info = pageInfo(location.pathname, locale);
    const title = pageTitle ?? info.title;
    const syncMetadata = () => {
      if (document.title !== title) document.title = title;
      const update = (selector: string, value: string, attr = 'content') => {
        document.querySelectorAll(selector).forEach(element => {
          if (element.getAttribute(attr) !== value) element.setAttribute(attr, value);
        });
      };
      update('link[rel="manifest"]', info.manifest, 'href');
      update('meta[name="application-name"]', info.app);
      update('meta[name="apple-mobile-web-app-title"]', info.appleTitle);
      update('meta[property="og:locale"]', locale === 'en' ? 'en_US' : 'ko_KR');
      update('meta[name="description"]', info.description);
      for (const selector of ['property="og:', 'name="twitter:']) {
        update(`meta[${selector}title"]`, title);
        update(`meta[${selector}description"]`, info.description);
      }
    };
    syncMetadata();
    // Next can stream metadata directly into the body after hydration.
    const observer = new MutationObserver(syncMetadata);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true, attributeFilter: ['content', 'href'] });
    observer.observe(document.body, { childList: true });
    return () => observer.disconnect();
  }, [locale, pageTitle]);
  return locale;
}

export function toggleLocale() {
  const url = new URL(location.href);
  setLocale(getLocale() === 'en' ? 'ko' : 'en');
  url.searchParams.set('lang', getLocale());
  history.replaceState(history.state, '', url);
  listeners.forEach(listener => listener());
}
