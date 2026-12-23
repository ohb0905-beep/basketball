'use client';

import { generatedName } from '../../i18n/awards';
import { display } from '../../i18n/display';
import React, { useState } from 'react';
import { LEAGUE_CONFIG } from '../../data/leagues';
import { getLeagueRecordChases } from '../../engine/recordBookEngine';
import { getAwardsByLeague } from '../../engine/seasonSimulator';
import { useCareerStore } from '../../store/useCareerStore';
import {
  InternationalTournamentRecord,
  LeagueId,
  SeasonBoxScore,
} from '../../types/game';
import { formatCurrencyCompact } from '../../utils/formatters';
import { t } from '../../i18n';

function getIntlResultLabel(result: InternationalTournamentRecord['result']): string {
  if (result === 'GOLD') return t('dashboard.HistoryTab.1');
  if (result === 'SILVER') return t('dashboard.HistoryTab.2');
  if (result === 'BRONZE') return t('dashboard.HistoryTab.3');
  if (result === 'FOURTH') return t('dashboard.HistoryTab.4');
  if (result === 'QUARTERFINAL') return t('dashboard.HistoryTab.5');
  return t('dashboard.HistoryTab.6');
}

const RECORD_LEAGUES: LeagueId[] = [
  'NBA',
  'KBL',
  'EUROLEAGUE',
  'NBL',
  'B_LEAGUE',
  'NCAA',
  'U_LEAGUE',
  'GLEAGUE',
  'HIGH_SCHOOL',
  'US_HIGH_SCHOOL',
];

function formatAwardsClean(log: SeasonBoxScore): string[] {
  const badges: string[] = [];
  if (log.wonChampionship) badges.push(t('dashboard.HistoryTab.7'));
  if (log.wonFinalsMvp) badges.push(t('dashboard.HistoryTab.8'));
  if (log.wonMvp) badges.push('MVP');
  if (log.wonDpoy) badges.push('DPOY');
  if (log.wonSixthMan) badges.push(t('dashboard.HistoryTab.9'));
  if (log.wonMip) badges.push('MIP');
  if (log.wonRookieOfYear) badges.push(t('dashboard.HistoryTab.10'));
  if (log.allLeagueTeam === 1) badges.push(t('dashboard.HistoryTab.11'));
  else if (log.allLeagueTeam === 2) badges.push(t('dashboard.HistoryTab.12'));
  else if (log.allLeagueTeam === 3) badges.push(t('dashboard.HistoryTab.13'));
  if (log.allStarSelected) badges.push(t('dashboard.HistoryTab.14'));
  return badges;
}

export function HistoryTab() {
  const career = useCareerStore((s) => s.career);
  const recordBook = useCareerStore((s) => s.recordBook);
  const [timelineTab, setTimelineTab] = useState<
    'SEASONS' | 'MILESTONES' | 'RECORDS'
  >('SEASONS');
  const [selectedRecordLeague, setSelectedRecordLeague] =
    useState<LeagueId | null>(null);

  if (!career) return null;

  const { seasonLogs, milestones, totals, careerHighs, rivals } = career;
  const leagueSummaries = getAwardsByLeague(seasonLogs);
  const activeRecordLeague = selectedRecordLeague || career.league;
  const recordChases = getLeagueRecordChases(
    recordBook,
    career,
    activeRecordLeague
  );

  const avgPpg = totals.gp > 0 ? (totals.points / totals.gp).toFixed(1) : '0.0';
  const avgRpg = totals.gp > 0 ? (totals.rebounds / totals.gp).toFixed(1) : '0.0';
  const avgApg = totals.gp > 0 ? (totals.assists / totals.gp).toFixed(1) : '0.0';

  return (
    <div className="space-y-3">
      {/* 1. 통산 누적 요약 */}
      <section className="t-card space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.HistoryTab.15')}</h2>
          <span className="text-[12px] text-[var(--t-g500)] tabular-nums">{t('dashboard.HistoryTab.16', { points: careerHighs.points })}</span>
        </div>

        {/* 오픈 4열 핵심 누적 스트립 */}
        <div className="grid grid-cols-4 pt-3 border-t border-[var(--t-g100)] text-center gap-1 tabular-nums">
          <div>
            <span className="block text-[18px] font-bold text-[var(--t-g900)]">
              {totals.points.toLocaleString()}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('dashboard.HistoryTab.17')}</span>
          </div>
          <div>
            <span className="block text-[18px] font-bold text-[var(--t-gold)]">
              {totals.championships}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('dashboard.HistoryTab.7')}</span>
          </div>
          <div>
            <span className="block text-[18px] font-bold text-[var(--t-accent)]">
              {totals.mvps}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">MVP</span>
          </div>
          <div>
            <span className="block text-[18px] font-bold text-[var(--t-g900)]">
              {formatCurrencyCompact(career.careerEarnings || 0)}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('dashboard.HistoryTab.18')}</span>
          </div>
        </div>

        {/* 평균 키-밸류 */}
        <div className="divide-y divide-[var(--t-g100)] border-t border-[var(--t-g100)] text-[14px]">
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[var(--t-g600)]">{t('dashboard.HistoryTab.19')}</span>
            <span className="font-bold text-[var(--t-g900)] tabular-nums">
              {t('dashboard.HistoryTab.20', { avgPpg, avgRpg, avgApg, gp: totals.gp })}</span>
          </div>
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[var(--t-g600)]">{t('dashboard.HistoryTab.21')}</span>
            <span className="font-semibold text-[var(--t-g800)] tabular-nums">{t('dashboard.HistoryTab.22', { v: totals.finalsMvps || 0, allStars: totals.allStars })}
            </span>
          </div>
          {leagueSummaries.map((ls) => (
            <div
              key={ls.league}
              className="py-2.5 flex items-center justify-between gap-2 text-[13px]"
            >
              <span className="font-semibold text-[var(--t-g700)]">
                {t('dashboard.HistoryTab.23', { leagueName: display(ls.leagueName), seasons: ls.seasons })}</span>
              <span className="text-[var(--t-g600)] tabular-nums text-right">
                {t('dashboard.HistoryTab.24', { points: ls.points.toLocaleString() })}{ls.championships > 0 ? t('dashboard.HistoryTab.25', { championships: ls.championships }) : ''}
                {ls.mvps > 0 ? ` · MVP ${ls.mvps}` : ''}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 1.5 국가대표 국제대회 이력 */}
      {((career.internationalHistory && career.internationalHistory.length > 0) ||
        career.nationalTeamRetired) && (
        <section
          data-testid="international-history-section"
          className="t-card space-y-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.HistoryTab.26')}</h2>
            <span className="text-[12px] font-semibold text-[var(--t-g500)] tabular-nums">
              {career.nationalTeamRetired
                ? t('dashboard.HistoryTab.28', { v: career.nationalTeamRetiredYear ?? career.seasonYear })
                : ''}{t('dashboard.HistoryTab.27', { v: totals.internationalCaps || 0, v2: totals.internationalMedals?.gold || 0, v3: totals.internationalMedals?.silver || 0, v4: totals.internationalMedals?.bronze || 0 })}
            </span>
          </div>

          {career.internationalHistory && career.internationalHistory.length > 0 ? (
            <div className="divide-y divide-[var(--t-g100)]">
              {career.internationalHistory.map((rec) => {
                const isGold = rec.result === 'GOLD';
                const isMedal =
                  rec.result === 'GOLD' ||
                  rec.result === 'SILVER' ||
                  rec.result === 'BRONZE';
                return (
                  <div key={rec.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[14px] font-bold text-[var(--t-g900)] truncate">
                        {rec.year} {display(rec.tournamentName)}
                      </span>
                      <span
                        className={`text-[13px] font-bold shrink-0 ${
                          isGold
                            ? 'text-[var(--t-gold)]'
                            : isMedal
                            ? 'text-[var(--t-accent-ink)]'
                            : 'text-[var(--t-g500)]'
                        }`}
                      >
                        {getIntlResultLabel(rec.result)}
                        {rec.wonMvp ? ' · MVP' : ''}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--t-g500)] tabular-nums">{t('dashboard.HistoryTab.29', { avgPts: rec.avgPts.toFixed(1), avgReb: rec.avgReb.toFixed(1), avgAst: rec.avgAst.toFixed(1), length: rec.matches.length })}{rec.grantedMilitaryExemption ? t('dashboard.HistoryTab.30') : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[13px] text-[var(--t-g500)] leading-relaxed">
              {career.nationalTeamRetirementNote ||
                t('dashboard.HistoryTab.31', { v: career.nationalTeamRetiredAge ?? career.age })}
            </p>
          )}
        </section>
      )}

      {/* 2. 드래프트 동기 라이벌 */}
      {rivals && rivals.length > 0 && (
        <section className="t-card space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.HistoryTab.32')}</h2>
            <span className="text-[12px] text-[var(--t-g500)] tabular-nums">
              {t('dashboard.HistoryTab.33', { length: rivals.length })}</span>
          </div>

          <div className="divide-y divide-[var(--t-g100)]">
            {rivals.map((rv) => (
              <div key={rv.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-bold text-[var(--t-g900)]">
                    {generatedName(rv.name)}{' '}
                    <span className="text-[12px] font-medium text-[var(--t-g500)]">
                      {rv.pos} · {display(rv.teamName)}
                    </span>
                  </span>
                  <span className="text-[13px] font-bold text-[var(--t-accent)] tabular-nums shrink-0">
                    OVR {rv.ovr}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--t-g600)] tabular-nums">
                  {t('dashboard.HistoryTab.34', { ppg: rv.ppg, rpg: rv.rpg, apg: rv.apg, championships: rv.championships, mvps: rv.mvps })}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. 시즌별 기록 · 연대기 · 역대 기록실 */}
      <section className="t-card space-y-4">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--t-g100)] text-[13px] font-semibold">
          <button
            type="button"
            onClick={() => setTimelineTab('SEASONS')}
            className={`min-h-[40px] rounded-xl transition cursor-pointer ${
              timelineTab === 'SEASONS'
                ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                : 'text-[var(--t-g500)]'
            }`}
          >{t('dashboard.HistoryTab.35', { length: seasonLogs.length })}</button>
          <button
            type="button"
            onClick={() => setTimelineTab('MILESTONES')}
            className={`min-h-[40px] rounded-xl transition cursor-pointer ${
              timelineTab === 'MILESTONES'
                ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                : 'text-[var(--t-g500)]'
            }`}
          >{t('dashboard.HistoryTab.36', { length: milestones.length })}</button>
          <button
            type="button"
            data-testid="history-records-tab"
            onClick={() => setTimelineTab('RECORDS')}
            className={`min-h-[40px] rounded-xl transition cursor-pointer ${
              timelineTab === 'RECORDS'
                ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                : 'text-[var(--t-g500)]'
            }`}
          >{t('dashboard.HistoryTab.37')}</button>
        </div>

        {timelineTab === 'SEASONS' ? (
          seasonLogs.length === 0 ? (
            <p className="text-[14px] text-[var(--t-g500)] py-8 text-center">{t('dashboard.HistoryTab.38')}</p>
          ) : (
            <div className="relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[var(--t-g100)]">
              {seasonLogs
                .slice()
                .reverse()
                .map((log: SeasonBoxScore) => {
                  const awards = formatAwardsClean(log);
                  const isHighlight = log.wonChampionship || log.wonMvp;
                  return (
                    <div key={log.seasonNumber} className="relative space-y-1.5">
                      <span
                        className={`absolute -left-5 top-1.5 w-[12px] h-[12px] rounded-full border-2 border-[var(--t-card)] ${
                          isHighlight
                            ? 'bg-[var(--t-gold)]'
                            : 'bg-[var(--t-accent)]'
                        }`}
                      />

                      <div className="flex items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[12px] font-bold text-[var(--t-g500)] tabular-nums">
                            {t('dashboard.HistoryTab.39', { year: log.year, age: log.age, v: display(LEAGUE_CONFIG[log.league]?.shortName || log.league) })}
                          </span>
                          <div className="text-[15px] font-bold text-[var(--t-g900)] truncate">
                            {display(log.teamName)}
                          </div>
                        </div>
                        <span className="text-[13px] font-bold text-[var(--t-accent)] tabular-nums shrink-0">
                          OVR {log.ovr}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] font-semibold text-[var(--t-g800)] tabular-nums">
                        <span>{log.ppg.toFixed(1)} PPG</span>
                        <span>{log.rpg.toFixed(1)} RPG</span>
                        <span>{log.apg.toFixed(1)} APG</span>
                        <span className="text-[var(--t-g500)] font-medium">
                          FG {log.fgPct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--t-g500)] tabular-nums">
                        <span>
                          {t('dashboard.HistoryTab.40', { wins: log.wins, losses: log.losses, v: display(log.playoffResult || '') || '-' })}
                        </span>
                        {awards.length > 0 && (
                          <span className="font-bold text-[var(--t-gold)]">
                            · {awards.join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )
        ) : timelineTab === 'MILESTONES' ? (
          <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[var(--t-g100)]">
            {milestones
              .slice()
              .reverse()
              .map((m) => (
                <div key={m.id} className="relative space-y-0.5">
                  <span className="absolute -left-5 top-1.5 w-[10px] h-[10px] rounded-full bg-[var(--t-g400)] border-2 border-[var(--t-card)]" />
                  <div className="text-[12px] font-semibold text-[var(--t-g500)] tabular-nums">
                    {t('dashboard.HistoryTab.41', { year: m.year, age: m.age, teamName: display(m.teamName) })}
                  </div>
                  <div className="text-[14px] font-bold text-[var(--t-g900)]">
                    {display(m.title)}
                  </div>
                  <p className="text-[13px] text-[var(--t-g600)] leading-snug">
                    {display(m.description)}
                  </p>
                </div>
              ))}
          </div>
        ) : (
          <div className="space-y-4">
            {/* 리그 필터 바 */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {RECORD_LEAGUES.map((lg) => {
                const selected = activeRecordLeague === lg;
                return (
                  <button
                    key={lg}
                    type="button"
                    onClick={() => setSelectedRecordLeague(lg)}
                    className={`min-h-[36px] px-3 rounded-xl text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer t-tap ${
                      selected
                        ? 'bg-[var(--t-g900)] text-[var(--t-card)]'
                        : 'bg-[var(--t-g100)] text-[var(--t-g600)]'
                    }`}
                  >
                    {display(LEAGUE_CONFIG[lg].shortName)}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-[var(--t-g100)]">
              {recordChases.map(({ entry, currentValue, progressPct, isAlreadyHolder }) => {
                const isInt = entry.unit === '점' || entry.unit === '회';
                const formattedTarget = isInt
                  ? `${entry.value.toLocaleString()}${display(entry.unit)}`
                  : `${entry.value.toFixed(1)} ${display(entry.unit)}`;
                const formattedCurr = isInt
                  ? `${currentValue.toLocaleString()}${display(entry.unit)}`
                  : `${currentValue.toFixed(1)} ${display(entry.unit)}`;

                return (
                  <div key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[14px] font-bold text-[var(--t-g900)]">
                        {display(entry.label)}
                      </span>
                      <span
                        className={`text-[15px] font-bold tabular-nums shrink-0 ${
                          entry.isUserRecord
                            ? 'text-[var(--t-accent)]'
                            : 'text-[var(--t-g900)]'
                        }`}
                      >
                        {formattedTarget}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--t-g500)]">
                      <span className="truncate">
                        {entry.isUserRecord && (
                          <span className="font-bold text-[var(--t-accent-ink)] mr-1">{t('dashboard.HistoryTab.42')}</span>
                        )}
                        {entry.isUserRecord ? entry.holderName : display(entry.holderName)} · {display(entry.teamName)} ({entry.year})
                      </span>
                      {currentValue > 0 && !isAlreadyHolder && (
                        <span className="tabular-nums shrink-0 font-semibold text-[var(--t-g700)]">{t('dashboard.HistoryTab.43', { formattedCurr })}
                        </span>
                      )}
                    </div>

                    {currentValue > 0 && (
                      <div className="w-full h-1.5 rounded-full bg-[var(--t-g100)] overflow-hidden">
                        <div
                          style={{ width: `${progressPct}%` }}
                          className={`h-full rounded-full ${
                            isAlreadyHolder
                              ? 'bg-[var(--t-gold)]'
                              : 'bg-[var(--t-accent)]'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
