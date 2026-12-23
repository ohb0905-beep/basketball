'use client';

import { X } from 'lucide-react';
import {
  useCareerStore,
} from '../../../store/useCareerStore';
import {
  InternationalTournamentRecord,
  CareerState,
} from '../../../types/game';
import { display } from '../../../i18n/display';
import { internationalSummary } from '../../../i18n/live';
import { t } from '../../../i18n';

function getInternationalResultLabel(
  result: InternationalTournamentRecord['result']
): string {
  if (result === 'GOLD') return t('dashboard.season.InternationalSummaryCard.1');
  if (result === 'SILVER') return t('dashboard.season.InternationalSummaryCard.2');
  if (result === 'BRONZE') return t('dashboard.season.InternationalSummaryCard.3');
  if (result === 'FOURTH') return t('dashboard.season.InternationalSummaryCard.4');
  if (result === 'QUARTERFINAL') return t('dashboard.season.InternationalSummaryCard.5');
  return t('dashboard.season.InternationalSummaryCard.6');
}

export function InternationalSummaryCard({
  career,
}: {
  career: CareerState;
}) {
  const dismissInternationalSummary = useCareerStore((s) => s.dismissInternationalSummary);
  const seasonPhase = career.seasonPhase ?? 'REGULAR_SEASON';

  return (
    <>
      {career.offseasonLocked &&
        career.lastInternationalSummary &&
        seasonPhase !== 'LIVE_FINAL_BROADCAST' && (
          <section
            data-testid="international-summary-card"
            className="t-card space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[12px] font-bold text-[var(--t-accent-ink)]">{t('dashboard.season.InternationalSummaryCard.7', { year: career.lastInternationalSummary.year })}
                </span>
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)] mt-0.5 truncate">
                  {display(career.lastInternationalSummary.tournamentName)} ·{' '}
                  {getInternationalResultLabel(career.lastInternationalSummary.result)}
                </h2>
              </div>
              <button
                type="button"
                onClick={dismissInternationalSummary}
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[var(--t-g400)] hover:text-[var(--t-g800)] cursor-pointer t-tap shrink-0"
                aria-label={t('dashboard.season.InternationalSummaryCard.8')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13px] text-[var(--t-g700)] leading-relaxed">
              {internationalSummary(career.lastInternationalSummary)}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-bold tabular-nums">
              <span className="text-[var(--t-g900)]">{t('dashboard.season.InternationalSummaryCard.9', { avgPts: career.lastInternationalSummary.avgPts.toFixed(1), avgReb: career.lastInternationalSummary.avgReb.toFixed(1), avgAst: career.lastInternationalSummary.avgAst.toFixed(1) })}</span>
              {career.lastInternationalSummary.wonMvp && (
                <span className="text-[var(--t-gold)]">{t('dashboard.season.InternationalSummaryCard.10')}</span>
              )}
              {career.lastInternationalSummary.grantedMilitaryExemption && (
                <span className="text-[var(--t-ok)]">{t('dashboard.season.InternationalSummaryCard.11')}</span>
              )}
              {!career.lastInternationalSummary.grantedMilitaryExemption &&
                !career.militaryExempt &&
                career.militaryServiceSeasonsLeft === 0 &&
                (career.lastInternationalSummary.tournamentType === 'ASIA_CUP' ||
                  career.lastInternationalSummary.tournamentType ===
                    'FIBA_WORLD_CUP') && (
                  <span className="text-[var(--t-g500)] font-medium">{t('dashboard.season.InternationalSummaryCard.12')}</span>
                )}
            </div>

            {career.lastInternationalSummary.matches.length > 0 && (
              <div className="divide-y divide-[var(--t-g100)] border-t border-[var(--t-g100)] text-[12px] tabular-nums">
                {career.lastInternationalSummary.matches.map((m, idx) => (
                  <div
                    key={`${display(m.stageLabel)}-${idx}`}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-[var(--t-g600)] truncate">
                      {display(m.stageLabel)} · vs {display(m.opponentName)}
                    </span>
                    <span
                      className={`font-bold shrink-0 ${
                        m.won ? 'text-[var(--t-ok)]' : 'text-[var(--t-up)]'
                      }`}
                    >
                      {m.korScore}:{m.oppScore} ({m.won ? t('dashboard.season.InternationalSummaryCard.14') : t('dashboard.season.InternationalSummaryCard.15')}{t('dashboard.season.InternationalSummaryCard.13', { playerPts: m.playerPts })}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
    </>
  );
}
