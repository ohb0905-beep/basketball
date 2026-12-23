'use client';

import { seasonLine } from '../../../i18n/season';
import { display } from '../../../i18n/display';
import React, { useState } from 'react';
import { LEAGUE_CONFIG } from '../../../data/leagues';
import { Modal } from '../../common/Modal';
import { CareerState } from '../../../types/game';
import { t } from '../../../i18n';

export function SeasonDetailSheet({
  career,
  showDetailSheet,
  setShowDetailSheet,
}: {
  career: CareerState;
  showDetailSheet: boolean;
  setShowDetailSheet: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [standingsConfTab, setStandingsConfTab] = useState<
    'ALL' | 'EAST' | 'WEST'
  >('ALL');
  const leagueInfo = LEAGUE_CONFIG[career.league];
  const lastSeason =
    career.seasonLogs.length > 0
      ? career.seasonLogs[career.seasonLogs.length - 1]
      : null;

  const standings = career.currentStandings || [];
  const hasConferenceStandings =
    career.league === 'NBA' ||
    career.league === 'GLEAGUE' ||
    career.league === 'B_LEAGUE';
  const filteredStandings =
    hasConferenceStandings && standingsConfTab !== 'ALL'
      ? standings
          .filter(
            (s) => (s.conference || s.team.conference) === standingsConfTab
          )
          .sort(
            (a, b) => (a.conferenceRank || a.rank) - (b.conferenceRank || b.rank)
          )
      : standings;

  return (
    <>
      <Modal
        open={showDetailSheet && Boolean(lastSeason)}
        title={lastSeason ? t('dashboard.season.SeasonDetailSheet.1', { year: lastSeason.year }) : ''}
        subtitle={
          lastSeason
            ? t('dashboard.season.SeasonDetailSheet.2', { name: display(leagueInfo.name), wins: lastSeason.wins, losses: lastSeason.losses })
            : undefined
        }
        onClose={() => setShowDetailSheet(false)}
      >
        {lastSeason && (
          <div className="space-y-5">
            <div className="divide-y divide-[var(--t-g100)] text-[14px]">
              {[
                {
                  label: t('dashboard.season.SeasonDetailSheet.3'),
                  val:
                    lastSeason.injuredGamesMissed > 0
                      ? t('dashboard.season.SeasonDetailSheet.injuredGamesLine', {
                          gp: lastSeason.gp,
                          severity:
                            lastSeason.injurySeverity === 'MAJOR'
                              ? t('dashboard.season.SeasonDetailSheet.4')
                              : lastSeason.injurySeverity === 'MODERATE'
                              ? t('dashboard.season.SeasonDetailSheet.5')
                              : t('dashboard.season.SeasonDetailSheet.6'),
                          label: lastSeason.injuryLabel ? ` · ${display(lastSeason.injuryLabel)}` : '',
                          missed: lastSeason.injuredGamesMissed,
                        })
                      : `${lastSeason.gp}G`,
                },
                ...(lastSeason.injuryPermanentPhyPenalty &&
                lastSeason.injuryPermanentPhyPenalty > 0
                  ? [
                      {
                        label: t('dashboard.season.SeasonDetailSheet.7'),
                        val: t('dashboard.season.SeasonDetailSheet.8', { injuryPermanentPhyPenalty: lastSeason.injuryPermanentPhyPenalty, v: lastSeason.age >= 34 ? ', DEF -1' : '' }),
                      },
                    ]
                  : []),
                { label: t('dashboard.season.SeasonDetailSheet.9'), val: t('dashboard.season.SeasonDetailSheet.10', { mpg: lastSeason.mpg.toFixed(1) }) },
                {
                  label: t('dashboard.season.SeasonDetailSheet.11'),
                  val: `${lastSeason.spg.toFixed(1)} / ${lastSeason.bpg.toFixed(1)}`,
                },
                { label: t('dashboard.season.SeasonDetailSheet.12'), val: `${lastSeason.tpPct.toFixed(1)}%` },
                {
                  label: t('dashboard.season.SeasonDetailSheet.13'),
                  val: t('dashboard.season.SeasonDetailSheet.14', { singleGameHighPts: lastSeason.singleGameHighPts }),
                },
                { label: t('dashboard.season.SeasonDetailSheet.15'), val: `${lastSeason.ovr} · ${display(lastSeason.role)}` },
              ].map((row) => (
                <div
                  key={row.label}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-[var(--t-g600)]">{row.label}</span>
                  <span className="font-bold text-[var(--t-g900)] tabular-nums">
                    {row.val}
                  </span>
                </div>
              ))}
            </div>

            {lastSeason.narrativeLog.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[13px] font-bold text-[var(--t-g600)]">{t('dashboard.season.SeasonDetailSheet.16')}</h4>
                <ul className="space-y-1.5 text-[13px] text-[var(--t-g700)]">
                  {lastSeason.narrativeLog.map((line, idx) => (
                    <li
                      key={idx}
                      className="px-3.5 py-2.5 rounded-xl bg-[var(--t-g100)] leading-snug"
                    >
                      {seasonLine(line, lastSeason)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {standings.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[14px] font-bold text-[var(--t-g900)]">{t('dashboard.season.SeasonDetailSheet.17')}</h4>
                  {hasConferenceStandings && (
                    <div className="inline-flex rounded-xl bg-[var(--t-g100)] p-0.5 text-[12px] font-semibold">
                      {(
                        [
                          { id: 'ALL', label: t('dashboard.season.SeasonDetailSheet.18') },
                          { id: 'EAST', label: t('dashboard.season.SeasonDetailSheet.19') },
                          { id: 'WEST', label: t('dashboard.season.SeasonDetailSheet.20') },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setStandingsConfTab(tab.id)}
                          className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                            standingsConfTab === tab.id
                              ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                              : 'text-[var(--t-g500)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[var(--t-g100)] text-[13px] tabular-nums">
                  {filteredStandings.map((row) => (
                    <div
                      key={row.team.id}
                      className={`py-2.5 px-2 rounded-xl flex items-center justify-between gap-2 ${
                        row.isPlayerTeam
                          ? 'bg-[var(--t-accent-soft)] font-bold text-[var(--t-g900)]'
                          : 'text-[var(--t-g700)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 text-center font-bold text-[var(--t-g500)] shrink-0">
                          {hasConferenceStandings && standingsConfTab !== 'ALL'
                            ? row.conferenceRank || row.rank
                            : row.rank}
                        </span>
                        <span className="truncate">{display(row.team.name)}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-semibold">
                          {row.wins}-{row.losses}
                        </span>
                        <span
                          className={`text-[11px] font-bold w-8 text-right ${
                            row.playInQualified
                              ? 'text-[var(--t-gold)]'
                              : row.qualifiedPlayoffs
                              ? 'text-[var(--t-accent-ink)]'
                              : 'text-[var(--t-g400)]'
                          }`}
                        >
                          {row.playInQualified
                            ? 'PI'
                            : row.qualifiedPlayoffs
                            ? 'PO'
                            : '-'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
