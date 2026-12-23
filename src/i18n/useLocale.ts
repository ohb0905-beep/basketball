'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE, getLocale, isSupportedLocale, loadStoredLocale, setLocale, t } from './index';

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
    // Next can finish streaming the Korean metadata after hydration.
    const title = pageTitle ?? t('app.layout.1');
    const syncTitle = () => {
      if (document.title !== title) document.title = title;
    };
    syncTitle();
    if (!pageTitle) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', t('app.layout.2'));
    }
    if (locale !== 'en') return;
    const observer = new MutationObserver(syncTitle);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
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
