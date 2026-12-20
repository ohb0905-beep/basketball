/**
 * 다국어(i18n) 기반 — 영어판 사전 작업.
 *
 * - 화면에 보이는 문구는 코드에 직접 쓰지 않고 `ko.ts` 사전의 키로 부릅니다: t('footer.1')
 * - 자리표시자는 {이름} 으로 쓰고 t('key', { 이름: 값 }) 로 채웁니다.
 * - 영어 사전(en.ts)은 비어 있고, 없는 키는 한국어로 되돌아갑니다(폴백).
 * - 번역하면 안 되는 것(선수·팀 이름 데이터, 세이브 키, 세이브에 저장되는 값)은 사전에 넣지 않습니다.
 */
import { ko, type MessageKey } from './ko';
import { en } from './en';

export type Locale = 'ko' | 'en';
export type { MessageKey };

export const DEFAULT_LOCALE: Locale = 'ko';
/** 지금 화면에 쓸 수 있는 언어. 영어판을 열 때 'en'을 추가합니다. */
export const SUPPORTED_LOCALES: readonly Locale[] = ['ko'];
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
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}
