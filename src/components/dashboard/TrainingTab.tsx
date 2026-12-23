'use client';

import { display } from '../../i18n/display';
import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { POSITION_HEIGHT_RANGES, POSITION_LABELS } from '../../data/archetypes';
import {
  RELATIONSHIP_LABELS,
  getEffectiveRelationships,
  getEffectiveStoryArcs,
} from '../../engine/progressionEngine';
import { getAgingPhaseInfo } from '../../engine/retirementEngine';
import { computeCareerMinutes } from '../../engine/seasonSimulator';
import {
  analyzePositionFit,
  calculateBiomechanicalProfile,
  calculateOvr,
  canSwitchToPosition,
  getBiomechanicalGrowthElasticity,
  getGrowthDnaInfo,
  getSpecialCampOptions,
} from '../../engine/statCalculator';
import { getEffectiveCashBalance, useCareerStore } from '../../store/useCareerStore';
import {
  PlayerStats,
  Position,
  RelationshipMetrics,
  StoryArcId,
  TrainingFocus,
  TrainingPresetId,
} from '../../types/game';
import { formatCurrencyDetailed } from '../../utils/formatters';
import { isKoreanNational } from '../../data/nationalities';
import { Modal, SelectionCheckCircle } from '../common/Modal';
import { getScoutingBalanceBadges } from '../create/PlayerCreator';
import { t } from '../../i18n';

const STAT_META: { key: keyof PlayerStats; label: string; code: string }[] = [
  { key: 'ins', get label() { return t('dashboard.TrainingTab.1'); }, code: 'INS' },
  { key: 'out', get label() { return t('dashboard.TrainingTab.2'); }, code: 'OUT' },
  { key: 'ply', get label() { return t('dashboard.TrainingTab.3'); }, code: 'PLY' },
  { key: 'def', get label() { return t('dashboard.TrainingTab.4'); }, code: 'DEF' },
  { key: 'reb', get label() { return t('dashboard.TrainingTab.5'); }, code: 'REB' },
  { key: 'phy', get label() { return t('dashboard.TrainingTab.6'); }, code: 'PHY' },
];

const TRAINING_PRESETS: {
  id: TrainingPresetId;
  label: string;
  desc: string;
  matchesFocus: (focus: TrainingFocus, pos: Position) => boolean;
}[] = [
  {
    id: 'SHOOTING_SPACING',
    get label() { return t('dashboard.TrainingTab.7'); },
    get desc() { return t('dashboard.TrainingTab.8'); },
    matchesFocus: (f) => f === 'OUTSIDE_SHOOTING',
  },
  {
    id: 'ALL_AROUND',
    get label() { return t('dashboard.TrainingTab.9'); },
    get desc() { return t('dashboard.TrainingTab.10'); },
    matchesFocus: (f) => f === 'BALANCED',
  },
  {
    id: 'DEFENSE_GLASS',
    get label() { return t('dashboard.TrainingTab.11'); },
    get desc() { return t('dashboard.TrainingTab.12'); },
    matchesFocus: (f, pos) =>
      pos === 'PF' || pos === 'C'
        ? f === 'REBOUND_POST'
        : f === 'DEFENSE_LOCKDOWN',
  },
  {
    id: 'PHYSICAL_ENGINE',
    get label() { return t('dashboard.TrainingTab.13'); },
    get desc() { return t('dashboard.TrainingTab.14'); },
    matchesFocus: (f) => f === 'PHYSICAL_CONDITIONING',
  },
];

const TRAINING_FOCUS_OPTIONS: {
  id: TrainingFocus;
  label: string;
  tag: string;
}[] = [
  { id: 'BALANCED', get label() { return t('dashboard.TrainingTab.15'); }, get tag() { return t('dashboard.TrainingTab.10'); } },
  { id: 'OUTSIDE_SHOOTING', get label() { return t('dashboard.TrainingTab.2'); }, get tag() { return t('dashboard.TrainingTab.16'); } },
  { id: 'INSIDE_SCORING', get label() { return t('dashboard.TrainingTab.17'); }, get tag() { return t('dashboard.TrainingTab.18'); } },
  { id: 'PLAYMAKING', get label() { return t('dashboard.TrainingTab.19'); }, get tag() { return t('dashboard.TrainingTab.20'); } },
  { id: 'DEFENSE_LOCKDOWN', get label() { return t('dashboard.TrainingTab.21'); }, get tag() { return t('dashboard.TrainingTab.22'); } },
  { id: 'REBOUND_POST', get label() { return t('dashboard.TrainingTab.23'); }, get tag() { return t('dashboard.TrainingTab.24'); } },
  { id: 'PHYSICAL_CONDITIONING', get label() { return t('dashboard.TrainingTab.25'); }, get tag() { return t('dashboard.TrainingTab.26'); } },
];

export function TrainingTab() {
  const career = useCareerStore((s) => s.career);
  const setTrainingFocus = useCareerStore((s) => s.setTrainingFocus);
  const applyTrainingPreset = useCareerStore((s) => s.applyTrainingPreset);
  const switchPrimaryPosition = useCareerStore((s) => s.switchPrimaryPosition);
  const unlockSecondaryPosition = useCareerStore((s) => s.unlockSecondaryPosition);
  const runSpecialCamp = useCareerStore((s) => s.runSpecialCamp);
  const declareNationalTeamRetirement = useCareerStore(
    (s) => s.declareNationalTeamRetirement
  );

  const [showPositionSheet, setShowPositionSheet] = useState(false);
  const [showNatRetireModal, setShowNatRetireModal] = useState(false);

  if (!career) return null;

  const rec = analyzePositionFit(
    career.stats,
    career.heightCm,
    career.primaryPos,
    career.secondaryPos,
    career.coachTrust
  );
  const dnaInfo = getGrowthDnaInfo(career.growthDna);
  const biomech = calculateBiomechanicalProfile(career.heightCm, career.primaryPos);
  const { overallBadge, reachBadge, agilityBadge } = getScoutingBalanceBadges(biomech);
  const elasticityMap = getBiomechanicalGrowthElasticity(
    career.heightCm,
    career.primaryPos,
    career.stats
  );
  const relationships = getEffectiveRelationships(career);
  const storyArcs = getEffectiveStoryArcs(career);
  // 1.2.0: 대한민국 국적이 아니면 국가대표·태극마크 관련 화면을 보여 주지 않습니다.
  const isKorean = isKoreanNational(career);
  const arcList = (Object.keys(storyArcs) as StoryArcId[])
    .filter((k) => isKorean || k !== 'NATIONAL_TORCH_ARC')
    .map((k) => storyArcs[k]);
  const relationshipKeys: (keyof RelationshipMetrics)[] = [
    'coachTrust',
    'lockerRoom',
    'frontOffice',
    'mediaFan',
  ];

  const specialCamps = getSpecialCampOptions(career);
  const campDoneThisYear = career.lastCampYear === career.seasonYear;
  const cash = getEffectiveCashBalance(career);
  const careerMinutes = computeCareerMinutes(career);
  const agingPhase = getAgingPhaseInfo(
    career.age,
    career.growthDna,
    careerMinutes,
    career.traits
  );
  const isVeteranCampMode = career.age >= 31;
  const positions: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

  return (
    <div className="space-y-3">
      {/* 1. 6대 핵심 능력치 (1줄 슬림 바) */}
      <section className="t-card space-y-4">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.TrainingTab.27')}</h2>
          <p className="text-[12px] text-[var(--t-g500)] mt-0.5 truncate">
            {t('dashboard.TrainingTab.28', { label: display(dnaInfo.label), label2: display(agingPhase.label), careerMinutes: careerMinutes.toLocaleString() })}</p>
        </div>

        {(career.campAgingShield || agingPhase.phaseId === 'VETERAN_MANAGE' || agingPhase.phaseId === 'DECLINE') && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--t-g100)] flex items-center justify-between gap-2 text-[12px]">
            <span className="text-[var(--t-g700)] leading-snug">
              {display(agingPhase.description)}
            </span>
            {career.campAgingShield && (
              <span className="font-bold text-[var(--t-ok)] shrink-0">{t('dashboard.TrainingTab.29')}</span>
            )}
          </div>
        )}

        <div className="space-y-3">
          {STAT_META.map((item) => {
            const val = career.stats[item.key];
            const delta = career.lastSeasonDelta?.[item.key] || 0;
            const elasticity = elasticityMap[item.key] ?? 1.0;
            const isNearPhysicalCap = elasticity < 0.78;

            return (
              <div
                key={item.key}
                className="grid grid-cols-[72px_1fr_68px] items-center gap-3 text-[13px]"
              >
                <span className="font-semibold text-[var(--t-g700)] truncate">
                  {item.label}
                </span>

                <div className="h-[6px] rounded-full bg-[var(--t-g100)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isNearPhysicalCap
                        ? 'bg-[var(--t-gold)]'
                        : 'bg-[var(--t-accent)]'
                    }`}
                    style={{ width: `${val}%` }}
                  />
                </div>

                <div className="flex items-baseline justify-end gap-1.5 tabular-nums">
                  {delta !== 0 && (
                    <span
                      className={`text-[11px] font-bold ${
                        delta > 0 ? 'text-[var(--t-up)]' : 'text-[var(--t-down)]'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  )}
                  <span className="text-[15px] font-bold text-[var(--t-g900)] w-6 text-right">
                    {val}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {career.badges && career.badges.length > 0 && (
          <div className="pt-3.5 border-t border-[var(--t-g100)] space-y-1">
            <span className="block text-[12px] font-semibold text-[var(--t-g500)]">{t('dashboard.TrainingTab.30')}</span>
            <p className="text-[13px] font-medium text-[var(--t-g800)] leading-relaxed">
              {career.badges.map(display).join(' · ')}
            </p>
          </div>
        )}
      </section>

      {/* 1-B. 4축 관계도 & 멀티 시즌 스토리 아크 */}
      <section className="t-card space-y-4" data-testid="relationships-arcs-section">
        <div>
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.TrainingTab.31')}</h2>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {relationshipKeys.map((axis) => {
            const val = relationships[axis];
            return (
              <div key={axis} className="space-y-1.5 min-w-0">
                <div className="flex items-baseline justify-between gap-1 text-[12px]">
                  <span className="font-semibold text-[var(--t-g700)] truncate">
                    {display(RELATIONSHIP_LABELS[axis])}
                  </span>
                  <span className="font-bold text-[var(--t-g900)] tabular-nums shrink-0">
                    {val}
                  </span>
                </div>
                <div className="h-[5px] rounded-full bg-[var(--t-g100)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      val >= 75
                        ? 'bg-[var(--t-ok)]'
                        : val < 40
                        ? 'bg-[var(--t-up)]'
                        : 'bg-[var(--t-accent)]'
                    }`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3.5 border-t border-[var(--t-g100)] divide-y divide-[var(--t-g100)]">
          {arcList.map((arc) => {
            const isNatRetiredArc =
              arc.id === 'NATIONAL_TORCH_ARC' &&
              Boolean(career.nationalTeamRetired) &&
              !arc.completed;
            const statusText = arc.completed
              ? t('dashboard.TrainingTab.32')
              : isNatRetiredArc
              ? t('dashboard.TrainingTab.33')
              : arc.stage > 0
              ? t('dashboard.TrainingTab.34', { stage: arc.stage, maxStage: arc.maxStage })
              : t('dashboard.TrainingTab.35');
            return (
              <div key={arc.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="font-bold text-[var(--t-g900)] truncate">
                    {display(arc.title)}
                  </span>
                  <span
                    className={`text-[12px] font-bold tabular-nums shrink-0 ${
                      arc.completed
                        ? 'text-[var(--t-ok)]'
                        : isNatRetiredArc
                        ? 'text-[var(--t-g400)]'
                        : arc.stage > 0
                        ? 'text-[var(--t-accent-ink)]'
                        : 'text-[var(--t-g400)]'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--t-g500)] leading-snug">
                  {display(arc.summary)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. 시즌 중점 훈련 */}
      <section className="t-card space-y-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.TrainingTab.36')}</h2>
          <span className="text-[12px] text-[var(--t-g500)]">{t('dashboard.TrainingTab.37')}</span>
        </div>

        {/* 원탭 훈련 프리셋 4종 */}
        <div className="grid grid-cols-2 gap-2" data-testid="training-presets">
          {TRAINING_PRESETS.map((preset) => {
            const active = preset.matchesFocus(
              career.trainingFocus,
              career.primaryPos
            );
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTrainingPreset(preset.id)}
                className={`min-h-[48px] px-3 py-2 rounded-2xl text-left transition cursor-pointer t-tap ${
                  active
                    ? 'bg-[var(--t-accent)] text-white'
                    : 'bg-[var(--t-g100)] text-[var(--t-g900)] hover:bg-[var(--t-g200)]/70'
                }`}
              >
                <span className="block text-[13px] font-bold leading-snug">
                  {preset.label}
                </span>
                <span
                  className={`block text-[11px] leading-snug ${
                    active ? 'text-white/80' : 'text-[var(--t-g500)]'
                  }`}
                >
                  {preset.desc}
                </span>
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-[var(--t-g100)] -mx-2 pt-1">
          {TRAINING_FOCUS_OPTIONS.map((opt) => {
            const selected = career.trainingFocus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTrainingFocus(opt.id)}
                className={`w-full min-h-[54px] px-2.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer t-tap ${
                  selected ? 'bg-[var(--t-accent-soft)]' : 'hover:bg-[var(--t-g50)]'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-[15px] font-bold text-[var(--t-g900)]">
                    {opt.label}
                  </span>
                  <span className="block text-[12px] text-[var(--t-g500)]">
                    {opt.tag}
                  </span>
                </div>
                <SelectionCheckCircle selected={selected} />
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 특별 훈련 캠프 */}
      <section className="t-card space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">
              {isVeteranCampMode ? t('dashboard.TrainingTab.38') : t('dashboard.TrainingTab.39')}
            </h2>
            {isVeteranCampMode && (
              <p className="text-[12px] text-[var(--t-g500)] mt-0.5">{t('dashboard.TrainingTab.40')}</p>
            )}
          </div>
          <span className="text-[13px] font-semibold text-[var(--t-ok)] tabular-nums shrink-0">
            {campDoneThisYear ? t('dashboard.TrainingTab.41') : t('dashboard.TrainingTab.42', { formatCurrencyDetailed: formatCurrencyDetailed(cash) })}
          </span>
        </div>

        <div className="divide-y divide-[var(--t-g100)]">
          {specialCamps.map((camp) => {
            const canAfford = cash >= camp.costUsd;
            return (
              <div
                key={camp.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[15px] font-bold text-[var(--t-g900)] truncate">
                    {display(camp.title)}
                  </div>
                  <div className="text-[12px] text-[var(--t-g500)] tabular-nums truncate">
                    {display(camp.effectText)} · {formatCurrencyDetailed(camp.costUsd)}
                  </div>
                  {camp.capWarning && (
                    <div className="text-[11px] font-medium text-[var(--t-warn)] truncate">
                      {display(camp.capWarning)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={campDoneThisYear || !canAfford}
                  onClick={() => runSpecialCamp(camp.id)}
                  className={`min-h-[44px] px-4 rounded-xl text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer t-tap ${
                    campDoneThisYear || !canAfford
                      ? 'bg-[var(--t-g100)] text-[var(--t-g400)] cursor-not-allowed'
                      : 'bg-[var(--t-accent-soft)] text-[var(--t-accent-ink)] hover:bg-[var(--t-accent)] hover:text-white'
                  }`}
                >
                  {campDoneThisYear ? t('dashboard.TrainingTab.43') : canAfford ? t('dashboard.TrainingTab.44') : t('dashboard.TrainingTab.45')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 포지션 & 체격 적합도 */}
      <section className="t-card space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.TrainingTab.46')}</h2>
          <span className="text-[13px] font-semibold text-[var(--t-g500)] tabular-nums">
            {career.primaryPos}
            {career.secondaryPos ? `/${career.secondaryPos}` : ''} · {career.heightCm}cm
          </span>
        </div>

        <div className="divide-y divide-[var(--t-g100)] text-[14px]">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--t-g600)]">{t('dashboard.TrainingTab.47')}</span>
            <span className={`font-bold text-right ${overallBadge.toneClass}`}>
              {overallBadge.text}
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--t-g600)]">{t('dashboard.TrainingTab.48')}</span>
            <span className="font-semibold text-[var(--t-g800)] text-right">
              {reachBadge}
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--t-g600)]">{t('dashboard.TrainingTab.49')}</span>
            <span className="font-semibold text-[var(--t-g800)] text-right">
              {agilityBadge}
            </span>
          </div>
        </div>

        {/* 코칭스태프 권고 */}
        <div className="p-4 rounded-2xl bg-[var(--t-g100)] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-bold text-[var(--t-g900)]">{t('dashboard.TrainingTab.50', { bestPrimaryPos: rec.bestPrimaryPos })}
            </span>
            <span className="text-[13px] font-bold text-[var(--t-accent-ink)] tabular-nums">{t('dashboard.TrainingTab.51', { bestPrimaryOvr: rec.bestPrimaryOvr })}
            </span>
          </div>
          <p className="text-[13px] text-[var(--t-g600)] leading-relaxed">
            {display(rec.coachAdvice)}
          </p>

          {(rec.bestPrimaryPos !== career.primaryPos || rec.canUnlockSecondary) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {rec.bestPrimaryPos !== career.primaryPos &&
                canSwitchToPosition(
                  career.primaryPos,
                  rec.bestPrimaryPos,
                  {
                    heightCm: career.heightCm,
                    secondaryPos: career.secondaryPos,
                  }
                ).allowed && (
                  <button
                    type="button"
                    onClick={() => switchPrimaryPosition(rec.bestPrimaryPos)}
                    className="min-h-[40px] flex-1 px-3.5 rounded-xl bg-[var(--t-accent)] text-white font-bold text-[13px] cursor-pointer t-tap"
                  >
                    {t('dashboard.TrainingTab.52', { bestPrimaryPos: rec.bestPrimaryPos })}</button>
                )}

              {rec.canUnlockSecondary && (
                <button
                  type="button"
                  onClick={() => unlockSecondaryPosition(rec.recommendedSecondaryPos)}
                  className="min-h-[40px] flex-1 px-3.5 rounded-xl bg-[var(--t-ok)] text-white font-bold text-[13px] cursor-pointer t-tap"
                >{t('dashboard.TrainingTab.53', { recommendedSecondaryPos: rec.recommendedSecondaryPos })}</button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowPositionSheet(true)}
          className="w-full min-h-[48px] px-1 flex items-center justify-between text-[14px] font-semibold text-[var(--t-g700)] hover:text-[var(--t-g900)] cursor-pointer t-tap"
        >
          <span>{t('dashboard.TrainingTab.54')}</span>
          <ChevronRight className="w-4 h-4 text-[var(--t-g400)]" />
        </button>
      </section>

      {/* 5. 대한민국 국가대표 활동 관리 (대한민국 국적만) */}
      {isKorean && (() => {
        const caps = career.totals.internationalCaps || 0;
        const medals = career.totals.internationalMedals || {
          gold: 0,
          silver: 0,
          bronze: 0,
        };
        const totalMedals = medals.gold + medals.silver + medals.bronze;
        const isRetiredNat = Boolean(career.nationalTeamRetired);
        const isUnexempt =
          !career.militaryExempt && career.militaryServiceSeasonsLeft === 0;

        return (
          <>
            <section
              className="t-card space-y-3.5"
              data-testid="national-team-section"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--t-g900)]">{t('dashboard.TrainingTab.55')}</h2>
                <span
                  data-testid="national-team-status"
                  className={`text-[12px] font-semibold tabular-nums shrink-0 ${
                    isRetiredNat ? 'text-[var(--t-g500)]' : 'text-[var(--t-accent-ink)]'
                  }`}
                >
                  {isRetiredNat
                    ? t('dashboard.TrainingTab.56', { v: career.nationalTeamRetiredYear ?? career.seasonYear, v2: career.nationalTeamRetiredAge ?? career.age })
                    : t('dashboard.TrainingTab.57')}
                </span>
              </div>

              <div className="divide-y divide-[var(--t-g100)] text-[13px]">
                <div className="py-2 flex items-center justify-between gap-3">
                  <span className="text-[var(--t-g600)]">{t('dashboard.TrainingTab.58')}</span>
                  <span className="font-semibold text-[var(--t-g900)] tabular-nums text-right">
                    {caps > 0
                      ? t('dashboard.TrainingTab.nationalSummary', {
                          caps,
                          medals:
                            totalMedals > 0
                              ? t('dashboard.TrainingTab.59', { gold: medals.gold, silver: medals.silver, bronze: medals.bronze })
                              : '',
                        })
                      : t('dashboard.TrainingTab.60')}
                  </span>
                </div>
              </div>

              {isRetiredNat ? (
                <div
                  data-testid="national-team-retired-note"
                  className="px-3.5 py-3 rounded-2xl bg-[var(--t-g100)] text-[12px] text-[var(--t-g700)] leading-relaxed"
                >
                  {career.nationalTeamRetirementNote ||
                    t('dashboard.TrainingTab.61')}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <p className="text-[12px] text-[var(--t-g500)] leading-snug">{t('dashboard.TrainingTab.62')}</p>
                  <button
                    type="button"
                    data-testid="open-national-team-retire-btn"
                    onClick={() => setShowNatRetireModal(true)}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--t-g100)] text-[var(--t-g800)] hover:bg-[var(--t-g200)] font-bold text-[13px] whitespace-nowrap shrink-0 cursor-pointer t-tap"
                  >{t('dashboard.TrainingTab.63')}</button>
                </div>
              )}
            </section>

            <Modal
              open={showNatRetireModal}
              title={t('dashboard.TrainingTab.64')}
              subtitle={t('dashboard.TrainingTab.65')}
              onClose={() => setShowNatRetireModal(false)}
            >
              <div className="space-y-4">
                <div className="space-y-2 text-[14px] text-[var(--t-g700)] leading-relaxed">
                  <p>{t('dashboard.TrainingTab.66')}{' '}
                    <strong className="font-bold text-[var(--t-g900)]">{t('dashboard.TrainingTab.67')}</strong>
                  </p>
                  <p className="text-[13px] text-[var(--t-g600)]">{t('dashboard.TrainingTab.68', { age: career.age })}</p>
                </div>

                {isUnexempt && (
                  <div
                    data-testid="national-team-retire-military-warning"
                    className="px-3.5 py-3 rounded-2xl bg-[var(--t-g100)] text-[12px] text-[var(--t-up)] font-semibold leading-relaxed"
                  >{t('dashboard.TrainingTab.69')}</div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowNatRetireModal(false)}
                    className="min-h-[48px] flex-1 px-4 rounded-2xl bg-[var(--t-g100)] text-[var(--t-g800)] font-bold text-[14px] whitespace-nowrap cursor-pointer t-tap"
                  >{t('dashboard.TrainingTab.70')}</button>
                  <button
                    type="button"
                    data-testid="confirm-national-team-retire-btn"
                    onClick={() => {
                      declareNationalTeamRetirement();
                      setShowNatRetireModal(false);
                    }}
                    className="min-h-[48px] flex-1 px-4 rounded-2xl bg-[var(--t-up)] text-white font-bold text-[14px] whitespace-nowrap cursor-pointer t-tap"
                  >{t('dashboard.TrainingTab.71')}</button>
                </div>
              </div>
            </Modal>
          </>
        );
      })()}

      <Modal
        open={showPositionSheet}
        title={t('dashboard.TrainingTab.54')}
        subtitle={t('dashboard.TrainingTab.72', { heightCm: career.heightCm })}
        onClose={() => setShowPositionSheet(false)}
      >
        <div className="divide-y divide-[var(--t-g100)]">
          {positions.map((pos) => {
            const range = POSITION_HEIGHT_RANGES[pos];
            const simulatedOvr = calculateOvr(career.stats, pos, career.heightCm);
            const isCurrent = career.primaryPos === pos;
            const check = canSwitchToPosition(
              career.primaryPos,
              pos,
              {
                heightCm: career.heightCm,
                secondaryPos: career.secondaryPos,
              }
            );

            return (
              <div
                key={pos}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-[var(--t-g900)]">
                    {POSITION_LABELS[pos]}
                  </div>
                  <div className="text-[12px] text-[var(--t-g500)] tabular-nums">{t('dashboard.TrainingTab.73', { optimalMin: range.optimalMin, optimalMax: range.optimalMax })}</div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[15px] font-bold text-[var(--t-accent)] tabular-nums">
                    {simulatedOvr}
                  </span>
                  {isCurrent ? (
                    <span className="text-[12px] font-bold text-[var(--t-g400)] w-12 text-center">{t('dashboard.TrainingTab.74')}</span>
                  ) : (
                    <button
                      type="button"
                      disabled={!check.allowed}
                      onClick={() => {
                        switchPrimaryPosition(pos);
                        setShowPositionSheet(false);
                      }}
                      className={`min-h-[40px] px-3 rounded-xl text-[12px] font-bold cursor-pointer t-tap ${
                        check.allowed
                          ? 'bg-[var(--t-g900)] text-[var(--t-card)]'
                          : 'bg-[var(--t-g100)] text-[var(--t-g400)] cursor-not-allowed'
                      }`}
                    >
                      {check.allowed ? t('dashboard.TrainingTab.75') : t('dashboard.TrainingTab.76')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
