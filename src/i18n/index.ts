import { ko, type MessageKey } from './ko';
import { en } from './en';

export type Locale = 'ko' | 'en';
export type { MessageKey };

export const DEFAULT_LOCALE: Locale = 'ko';
/** 지금 화면에 쓸 수 있는 언어.  */
export const SUPPORTED_LOCALES: readonly Locale[] = ['ko', 'en'];
/** 언어 선택 값을 저장하는 localStorage 키 (세이브와 별개) */
export const LOCALE_STORAGE_KEY = 'road-to-mvp-locale';

const dictionaries: Record<Locale, Partial<Record<MessageKey, string>>> = { ko, en };

let currentLocale: Locale = DEFAULT_LOCALE;

export function isSupportedLocale(value: unknown): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function getLocale(): Locale {
  return currentLocale;
}

/** 언어를 바꾸고 선택을 저장합니다. 지원하지 않는 언어는 무시합니다. */
export function setLocale(locale: Locale): void {
  if (!isSupportedLocale(locale)) return;
  currentLocale = locale;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 이번 방문에만 적용
  }
}

/** 저장된 언어를 읽어 적용합니다. 서버 렌더와 맞추려면 하이드레이션 뒤(클라이언트)에서 부르세요. */
export function loadStoredLocale(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(stored)) currentLocale = stored;
  } catch {
    // 위와 같음
  }
  return currentLocale;
}

export type MessageParams = Record<string, string | number>;

/** 키에 해당하는 문구를 돌려줍니다. 현재 언어에 없으면 한국어, 그것도 없으면 키 자체. */
export function t(key: MessageKey, params?: MessageParams): string {
  const template = dictionaries[currentLocale][key] ?? ko[key] ?? key;
  if (!params) return template;
  const message = currentLocale === 'en'
    ? template.replace(/\{(\w+)\} (season|game|player|cap|goal|inductee|jersey|stop|award|record)s\b/g,
        (phrase, key, unit) => Number(params[key]) === 1 ? `{${key}} ${unit}` : phrase)
    : template;
  return message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

export function localizedLink(href: string): string {
  const url = new URL(href);
  url.searchParams.set('lang', currentLocale);
  return url.href;
}
