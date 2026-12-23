'use client';

import { display } from '../../i18n/display';
import React from 'react';
import { ChevronRight, Coffee } from 'lucide-react';
import { LEAGUE_CONFIG } from '../../data/leagues';
import { useCareerStore } from '../../store/useCareerStore';
import { BestFiveCourt } from './BestFiveCourt';
import { InstallGuideBanner } from '../pwa/InstallGuideBanner';
import { getLocale, localizedLink, t } from '../../i18n';

interface HeroSectionProps {
  onRequestResetModal?: () => void;
}

export function HeroSection({ onRequestResetModal }: HeroSectionProps = {}) {
  const career = useCareerStore((s) => s.career);
  const setView = useCareerStore((s) => s.setView);
  const resetActiveCareer = useCareerStore((s) => s.resetActiveCareer);

  return (
    <div className="max-w-[560px] mx-auto px-4 pt-2 pb-12 space-y-3">
      {/* 1.1.4 홈 화면 추가 안내 (휴대폰 브라우저에서만) */}
      <InstallGuideBanner />

      {/* 감독모드 진입 배너 (메인 화면 상단) */}
      <a
        href={localizedLink('https://manager.roadtomvp.com/?ref=player-main')}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="home-manager-entry-banner"
        className="min-h-[54px] px-4 rounded-2xl bg-[var(--t-accent-soft)] hover:bg-[var(--t-g200)] flex items-center justify-between gap-2 text-left cursor-pointer t-tap"
      >
        <div className="min-w-0">
          <span className="flex items-center gap-1.5 text-[14px] font-bold text-[var(--t-g900)]">
            {t('home.HeroSection.5')}
            <span className="px-1.5 py-0.5 rounded-md bg-[var(--t-accent)] text-white text-[10px] font-bold leading-none">BETA</span>
          </span>
          <span className="block text-[12px] text-[var(--t-g600)] truncate">
            {t('home.HeroSection.6')}
          </span>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--t-g400)] shrink-0" />
      </a>

      {/* 메인 히어로 카드 */}
      <section className="t-card space-y-6">
        <div className="space-y-2">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[var(--t-g900)] leading-[1.24] text-balance">{t('home.HeroSection.1')}{' '}<span className="text-[var(--t-accent)]">MVP</span>
          </h1>
          <p className="text-[14px] text-[var(--t-g600)] leading-relaxed">{t('home.HeroSection.2')}</p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              if (career) {
                if (onRequestResetModal) {
                  onRequestResetModal();
                } else {
                  resetActiveCareer();
                }
              } else {
                setView('CREATE');
              }
            }}
            className="t-cta"
          >{t('home.HeroSection.3')}</button>

          {career && (
            <button
              type="button"
              onClick={() =>
                setView(career.retirementReason ? 'RETIREMENT' : 'DASHBOARD')
              }
              className="w-full min-h-[54px] px-4 rounded-2xl bg-[var(--t-g100)] hover:bg-[var(--t-g200)] flex items-center justify-between gap-2 text-left cursor-pointer t-tap"
            >
              <div className="min-w-0">
                <span className="block text-[14px] font-bold text-[var(--t-g900)] truncate">
                  {t('home.HeroSection.4', { name: career.name })}</span>
                <span className="block text-[12px] text-[var(--t-g600)] tabular-nums truncate">
                  {display(LEAGUE_CONFIG[career.league].shortName)} · {display(career.team.shortName)} · OVR {career.ovr}
                </span>
              </div>
              <ChevronRight className="w-5 h-5 text-[var(--t-g400)] shrink-0" />
            </button>
          )}
        </div>
      </section>

      {/* 후원 배너는 영어판에만 노출합니다. 한국어판에서는 렌더링하지 않아 레이아웃이 그대로입니다. */}
      {getLocale() === 'en' && (
        <a
          href="https://buymeacoffee.com/bbin"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="home-buy-me-a-coffee-banner"
          className="min-h-[54px] px-4 py-3 rounded-2xl bg-[var(--t-accent-soft)] hover:bg-[var(--t-g200)] flex items-center justify-between gap-2 text-left cursor-pointer t-tap"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Coffee className="w-5 h-5 text-[var(--t-accent)] shrink-0" />
            <div className="min-w-0">
              <span className="block text-[14px] font-bold text-[var(--t-g900)]">
                {t('home.HeroSection.7')}
              </span>
              <span className="block text-[12px] text-[var(--t-g600)] truncate">
                {t('home.HeroSection.8')}
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[var(--t-g400)] shrink-0" />
        </a>
      )}

      {/* 올타임 베스트 5 하프코트 & 명예의 전당 */}
      <BestFiveCourt />
    </div>
  );
}
