import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { display } from './display';
import { localizedLink, DEFAULT_LOCALE, getLocale, isSupportedLocale, setLocale, t } from './index';
import { ko, type MessageKey } from './ko';
import { en } from './en';
import { scanAll } from '../../scripts/i18n-scan';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('t()', () => {
  test('기본 언어는 한국어이고 사전 문구를 그대로 돌려준다', () => {
    assert.equal(DEFAULT_LOCALE, 'ko');
    assert.equal(getLocale(), 'ko');
    assert.equal(t('common.Footer.1'), ko['common.Footer.1']);
  });

  test('{이름} 자리표시자를 채우고, 값이 없으면 그대로 둔다', () => {
    assert.equal(t('dashboard.TrainingTab.nationalSummary', { caps: 12, medals: '' }), 'A매치 12G');
    assert.equal(t('dashboard.TrainingTab.nationalSummary', { caps: 3 }), 'A매치 3G{medals}');
  });

  test('없는 키는 키 이름이 보인다', () => {
    assert.equal(t('nope.nope' as MessageKey), 'nope.nope');
  });

  test('지원하지 않는 언어로는 바뀌지 않는다', () => {
    assert.equal(isSupportedLocale('fr'), false);
    setLocale('fr' as typeof DEFAULT_LOCALE);
    assert.equal(getLocale(), 'ko');
  });
});

describe('사전', () => {
  test('English covers every screen key', () => {
    assert.deepEqual(Object.keys(en).sort(), Object.keys(ko).sort());
    setLocale('en');
    try {
      assert.equal(t('app.1'), 'Season');
      assert.equal(display('경복고등학교 다음 학년 진급'), 'Gyeongbok High School · Advance to next year');
      assert.equal(display('미필 (만 27세)'), 'Service due at 27');
      assert.equal(display('코치의 기회'), 'A chance from the coach');
      assert.equal(localizedLink('https://home.roadtomvp.com/guide?ref=game#mvp'),
        'https://home.roadtomvp.com/guide?ref=game&lang=en#mvp');
    } finally {
      setLocale('ko');
    }
    assert.equal(display('경복고등학교 다음 학년 진급'), '경복고등학교 다음 학년 진급');
  });
  test('영어 사전의 키는 모두 한국어 사전에 있고 자리표시자가 같다', () => {
    for (const [key, text] of Object.entries(en)) {
      const source = ko[key as MessageKey];
      assert.ok(source !== undefined, `ko에 없는 키: ${key}`);
      assert.deepEqual(placeholders(text ?? ''), placeholders(source), key);
    }
  });

  test('한국어 사전에는 영어로 옮길 문구만 있다 (빈 문자열 금지)', () => {
    for (const [key, text] of Object.entries(ko)) assert.ok(text.length > 0, key);
  });
});

describe('한국어 하드코딩 방지', () => {
  // 사전으로 옮긴 화면 코드에 한국어 문자열이 다시 생기지 않게 막는다.
  // 아래 예외는 번역 대상이 아닌 "값"이다 (엔진이 만든 단위·라벨과 비교하는 코드).
  const ALLOWED = ['CareerShareCard.tsx', 'BestFiveCourt.tsx', 'HistoryTab.tsx', 'SeasonTab.tsx'];
  test('화면 컴포넌트에는 예외 외의 한국어 문자열이 없다', () => {
    const hits = scanAll(['src/components'])
      .filter((h) => !/components\/(admin|domain|legal)\//.test(h.file))
      .filter((h) => !ALLOWED.some((a) => h.file.endsWith(a)));
    assert.deepEqual(hits.map((h) => `${h.file}:${h.line} ${h.text}`), []);
  });
});
