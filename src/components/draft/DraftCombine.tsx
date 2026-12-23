'use client';

import React from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useCareerStore } from '../../store/useCareerStore';
import { PlayerStats } from '../../types/game';
import { t } from '../../i18n';

const COMBINE_DRILLS: {
  id: string;
  title: string;
  effect: string;
  statKey: keyof PlayerStats;
}[] = [
  {
    id: 'DRILL_SHOOTING',
    get title() { return t('draft.DraftCombine.1'); },
    get effect() { return t('draft.DraftCombine.2'); },
    statKey: 'out',
  },
  {
    id: 'DRILL_ATHLETIC',
    get title() { return t('draft.DraftCombine.3'); },
    get effect() { return t('draft.DraftCombine.4'); },
    statKey: 'phy',
  },
  {
    id: 'DRILL_SCRIMMAGE',
    get title() { return t('draft.DraftCombine.5'); },
    get effect() { return t('draft.DraftCombine.6'); },
    statKey: 'ply',
  },
];

export function DraftCombine() {
  const career = useCareerStore((s) => s.career);
  const runCombineDrill = useCareerStore((s) => s.runCombineDrill);
  const completeCombineInterview = useCareerStore((s) => s.completeCombineInterview);
  const withdrawFromDraft = useCareerStore((s) => s.withdrawFromDraft);
  const proceedToDraftLive = useCareerStore((s) => s.proceedToDraftLive);

  if (!career || !career.combineState) return null;

  const cs = career.combineState;
  const projectedRound =
    cs.projectedPick <= 30
      ? t('draft.DraftCombine.7')
      : cs.projectedPick <= 58
      ? t('draft.DraftCombine.8')
      : t('draft.DraftCombine.9');

  return (
    <div className="max-w-[560px] mx-auto px-4 pt-2 pb-28 space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={withdrawFromDraft}
          className="min-h-[40px] -ml-2 px-2 inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--t-g600)] hover:text-[var(--t-g900)] cursor-pointer t-tap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('draft.DraftCombine.10')}</span>
        </button>
        <span className="text-[12px] font-semibold text-[var(--t-g500)] tabular-nums">
          {t('draft.DraftCombine.11', { seasonYear: career.seasonYear })}</span>
      </div>

      {/* 예상 지명 순위 카드 */}
      <section className="t-card space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <span className="text-[12px] font-bold text-[var(--t-accent-ink)]">{t('draft.DraftCombine.12')}</span>
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[var(--t-g900)] mt-0.5">{t('draft.DraftCombine.13', { projectedPick: cs.projectedPick })}</h1>
          </div>
          <span className="text-[14px] font-bold text-[var(--t-g600)] shrink-0">
            {projectedRound}
          </span>
        </div>
        <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">
          {cs.scoutingReport}
        </p>
      </section>

      {/* 1. 드릴 측정 */}
      <section className="t-card space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[16px] font-bold text-[var(--t-g900)]">{t('draft.DraftCombine.14')}</h2>
          <span className="text-[12px] font-semibold text-[var(--t-g500)] tabular-nums">
            {cs.completedDrills.length} / 2
          </span>
        </div>

        <div className="divide-y divide-[var(--t-g100)] -mx-2">
          {COMBINE_DRILLS.map((drill) => {
            const done = cs.completedDrills.includes(drill.id);
            const disabled = done || cs.completedDrills.length >= 2;
            return (
              <button
                key={drill.id}
                type="button"
                disabled={disabled}
                onClick={() => runCombineDrill(drill.id, drill.title, drill.statKey)}
                className={`w-full min-h-[60px] px-2.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left t-tap ${
                  done
                    ? 'bg-[var(--t-ok-soft)]'
                    : disabled
                    ? 'opacity-45 cursor-not-allowed'
                    : 'hover:bg-[var(--t-g50)] cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-[15px] font-bold text-[var(--t-g900)]">
                    {drill.title}
                  </span>
                  <span className="block text-[12px] text-[var(--t-g500)]">
                    {drill.effect}
                  </span>
                </div>
                {done ? (
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--t-ok)] shrink-0">
                    <Check className="w-4 h-4" />{' '}{t('draft.DraftCombine.15')}</span>
                ) : (
                  <span className="text-[13px] font-bold text-[var(--t-accent-ink)] shrink-0">{t('draft.DraftCombine.16')}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 구단 단장 인터뷰 */}
      <section className="t-card space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[16px] font-bold text-[var(--t-g900)]">{t('draft.DraftCombine.17')}</h2>
          {cs.interviewCompleted && (
            <span className="text-[12px] font-bold text-[var(--t-ok)]">{t('draft.DraftCombine.15')}</span>
          )}
        </div>

        <div className="space-y-2">
          {[
            {
              id: 'CONFIDENT' as const,
              label: t('draft.DraftCombine.18'),
              quote: t('draft.DraftCombine.19'),
            },
            {
              id: 'TEAM_FIRST' as const,
              label: t('draft.DraftCombine.20'),
              quote: t('draft.DraftCombine.21'),
            },
            {
              id: 'ANALYTICAL' as const,
              label: t('draft.DraftCombine.22'),
              quote: t('draft.DraftCombine.23'),
            },
          ].map((ans) => (
            <button
              key={ans.id}
              type="button"
              disabled={cs.interviewCompleted}
              onClick={() => completeCombineInterview(ans.id)}
              className="w-full p-3.5 rounded-2xl bg-[var(--t-g100)] hover:bg-[var(--t-accent-soft)] disabled:opacity-45 text-left cursor-pointer t-tap space-y-0.5"
            >
              <div className="text-[14px] font-bold text-[var(--t-g900)]">
                {ans.label}
              </div>
              <p className="text-[12px] text-[var(--t-g600)]">{ans.quote}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 하단 고정 CTA 도크 */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 pt-4 px-4 pb-safe"
        style={{
          background:
            'linear-gradient(to top, var(--t-dock-fade) 72%, transparent)',
        }}
      >
        <div className="max-w-[528px] mx-auto">
          <button
            type="button"
            onClick={proceedToDraftLive}
            className="t-cta"
          >{t('draft.DraftCombine.24')}</button>
        </div>
      </div>
    </div>
  );
}
