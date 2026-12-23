'use client';

import { display } from '../../i18n/display';
import React, { useState } from 'react';
import { ChevronRight, Play, Trash2 } from 'lucide-react';
import { LEAGUE_CONFIG } from '../../data/leagues';
import {
  buildHofCompendium,
  LEGACY_TIER_CATALOG,
  normalizeRecordBook,
} from '../../engine/recordBookEngine';
import { getTraitInfo } from '../../engine/statCalculator';
import { useCareerStore } from '../../store/useCareerStore';
import { HallOfFameEntry, LeagueId, Position } from '../../types/game';
import { formatCurrencyDetailed } from '../../utils/formatters';
import { TeamEmblem } from '../common/TeamEmblem';
import { Modal, SelectiveResetModal } from '../common/Modal';
import { t } from '../../i18n';

const COURT_POSITIONS: {
  pos: Position;
  coordClass: string;
}[] = [
  { pos: 'PG', coordClass: 'top-[10%] left-1/2 -translate-x-1/2' },
  { pos: 'SG', coordClass: 'top-[34%] left-[21%] -translate-x-1/2' },
  { pos: 'SF', coordClass: 'top-[34%] left-[79%] -translate-x-1/2' },
  { pos: 'PF', coordClass: 'top-[64%] left-[27%] -translate-x-1/2' },
  { pos: 'C', coordClass: 'top-[64%] left-[73%] -translate-x-1/2' },
];

const COMPENDIUM_LEAGUES: LeagueId[] = [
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

export function BestFiveCourt() {
  const hofList = useCareerStore((s) => s.hofList);
  const recordBook = useCareerStore((s) => s.recordBook);
  const openHofRetrospective = useCareerStore((s) => s.openHofRetrospective);
  const removeHallOfFameEntry = useCareerStore((s) => s.removeHallOfFameEntry);
  const [selectedEntry, setSelectedEntry] = useState<HallOfFameEntry | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const closeEntry = () => {
    setSelectedEntry(null);
    setConfirmingRemove(false);
  };
  const [compendiumTab, setCompendiumTab] = useState<'TIERS' | 'RECORDS'>('TIERS');
  const [selectedRecordLeague, setSelectedRecordLeague] = useState<LeagueId>('NBA');
  const [showResetSheet, setShowResetSheet] = useState(false);

  const normalizedRecords = normalizeRecordBook(recordBook);
  const compendium = buildHofCompendium(hofList, normalizedRecords);

  const bestFiveByPos: Record<Position, HallOfFameEntry | null> = {
    PG: null,
    SG: null,
    SF: null,
    PF: null,
    C: null,
  };

  const placedPlayerIds = new Set<string>();
  for (const pos of ['PG', 'SG', 'SF', 'PF', 'C'] as Position[]) {
    const primaryMatch = hofList
      .filter((entry) => entry.primaryPos === pos && !placedPlayerIds.has(entry.id))
      .sort((a, b) => b.legacyScore - a.legacyScore)[0];

    if (primaryMatch) {
      bestFiveByPos[pos] = primaryMatch;
      placedPlayerIds.add(primaryMatch.id);
    }
  }

  const filledCount = Object.values(bestFiveByPos).filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* 1. 올타임 베스트 5 하프코트 */}
      <section className="t-card space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('home.BestFiveCourt.1')}</h2>
          <span className="text-[13px] font-semibold text-[var(--t-g500)] tabular-nums">
            {filledCount} / 5
          </span>
        </div>

        <div
          data-testid="best-five-halfcourt"
          className="relative w-full h-[340px] sm:h-[360px] rounded-[18px] bg-[var(--t-court-bg)] overflow-hidden select-none"
        >
          <svg
            viewBox="0 0 500 420"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <circle
              cx="250"
              cy="0"
              r="55"
              fill="none"
              stroke="var(--t-court-line)"
              strokeWidth="2"
            />
            <path
              d="M 45 420 L 45 290 A 210 205 0 0 1 455 290 L 455 420"
              fill="none"
              stroke="var(--t-court-line)"
              strokeWidth="2"
            />
            <rect
              x="170"
              y="230"
              width="160"
              height="190"
              fill="var(--t-court-paint)"
              stroke="var(--t-court-line)"
              strokeWidth="1.8"
            />
            <circle
              cx="250"
              cy="230"
              r="55"
              fill="none"
              stroke="var(--t-court-line)"
              strokeWidth="1.8"
              strokeDasharray="6 6"
            />
            <line
              x1="215"
              y1="392"
              x2="285"
              y2="392"
              stroke="var(--t-accent)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle
              cx="250"
              cy="376"
              r="11"
              fill="none"
              stroke="var(--t-accent)"
              strokeWidth="2.8"
            />
          </svg>

          {COURT_POSITIONS.map(({ pos, coordClass }) => {
            const player = bestFiveByPos[pos];
            return (
              <div
                key={pos}
                className={`absolute ${coordClass} w-[124px] sm:w-[138px]`}
              >
                {player ? (
                  <button
                    type="button"
                    onClick={() => setSelectedEntry(player)}
                    className="w-full rounded-2xl bg-[var(--t-card)] px-2.5 py-2 shadow-sm text-left cursor-pointer t-tap ring-1 ring-[var(--t-accent)]/40"
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-[11px] font-bold text-[var(--t-accent-ink)]">
                        {pos}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--t-g900)] tabular-nums">
                        {player.peakOvr}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <TeamEmblem team={player.iconicTeam} size="xs" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-bold text-[var(--t-g900)] truncate">
                          {player.name}
                        </p>
                        <p className="text-[10px] text-[var(--t-g500)] truncate tabular-nums">
                          {player.careerAverages.ppg} PPG
                        </p>
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="w-full rounded-2xl bg-[var(--t-card)]/90 px-2.5 py-2.5 text-center border border-dashed border-[var(--t-g200)]">
                    <span className="block text-[12px] font-bold text-[var(--t-g700)]">
                      {pos}
                    </span>
                    <span className="block text-[10px] text-[var(--t-g400)] mt-0.5">{t('home.BestFiveCourt.2')}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. 명예의 전당 리스트 */}
      <section className="t-card space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('home.BestFiveCourt.3')}</h2>
          <span className="text-[13px] font-semibold text-[var(--t-g500)] tabular-nums">
            {t('home.BestFiveCourt.4', { length: hofList.length })}</span>
        </div>

        {hofList.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[14px] font-semibold text-[var(--t-g600)]">{t('home.BestFiveCourt.5')}</p>
            <p className="text-[12px] text-[var(--t-g400)] mt-1">{t('home.BestFiveCourt.6')}</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--t-g100)] -mx-2">
            {hofList.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedEntry(entry)}
                className="w-full min-h-[64px] px-2 py-2.5 rounded-2xl hover:bg-[var(--t-g50)] text-left flex items-center gap-3 cursor-pointer t-tap"
              >
                <span className="w-5 text-center text-[13px] font-bold text-[var(--t-g400)] tabular-nums shrink-0">
                  {idx + 1}
                </span>
                <TeamEmblem team={entry.iconicTeam} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[15px] font-bold text-[var(--t-g900)] truncate">
                      {entry.name}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--t-g500)] shrink-0 tabular-nums">
                      {entry.primaryPos} · {entry.peakOvr}
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--t-g500)] truncate tabular-nums">
                    {t('home.BestFiveCourt.7', { points: entry.totals.points.toLocaleString(), seasonsPlayed: entry.seasonsPlayed })}{entry.jerseyRetired ? t('home.BestFiveCourt.8') : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[14px] font-bold text-[var(--t-g900)] tabular-nums">
                    {entry.legacyScore.toLocaleString()}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--t-g400)]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 3. 명예의 전당 도감 & 역대 리그 기록실 */}
      <section data-testid="hof-compendium-card" className="t-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)] truncate">{t('home.BestFiveCourt.9')}</h2>
            <span className="block text-[12px] font-semibold text-[var(--t-g500)] tabular-nums">{t('home.BestFiveCourt.10', { userBrokenRecordsCount: compendium.userBrokenRecordsCount, totalRecordSlots: compendium.totalRecordSlots })}
            </span>
          </div>
          <button
            type="button"
            data-testid="open-selective-reset-btn"
            onClick={() => setShowResetSheet(true)}
            className="min-h-[40px] px-3 rounded-xl bg-[var(--t-g100)] hover:bg-[var(--t-g200)]/80 text-[12px] font-semibold text-[var(--t-g600)] hover:text-[var(--t-up)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer t-tap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('home.BestFiveCourt.11')}</span>
          </button>
        </div>

        {/* 4열 도감 달성 지표 */}
        <div className="grid grid-cols-4 pt-3 border-t border-[var(--t-g100)] text-center gap-1 tabular-nums">
          <div>
            <span className="block text-[17px] font-bold text-[var(--t-g900)]">
              {compendium.bestFiveFilled}/5
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('home.BestFiveCourt.12')}</span>
          </div>
          <div>
            <span className="block text-[17px] font-bold text-[var(--t-accent)]">
              {compendium.unlockedTierCount}/{compendium.totalTiers}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('home.BestFiveCourt.13')}</span>
          </div>
          <div>
            <span className="block text-[17px] font-bold text-[var(--t-gold)]">
              {compendium.retiredJerseysCount}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('home.BestFiveCourt.14')}</span>
          </div>
          <div>
            <span className="block text-[17px] font-bold text-[var(--t-ok)]">
              {compendium.userBrokenRecordsCount}
            </span>
            <span className="text-[11px] text-[var(--t-g500)]">{t('home.BestFiveCourt.15')}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--t-g100)] text-[13px] font-semibold">
          <button
            type="button"
            onClick={() => setCompendiumTab('TIERS')}
            className={`min-h-[40px] rounded-xl transition cursor-pointer ${
              compendiumTab === 'TIERS'
                ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                : 'text-[var(--t-g500)]'
            }`}
          >{t('home.BestFiveCourt.13')}</button>
          <button
            type="button"
            data-testid="home-records-tab"
            onClick={() => setCompendiumTab('RECORDS')}
            className={`min-h-[40px] rounded-xl transition cursor-pointer ${
              compendiumTab === 'RECORDS'
                ? 'bg-[var(--t-card)] text-[var(--t-g900)]'
                : 'text-[var(--t-g500)]'
            }`}
          >{t('home.BestFiveCourt.16')}</button>
        </div>

        {compendiumTab === 'TIERS' ? (
          <div className="space-y-3">
            <div className="divide-y divide-[var(--t-g100)]">
              {LEGACY_TIER_CATALOG.map((tier) => {
                const count = compendium.tiersUnlocked[tier.id] || 0;
                const unlocked = count > 0;
                return (
                  <div
                    key={tier.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span
                        className={`block text-[14px] font-bold truncate ${
                          unlocked ? 'text-[var(--t-g900)]' : 'text-[var(--t-g400)]'
                        }`}
                      >
                        {display(tier.title)}
                      </span>
                      <span className="block text-[12px] text-[var(--t-g500)] leading-snug">
                        {display(tier.criteria)}
                      </span>
                    </div>
                    <span
                      className={`text-[12px] font-bold tabular-nums shrink-0 ${
                        unlocked ? 'text-[var(--t-accent-ink)]' : 'text-[var(--t-g400)]'
                      }`}
                    >
                      {unlocked ? t('home.BestFiveCourt.17', { count }) : t('home.BestFiveCourt.18')}
                    </span>
                  </div>
                );
              })}
            </div>

            {compendium.retiredTeams.length > 0 && (
              <div className="pt-3 border-t border-[var(--t-g100)] space-y-1">
                <span className="text-[12px] font-bold text-[var(--t-gold)]">{t('home.BestFiveCourt.19')}</span>
                <p className="text-[13px] text-[var(--t-g700)] leading-relaxed">
                  {compendium.retiredTeams.join(' · ')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {COMPENDIUM_LEAGUES.map((lg) => {
                const selected = selectedRecordLeague === lg;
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
              {normalizedRecords[selectedRecordLeague].map((rec) => {
                const isInt = rec.unit === '점' || rec.unit === '회';
                const formatted = isInt
                  ? `${rec.value.toLocaleString()}${display(rec.unit)}`
                  : `${rec.value.toFixed(1)} ${display(rec.unit)}`;
                return (
                  <div
                    key={rec.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="block text-[14px] font-bold text-[var(--t-g900)] truncate">
                        {display(rec.label)}
                      </span>
                      <span className="block text-[12px] text-[var(--t-g500)] truncate">
                        {rec.isUserRecord && (
                          <span className="font-bold text-[var(--t-accent-ink)] mr-1">{t('home.BestFiveCourt.20')}</span>
                        )}
                        {rec.isUserRecord ? rec.holderName : display(rec.holderName)} · {display(rec.teamName)} ({rec.year})
                      </span>
                    </div>
                    <span
                      className={`text-[14px] font-bold tabular-nums shrink-0 ${
                        rec.isUserRecord
                          ? 'text-[var(--t-accent)]'
                          : 'text-[var(--t-g900)]'
                      }`}
                    >
                      {formatted}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selectedEntry)}
        title={
          selectedEntry
            ? `#${selectedEntry.jerseyNumber} ${selectedEntry.name}`
            : ''
        }
        subtitle={
          selectedEntry
            ? `${selectedEntry.primaryPos} · ${display(selectedEntry.legacyTitle)}`
            : undefined
        }
        onClose={closeEntry}
      >
        {selectedEntry && (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <TeamEmblem team={selectedEntry.iconicTeam} size="lg" />
              <div className="min-w-0">
                <p className="text-[16px] font-bold text-[var(--t-g900)] truncate">
                  {display(selectedEntry.iconicTeam.name)}
                </p>
                <p className="text-[13px] font-semibold text-[var(--t-accent-ink)] mt-0.5">
                  {selectedEntry.jerseyRetired
                    ? t('home.BestFiveCourt.21', { jerseyNumber: selectedEntry.jerseyNumber })
                    : t('home.BestFiveCourt.22', { seasonsPlayed: selectedEntry.seasonsPlayed, finalAge: selectedEntry.finalAge })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 pt-4 border-t border-[var(--t-g100)] text-center tabular-nums">
              <div>
                <span className="block text-[20px] font-bold text-[var(--t-g900)]">
                  {selectedEntry.careerAverages.ppg}
                </span>
                <span className="text-[11px] font-medium text-[var(--t-g500)]">PPG</span>
              </div>
              <div>
                <span className="block text-[20px] font-bold text-[var(--t-g900)]">
                  {selectedEntry.careerAverages.rpg}
                </span>
                <span className="text-[11px] font-medium text-[var(--t-g500)]">RPG</span>
              </div>
              <div>
                <span className="block text-[20px] font-bold text-[var(--t-g900)]">
                  {selectedEntry.careerAverages.apg}
                </span>
                <span className="text-[11px] font-medium text-[var(--t-g500)]">APG</span>
              </div>
            </div>

            <div className="divide-y divide-[var(--t-g100)] border-y border-[var(--t-g100)] text-[14px]">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--t-g600)]">{t('home.BestFiveCourt.23')}</span>
                <span className="font-bold text-[var(--t-g900)] tabular-nums">
                  {t('home.BestFiveCourt.24', { points: selectedEntry.totals.points.toLocaleString(), gp: selectedEntry.totals.gp })}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--t-g600)]">{t('home.BestFiveCourt.25')}</span>
                <span className="font-bold text-[var(--t-gold)] tabular-nums">
                  {selectedEntry.totals.championships} / {selectedEntry.totals.mvps} /{' '}
                  {selectedEntry.totals.allStars}
                </span>
              </div>
              {((selectedEntry.totals.nbaFinalsMvps || 0) > 0 ||
                (selectedEntry.totals.kblFinalsMvps || 0) > 0) && (
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[var(--t-g600)]">{t('home.BestFiveCourt.26')}</span>
                  <span className="font-bold text-[var(--t-accent-ink)] tabular-nums">
                    {[
                      (selectedEntry.totals.nbaFinalsMvps || 0) > 0
                        ? t('home.BestFiveCourt.27', { nbaFinalsMvps: (selectedEntry.totals.nbaFinalsMvps) ?? '' })
                        : null,
                      (selectedEntry.totals.kblFinalsMvps || 0) > 0
                        ? t('home.BestFiveCourt.28', { kblFinalsMvps: (selectedEntry.totals.kblFinalsMvps) ?? '' })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              )}
              {selectedEntry.totals.internationalMedals &&
                selectedEntry.totals.internationalMedals.gold +
                  selectedEntry.totals.internationalMedals.silver +
                  selectedEntry.totals.internationalMedals.bronze >
                  0 && (
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--t-g600)]">{t('home.BestFiveCourt.29')}</span>
                    <span className="font-bold text-[var(--t-ok)] tabular-nums">{t('home.BestFiveCourt.30', { gold: selectedEntry.totals.internationalMedals.gold, silver: selectedEntry.totals.internationalMedals.silver, bronze: selectedEntry.totals.internationalMedals.bronze, v: (selectedEntry.totals.internationalMvps || 0) > 0
                        ? ` (MVP ${selectedEntry.totals.internationalMvps})`
                        : '' })}
                    </span>
                  </div>
                )}
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--t-g600)]">{t('home.BestFiveCourt.31')}</span>
                <span className="font-bold text-[var(--t-g900)] tabular-nums">
                  {formatCurrencyDetailed(selectedEntry.careerEarnings || 0)}
                </span>
              </div>
              {selectedEntry.traits && selectedEntry.traits.length > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[var(--t-g600)] shrink-0">{t('home.BestFiveCourt.32')}</span>
                  <span className="font-semibold text-[var(--t-g800)] text-right truncate">
                    {selectedEntry.traits
                      .map((tId) => display(getTraitInfo(tId).name))
                      .join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">
              {selectedEntry.epitaph}
            </p>

            <button
              type="button"
              data-testid="open-hof-retrospective-btn"
              onClick={() => {
                const entryId = selectedEntry.id;
                closeEntry();
                openHofRetrospective(entryId);
              }}
              className="t-cta gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t('home.BestFiveCourt.33')}</span>
            </button>

            {!confirmingRemove ? (
              <button
                type="button"
                data-testid="request-hof-remove-btn"
                onClick={() => setConfirmingRemove(true)}
                className="t-cta-sub gap-1.5 hover:text-[var(--t-up)]"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('home.BestFiveCourt.34')}</span>
              </button>
            ) : (
              <div className="p-4 rounded-2xl bg-[var(--t-g100)] space-y-3">
                <p className="text-[14px] font-bold text-[var(--t-up)]">
                  {t('home.BestFiveCourt.35', { name: selectedEntry.name })}</p>
                <p className="text-[12px] text-[var(--t-g600)] leading-relaxed">{t('home.BestFiveCourt.36')}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingRemove(false)}
                    className="t-cta-sub"
                  >{t('home.BestFiveCourt.37')}</button>
                  <button
                    type="button"
                    data-testid="confirm-hof-remove-btn"
                    onClick={() => {
                      removeHallOfFameEntry(selectedEntry.id);
                      closeEntry();
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-[var(--t-up)] text-white text-[14px] font-bold cursor-pointer t-tap"
                  >{t('home.BestFiveCourt.38')}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <SelectiveResetModal
        open={showResetSheet}
        onClose={() => setShowResetSheet(false)}
      />
    </div>
  );
}
