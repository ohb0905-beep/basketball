'use client';

import { display } from '../../i18n/display';
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCareerStore } from '../../store/useCareerStore';
import { TeamEmblem } from '../common/TeamEmblem';
import { t } from '../../i18n';

export function DraftLiveStage() {
  const career = useCareerStore((s) => s.career);
  const finalizeDraftSigning = useCareerStore((s) => s.finalizeDraftSigning);
  const prefersReducedMotion = useReducedMotion() ?? false;

  const [stage, setStage] = useState<0 | 1 | 2 | 3>(prefersReducedMotion ? 3 : 0);
  const [tickerPick, setTickerPick] = useState(1);

  const dr = career?.draftResult;
  const targetPick = dr?.pickNumber ?? (dr?.draftType === 'KBL' ? 20 : 60);

  useEffect(() => {
    if (stage !== 0) return;
    const stopAt = Math.max(1, targetPick - 1);
    if (tickerPick >= stopAt) {
      const t = setTimeout(() => setStage(1), 400);
      return () => clearTimeout(t);
    }
    const step = Math.max(1, Math.ceil((stopAt - tickerPick) / 6));
    const timer = setTimeout(() => {
      setTickerPick((prev) => Math.min(stopAt, prev + step));
    }, 100);
    return () => clearTimeout(timer);
  }, [stage, tickerPick, targetPick]);

  useEffect(() => {
    if (stage === 1) {
      const t = setTimeout(() => setStage(2), 850);
      return () => clearTimeout(t);
    }
    if (stage === 2) {
      const t = setTimeout(() => setStage(3), 1000);
      return () => clearTimeout(t);
    }
  }, [stage]);

  if (!career || !dr) return null;

  const isKbl = dr.draftType === 'KBL';
  const isFirstRound = dr.round === 1 && dr.pickNumber !== null && dr.pickNumber <= 30;
  const isSecondRound = dr.round === 2 && dr.pickNumber !== null && dr.pickNumber > 30;
  const isUndrafted = dr.pickNumber === null;
  const twoWayTargetTeam = dr.draftedTeam || dr.twoWayOfferTeam;

  return (
    <div className="max-w-[560px] mx-auto space-y-3">
      <section className="t-card text-center space-y-6">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--t-g100)]">
          <span className="text-[12px] font-bold text-[var(--t-accent-ink)]">
            {isKbl ? t('draft.DraftLiveStage.1') : 'NBA DRAFT LIVE'}
          </span>

          {stage < 3 && (
            <button
              type="button"
              onClick={() => setStage(3)}
              className="text-[12px] font-semibold text-[var(--t-g500)] hover:text-[var(--t-g900)] cursor-pointer"
            >{t('draft.DraftLiveStage.2')}</button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {stage === 0 && (
            <motion.div
              key="stage-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="py-12 space-y-3"
            >
              <span className="text-[12px] font-bold text-[var(--t-g500)] tracking-wider">
                DRAFT BOARD
              </span>
              <div className="text-[52px] font-bold text-[var(--t-accent)] tabular-nums leading-none">
                #{tickerPick}
              </div>
              <p className="text-[14px] text-[var(--t-g600)]">{t('draft.DraftLiveStage.3')}</p>
            </motion.div>
          )}

          {stage === 1 && (
            <motion.div
              key="stage-1"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-14 space-y-2"
            >
              <h2 className="text-[22px] font-bold tracking-[-0.03em] text-[var(--t-g900)]">{t('draft.DraftLiveStage.4')}</h2>
              <p className="text-[14px] text-[var(--t-g500)]">{t('draft.DraftLiveStage.5')}</p>
            </motion.div>
          )}

          {stage === 2 && (
            <motion.div
              key="stage-2"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-12 space-y-3"
            >
              <span className="text-[12px] font-bold text-[var(--t-ok)]">
                OFFICIAL CALLOUT
              </span>
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.03em] text-[var(--t-g900)] leading-snug">
                {isUndrafted
                  ? t('draft.DraftLiveStage.6')
                  : isKbl
                  ? t('draft.DraftLiveStage.7', { pickNumber: (dr.pickNumber) ?? '', name: (dr.draftedTeam?.name) ?? '', name2: career.name })
                  : `“With the #${dr.pickNumber} pick, ${display(dr.draftedTeam?.name ?? '')} select ${career.name}!”`}
              </h2>
            </motion.div>
          )}

          {stage === 3 && (
            <motion.div
              key="stage-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="space-y-1">
                <span className="text-[12px] font-bold text-[var(--t-accent-ink)] tabular-nums">
                  {isUndrafted
                    ? 'UNDRAFTED'
                    : t('draft.DraftLiveStage.8', { draftType: dr.draftType, round: (dr.round) ?? '', pickNumber: (dr.pickNumber) ?? '' })}
                </span>
                <h1 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--t-g900)]">
                  {isUndrafted
                    ? t('draft.DraftLiveStage.9')
                    : t('draft.DraftLiveStage.10', { name: (dr.draftedTeam?.name) ?? '' })}
                </h1>
              </div>

              {dr.draftedTeam ? (
                <div className="p-5 rounded-2xl bg-[var(--t-g100)] flex flex-col items-center space-y-3">
                  <TeamEmblem team={dr.draftedTeam} size="xl" />
                  <div className="space-y-1">
                    <p className="text-[13px] font-semibold text-[var(--t-g600)] tabular-nums">
                      {t('draft.DraftLiveStage.11', { city: dr.draftedTeam.city, rating: dr.draftedTeam.rating })}
                      {dr.draftedTeam.conference
                        ? ` · ${dr.draftedTeam.conference === 'EAST' ? t('draft.DraftLiveStage.12') : t('draft.DraftLiveStage.13')}`
                        : ''}
                    </p>
                    <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">
                      {dr.draftedTeam.prestigeDesc}
                    </p>
                  </div>
                </div>
              ) : dr.twoWayOfferTeam ? (
                <div className="p-5 rounded-2xl bg-[var(--t-g100)] flex flex-col items-center space-y-2.5">
                  <TeamEmblem team={dr.twoWayOfferTeam} size="lg" />
                  <p className="text-[15px] font-bold text-[var(--t-g900)]">
                    {t('draft.DraftLiveStage.14', { name: dr.twoWayOfferTeam.name })}</p>
                  <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">{t('draft.DraftLiveStage.15')}</p>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-[var(--t-g100)] space-y-1.5">
                  <p className="text-[15px] font-bold text-[var(--t-g900)]">{t('draft.DraftLiveStage.16')}</p>
                  <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">{t('draft.DraftLiveStage.17')}</p>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                {isKbl && (
                  <button
                    type="button"
                    onClick={() => finalizeDraftSigning('KBL')}
                    className="t-cta"
                  >
                    {t('draft.DraftLiveStage.18', { shortName: display(dr.draftedTeam?.shortName ?? '') })}</button>
                )}

                {!isKbl && isFirstRound && (
                  <button
                    type="button"
                    onClick={() => finalizeDraftSigning('NBA_STANDARD')}
                    className="t-cta"
                  >{t('draft.DraftLiveStage.19')}</button>
                )}

                {!isKbl && (isSecondRound || isUndrafted) && (
                  <>
                    {twoWayTargetTeam && (
                      <button
                        type="button"
                        onClick={() => finalizeDraftSigning('TWO_WAY')}
                        className="t-cta"
                      >
                        {t('draft.DraftLiveStage.20', { shortName: display(twoWayTargetTeam.shortName) })}</button>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => finalizeDraftSigning('GLEAGUE')}
                        className="t-cta-sub"
                      >{t('draft.DraftLiveStage.21')}</button>
                      <button
                        type="button"
                        onClick={() => finalizeDraftSigning('KBL')}
                        className="t-cta-sub"
                      >{t('draft.DraftLiveStage.22')}</button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
