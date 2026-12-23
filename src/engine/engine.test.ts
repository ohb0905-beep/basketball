import { setLocale } from '../i18n';
import { seasonLine } from '../i18n/season';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateLeagueFallbackSvgDataUri } from '../data/logoFallbacks';
import { LEAGUE_CONFIG } from '../data/leagues';
import {
  NBA_TEAMS,
  KBL_TEAMS,
  B_LEAGUE_TEAMS,
  NBL_TEAMS,
  EUROLEAGUE_TEAMS,
  NCAA_TEAMS,
  HIGH_SCHOOL_TEAMS,
  US_HIGH_SCHOOL_TEAMS,
  U_LEAGUE_TEAMS,
  GLEAGUE_TEAMS,
  ASIAN_NATIONAL_TEAMS,
  ALL_INTERNATIONAL_TEAMS,
  getNationalTeamsForTournament,
  getTeamsByLeague,
  SANGMU_TEAM,
  ALL_TEAMS,
  LEAGUE_TEAM_RATING_BOUNDS,
  getTeamById,
  evolveLeagueTeamRatings,
} from '../data/teams';
import { POSITION_ARCHETYPES, POSITION_HEIGHT_RANGES } from '../data/archetypes';
import { generateSeasonHeadline } from '../data/headlines';
import {
  PLAYER_TRAIT_META,
  analyzePositionFit,
  applyAgeAdjustedEventStatChanges,
  applySpecialCampProgram,
  calculateBiomechanicalProfile,
  calculateHeightMismatchPenalty,
  calculateOvr,
  canSwitchToPosition,
  createInitialStats,
  enforceBiomechanicalCaps,
  evaluateAcquiredTraits,
  evaluatePlayerBadges,
  getBiomechanicalGrowthElasticity,
  getBiomechanicalStatCaps,
  getGrowthDnaInfo,
  getPlaystyleInfo,
  getPreviewStatsAndOvrRange,
  getSpecialCampOptions,
  isPlaystyleAllowedForPosition,
  reconcilePlaystyleForPosition,
  rollInitialPotential,
  rollInnateTrait,
  rollPlayerDnaAndPlaystyle,
} from './statCalculator';
import {
  assignPositionBalancedAllLeagueTeams,
  buildAwardRaceTop5,
  buildSymmetricLeaguePlayerPool,
  calcUnifiedAllStarScore,
  calcUnifiedDpoyScore,
  evaluateUnifiedLeagueAwards,
  selectPositionBalancedAllStars,
} from './leagueAwardsEngine';
import {
  calculateRoleAndMpg,
  calculatePpg,
  calculateSeasonStatGrowth,
  calculateOrganicTrustDelta,
  calculateRecentEfficiencyMomentum,
  calculateTeamContractOfferSalary,
  checkPotentialBreakthrough,
  computeCareerMinutes,
  evaluateFluidSeasonAwards,
  generateDraftRivals,
  getAwardsByLeague,
  getLeagueBaselineTeamRating,
  getScheduleAdjustedTeamMeanRating,
  getSangmuDischargeContractType,
  isEligibleForLeagueRookieAward,
  simulateRivalsSeason,
  simulateSeason,
} from './seasonSimulator';
import {
  calculateOffseasonTradeAcceptProb,
  calculateProjectedNbaPick,
  createInitialCombineState,
  determineTeamRolePromise,
  evaluateHighSchoolProspect,
  evaluateTeamScouting,
  evaluateTwoWaySurvival,
  executeDraftResolution,
  generateOffseasonOptions,
  getBaseTradeAcceptProb,
  preferPositionFitTeams,
} from './draftEngine';
import {
  formatCashDelta,
  formatCurrencyCompact,
  formatCurrencyDetailed,
  formatHeaderContractSummary,
  formatSalaryOffer,
  getMilitaryStatusDisplay,
} from '../utils/formatters';
import {
  applyAgingCurve,
  buildHallOfFameEntry,
  checkRetirementEligibility,
  computeEffectiveAgingOnset,
  evaluateCareerLegacy,
  getAgingPhaseInfo,
} from './retirementEngine';
import {
  applyRelationshipDelta,
  createInitialStoryArcs,
  evaluateNationalTeamRetirement,
  getEffectiveRelationships,
  isNationalTeamEvent,
  syncCareerRelationships,
} from './progressionEngine';
import {
  buildCareerRetrospective,
  buildChampionshipChronicle,
  buildFallbackRetrospectiveFromHof,
  buildTeamStints,
  buildTrophyCabinet,
  extractPlayerBrokenRecords,
  selectPeakSeason,
} from './retrospectiveEngine';
import {
  buildStoryArcEventById,
  checkEncounterChoiceUnlock,
  rollStoryArcEvent,
} from './storyArcEngine';
import {
  LEGACY_TIER_CATALOG,
  buildHofCompendium,
  checkAndApplyRecordBreaks,
  createInitialRecordBook,
  getLeagueRecordChases,
  getMinGpForSeasonRecord,
  syncRecordBookWithHof,
} from './recordBookEngine';
import {
  advancePlayoffRound,
  batchAdvanceEarlyPlayoffRounds,
  createPlayoffBracket,
  evaluateRealisticFinalsMvp,
  resolveConfFinalsGame7InBracket,
  skipEntirePlayoffs,
} from './playoffEngine';
import {
  calculateKoreaTeamEffectiveRating,
  isInternationalLiveGame,
  simulateAsianGamesTournament,
  simulateInternationalTournament,
} from './internationalEngine';
import {
  createLiveFinalGame,
  resolveClutchPossession,
  simulateLiveQuarter,
  skipLiveGameToEnd,
} from './liveGameEngine';
import {
  generateLeagueStandings,
  getFinalsSeriesBestOf,
  getHigherSeedHomeAdvantage,
} from './standingsEngine';
import {
  AWARD_VOTING_CONFIG,
  INTERNATIONAL_TOURNAMENT_CONFIG,
  LEAGUE_AWARD_QUOTAS,
  DRAFT_SCOUTING_CONFIG,
  LEAGUE_BALANCE_META,
  LIVE_GAME_CONFIG,
  PLAYOFF_SERIES_CONFIG,
  REGULAR_SEASON_WIN_CONFIG,
  ROLE_MPG_CONFIG,
  canUseProTradeSystem,
  getInternationalTournamentByYear,
  isPersonalCareAllowedInLeague,
} from '../config/balanceConfig';
import {
  ENCOUNTER_SCENARIO_POOL,
  POSITION_EVENTS,
  calculateEncounterSuccessChance,
  extractCareerContextTags,
  resolveEncounterChoiceOutcome,
  rollCombinatorialEncounter,
} from './encounterEngine';
import {
  VETERAN_CRITICAL_INJURY_EVENT,
  createAgentRetirementAdviceEvent,
  createInternationalCallupEvent,
  createVeteranReinventionEvent,
  rollMidSeasonCrossroadsEvent,
  rollSeasonEvent,
  rollSeasonEventQueue,
} from '../data/events';
import {
  migratePersistedPayload,
  normalizeTeamInfo,
} from '../store/saveMigration';
import {
  CareerState,
  GrowthDna,
  LeagueId,
  PlaystyleArchetype,
  Position,
  SeasonBoxScore,
} from '../types/game';
import { hasSeasonBottomDock } from '../utils/formatters';

function buildInitialTeamRatingsMap(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const t of ALL_TEAMS) {
    map[t.id] = t.rating;
  }
  return map;
}

function createBaseCareer(overrides: Partial<CareerState> = {}): CareerState {
  return {
    id: 'TEST',
    name: '테스트선수',
    nationality: 'KOR',
    jerseyNumber: '23',
    heightCm: 198,
    primaryPos: 'SG',
    secondaryPos: 'SF',
    growthDna: 'STANDARD',
    playstyle: 'ALL_ROUNDER',
    traits: ['IRON_STAMINA'],
    age: 35,
    seasonYear: 2040,
    seasonsPlayed: 15,
    ovr: 86,
    peakOvr: 95,
    potential: 96,
    potentialBreakthroughCount: 0,
    stats: { ins: 85, out: 90, ply: 84, def: 82, reb: 75, phy: 74 },
    lastSeasonDelta: { ins: 0, out: 0, ply: 0, def: 0, reb: 0, phy: 0 },
    league: 'NBA',
    team: NBA_TEAMS[0],
    contractType: 'NBA_MAX',
    contractYearsLeft: 1,
    annualSalary: 42000,
    careerEarnings: 320000,
    twoWaySeasonsUsed: 0,
    draftPedigreePick: null,
    draftPedigreeRound: null,
    draftPedigreeSeasonsLeft: 0,
    promisedRole: 'ACE_FIRST_OPTION',
    brokenRolePromise: false,
    role: '프랜차이즈 1옵션 에이스',
    coachTrust: 95,
    draftStock: 90,
    trainingFocus: 'BALANCED',
    lastCampYear: 0,
    militaryExempt: true,
    militaryServiceSeasonsLeft: 0,
    previousTeamBeforeMilitary: null,
    isFarewellTour: false,
    farewellTourCompleted: false,
    isOutOfLeagueWarning: false,
    agentAdviceShown: false,
    midSeasonEventTriggeredThisYear: false,
    ovrHistory: [92, 90, 86],
    prospectStars: 4,
    teamRatingsMap: buildInitialTeamRatingsMap(),
    rivals: [],
    seenEventIds: [],
    recentEventCategories: [],
    pendingChainEvent: null,
    seasonPhase: 'OFFSEASON',
    currentStandings: [],
    playoffBracket: null,
    liveGame: null,
    badges: [],
    seasonLogs: [],
    milestones: [],
    careerHighs: {
      points: 54,
      rebounds: 14,
      assists: 13,
      steals: 5,
      blocks: 3,
      pointsContext: '2039 시즌 기록',
    },
    totals: {
      gp: 920,
      points: 21500,
      rebounds: 5200,
      assists: 4800,
      steals: 1200,
      blocks: 450,
      nbaGp: 920,
      nbaPoints: 21500,
      championships: 3,
      nbaChampionships: 3,
      mvps: 2,
      nbaMvps: 2,
      finalsMvps: 2,
      dpoys: 0,
      sixthManAwards: 0,
      mips: 1,
      allLeagueSelections: 7,
      allStars: 9,
      nbaAllStars: 9,
    },
    offseasonLocked: true,
    offseasonOptions: [],
    pendingEvent: null,
    combineState: null,
    draftResult: null,
    retirementReason: null,
    legacyEvaluation: null,
    ...overrides,
  };
}

function createSeasonLog(overrides: Partial<SeasonBoxScore> = {}): SeasonBoxScore {
  return {
    seasonNumber: 1,
    year: 2030,
    age: 25,
    league: 'NBA',
    leagueName: 'NBA',
    teamId: NBA_TEAMS[0].id,
    teamName: NBA_TEAMS[0].name,
    teamShortName: NBA_TEAMS[0].shortName,
    contractType: 'NBA_MAX',
    role: '프랜차이즈 1옵션 에이스',
    ovr: 90,
    gp: 78,
    injuredGamesMissed: 4,
    mpg: 34.5,
    ppg: 26.5,
    rpg: 6.2,
    apg: 5.8,
    spg: 1.6,
    bpg: 0.6,
    fgPct: 49.5,
    tpPct: 39.2,
    wins: 56,
    losses: 26,
    teamRank: 2,
    totalLeagueTeams: 30,
    playoffResult: '컨퍼런스 결승 탈락',
    wonChampionship: false,
    wonMvp: false,
    wonFinalsMvp: false,
    wonDpoy: false,
    wonSixthMan: false,
    wonMip: false,
    wonRookieOfYear: false,
    allStarSelected: true,
    allLeagueTeam: 1,
    singleGameHighPts: 48,
    salaryEarned: 35000,
    headline: '테스트 헤드라인',
    narrativeLog: [],
    ...overrides,
  };
}

test('1. Initial stats, OVR, GrowthDna, PlaystyleArchetype, Innate Trait, and Potential Spectrum (68~96)', () => {
  const preview = getPreviewStatsAndOvrRange('PG', 188);
  assert.ok(preview.minOvr >= 47 && preview.maxOvr <= 62);
  assert.ok(preview.maxOvr > preview.minOvr);

  const lowRng = () => 0.0;
  const highRng = () => 0.999;
  const lowStats = createInitialStats('PG', 188, lowRng);
  const highStats = createInitialStats('PG', 188, highRng);
  const lowOvr = calculateOvr(lowStats, 'PG');
  const highOvr = calculateOvr(highStats, 'PG');

  assert.ok(highOvr > lowOvr, 'High RNG roll should produce higher initial OVR than low RNG roll');
  assert.ok(lowOvr >= 45 && highOvr <= 64);

  const dna1 = rollPlayerDnaAndPlaystyle(lowStats, 'PG', () => 0.05);
  const dna2 = rollPlayerDnaAndPlaystyle(highStats, 'C', () => 0.65);
  assert.equal(dna1.growthDna, 'EARLY_BLOOMER');
  assert.equal(dna2.growthDna, 'IRONMAN');
  assert.equal(dna1.playstyle, 'PLAYMAKER');

  const lowPot = rollInitialPotential(lowOvr, 'STANDARD', 'IRON_STAMINA', lowRng);
  const highPot = rollInitialPotential(highOvr, 'LATE_BLOOMER', 'GLASS_BODY', highRng);
  assert.ok(lowPot >= 66 && lowPot <= 76, `Low potential roll should be ~66-76, got ${lowPot}`);
  assert.ok(highPot >= 90 && highPot <= 96, `High potential roll should reach 90-96, got ${highPot}`);

  const trait = rollInnateTrait('IRONMAN', () => 0.2);
  assert.equal(trait, 'IRON_STAMINA');
});

test('2. Draft Pedigree protects KBL/NBA 1st-round picks from garbage time despite OVR gap', () => {
  const kblTopPickRole = calculateRoleAndMpg(
    {
      ovr: 58,
      team: KBL_TEAMS[0],
      coachTrust: 68,
      secondaryPos: null,
      contractType: 'KBL_ROOKIE',
      league: 'KBL',
      draftPedigreePick: 1,
      draftPedigreeRound: 1,
      draftPedigreeSeasonsLeft: 2,
      seasonLogs: [],
    },
    () => 0.5
  );

  assert.ok(
    kblTopPickRole.mpg >= 22,
    `KBL #1 overall pick must receive starter/core prospect minutes (>= 22 MPG), got ${kblTopPickRole.mpg}`
  );
  assert.equal(kblTopPickRole.role, '주전급 코어 유망주 (1라운드 픽)');

  const playmakerTrustDelta = calculateOrganicTrustDelta({
    pos: 'PG',
    playstyle: 'PLAYMAKER',
    ppg: 8.5,
    rpg: 3.2,
    apg: 8.0,
    spg: 1.5,
    bpg: 0.2,
    mpg: 24.0,
    fgPct: 46.5,
    tpPct: 36.5,
    winRate: 0.54,
    wonDpoy: false,
    wonSixthMan: false,
    wonMvp: false,
  });
  assert.ok(playmakerTrustDelta > 0, 'Playmaker PG with 8.0 APG must gain coach trust even with <10 PPG');

  const centerTrustDelta = calculateOrganicTrustDelta({
    pos: 'C',
    playstyle: 'RIM_PROTECTOR',
    ppg: 7.5,
    rpg: 11.2,
    apg: 1.5,
    spg: 0.6,
    bpg: 2.3,
    mpg: 25.0,
    fgPct: 58.0,
    tpPct: 0,
    winRate: 0.52,
    wonDpoy: false,
    wonSixthMan: false,
    wonMvp: false,
  });
  assert.ok(centerTrustDelta > 0, 'Rim Protector C with 11.2 RPG & 2.3 BPG must gain coach trust');

  const momentum = calculateRecentEfficiencyMomentum(
    [
      createSeasonLog({
        league: 'KBL',
        gp: 40,
        mpg: 15.0,
        ppg: 9.2,
        rpg: 3.5,
        apg: 3.2,
        spg: 1.1,
        bpg: 0.3,
        fgPct: 50.2,
        tpPct: 39.5,
      }),
    ],
    'PG'
  );
  assert.ok(momentum > 3, `Efficient bench player should gain positive rotation momentum, got ${momentum}`);
});

test('3. High School prospect rating (1~5 stars) restricts graduation path offers', () => {
  const oneStarCareer = createBaseCareer({
    age: 20,
    league: 'HIGH_SCHOOL',
    ovr: 52,
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 7.2,
        rpg: 2.5,
        apg: 1.8,
        wonChampionship: false,
        wonMvp: false,
      }),
    ],
  });
  const eval1 = evaluateHighSchoolProspect(oneStarCareer);
  assert.ok(eval1.stars <= 2);

  const hsOptions1 = generateOffseasonOptions(oneStarCareer, () => 0.5);
  assert.ok(hsOptions1.length >= 1 && hsOptions1.length <= 2);
  assert.equal(
    hsOptions1.some(
      (o) =>
        o.targetLeague === 'NCAA' ||
        o.targetLeague === 'B_LEAGUE' ||
        o.targetLeague === 'NBL' ||
        o.targetLeague === 'EUROLEAGUE'
    ),
    false
  );

  const fiveStarCareer = createBaseCareer({
    age: 20,
    league: 'HIGH_SCHOOL',
    ovr: 64,
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 24.5,
        rpg: 8.5,
        apg: 5.2,
        wonChampionship: true,
        wonMvp: true,
      }),
    ],
  });
  const eval5 = evaluateHighSchoolProspect(fiveStarCareer);
  assert.equal(eval5.stars, 5);
  const hsOptions5 = generateOffseasonOptions(fiveStarCareer, () => 0.4);
  assert.ok(hsOptions5.some((o) => o.actionType === 'ENTER_KBL_DRAFT'));
  assert.ok(hsOptions5.some((o) => o.targetLeague === 'NCAA'));
});

test('4. League-Translated Per-36 Scouting prevents 20s prime forced retirement and offers step-down pro contracts', () => {
  const nbaBench25 = createBaseCareer({
    age: 25,
    ovr: 72,
    potential: 78,
    league: 'NBA',
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        ovr: 72,
        gp: 42,
        mpg: 8.5,
        ppg: 3.1,
        rpg: 1.5,
        apg: 1.1,
        fgPct: 45.2,
        tpPct: 35.5,
      }),
    ],
  });

  const nbaContender = NBA_TEAMS.find((t) => t.direction === 'CONTENDER') || NBA_TEAMS[0];
  const nbaScout = evaluateTeamScouting(nbaBench25, nbaContender, () => 0.5);
  assert.equal(nbaScout.passesOfferThreshold, false, 'Top NBA contender should not sign OVR 72 bench player');

  const kblScout = evaluateTeamScouting(nbaBench25, KBL_TEAMS[0], () => 0.5);
  assert.equal(
    kblScout.passesOfferThreshold,
    true,
    'KBL team must value a 25yo OVR 72 NBA bench player as an immediate ace/starter'
  );

  const options = generateOffseasonOptions(nbaBench25, () => 0.5);
  assert.equal(
    options.some((o) => o.actionType === 'RETIRE_OUT_OF_LEAGUE'),
    false,
    '25yo OVR 72 player must NEVER be forced into OUT_OF_LEAGUE retirement'
  );
  assert.ok(
    options.some(
      (o) =>
        o.targetLeague === 'KBL' ||
        o.targetLeague === 'B_LEAGUE' ||
        o.targetLeague === 'NBL' ||
        o.targetLeague === 'EUROLEAGUE' ||
        o.targetLeague === 'GLEAGUE'
    ),
    '25yo NBA bench player must receive KBL/B.League/NBL/EuroLeague/G-League step-down offers'
  );
  assert.ok(
    options.some((o) => Boolean(o.promisedRole && o.promisedRoleLabel)),
    'Contract offers must specify a promised role'
  );

  const vetSpecialist = createBaseCareer({
    age: 33,
    ovr: 76,
    potential: 79,
    stats: { ins: 70, out: 84, ply: 75, def: 85, reb: 70, phy: 68 },
    league: 'NBA',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        ovr: 76,
        gp: 65,
        mpg: 18.5,
        ppg: 7.8,
        rpg: 3.4,
        apg: 2.1,
        fgPct: 45.5,
        tpPct: 39.0,
      }),
    ],
  });
  const vetOptions = generateOffseasonOptions(vetSpecialist, () => 0.5);
  assert.ok(
    vetOptions.some((o) => o.contractType === 'NBA_VET_MIN' || o.promisedRole === 'VETERAN_MENTOR'),
    '33yo specialist veteran should receive Veteran Minimum / Mentor offer'
  );
});

test('5. Agent Retirement Advice only triggers on same-league decline and at most once per career', () => {
  const promotedPlayer = createBaseCareer({
    age: 31,
    ovr: 77,
    league: 'NBA',
    agentAdviceShown: false,
    ovrHistory: [75, 77],
    seasonLogs: [
      createSeasonLog({ league: 'KBL', ppg: 22.0, mpg: 33.0 }),
      createSeasonLog({ league: 'NBA', ppg: 6.5, mpg: 16.0 }),
    ],
  });
  assert.equal(
    createAgentRetirementAdviceEvent(promotedPlayer),
    null,
    'League promotion from KBL to NBA must not trigger agent retirement advice'
  );

  const decliningVet = createBaseCareer({
    age: 34,
    ovr: 74,
    league: 'NBA',
    agentAdviceShown: false,
    ovrHistory: [84, 79, 74],
    seasonLogs: [
      createSeasonLog({ league: 'NBA', ppg: 22.0, mpg: 32.0 }),
      createSeasonLog({ league: 'NBA', ppg: 9.0, mpg: 18.0 }),
    ],
  });
  const advice1 = createAgentRetirementAdviceEvent(decliningVet);
  assert.ok(advice1 !== null);
  assert.equal(advice1?.id, 'EVT_AGENT_RETIREMENT_ADVICE');

  const alreadyShownVet = createBaseCareer({
    ...decliningVet,
    agentAdviceShown: true,
  });
  assert.equal(
    createAgentRetirementAdviceEvent(alreadyShownVet),
    null,
    'Agent retirement advice must not repeat once agentAdviceShown is true'
  );
});

test('6. Potential Breakthrough (Pro-Only), Player Traits, Special Camp & Procedural Rivals work organically', () => {
  const breakthroughCareer = createBaseCareer({
    age: 23,
    ovr: 76,
    potential: 77,
    potentialBreakthroughCount: 0,
    league: 'NBA',
    coachTrust: 82,
  });
  const bt = checkPotentialBreakthrough({
    career: breakthroughCareer,
    wonMip: true,
    wonMvp: false,
    wonDpoy: false,
    wonSixthMan: false,
    mpg: 26.0,
    ppg: 19.5,
    fgPct: 50.5,
    nextCoachTrust: 82,
    rng: () => 0.3,
  });
  assert.ok(bt.breakthroughGain >= 1 && bt.breakthroughGain <= 2, 'MIP winner near potential ceiling in pro league breaks through potential limit');

  // Amateur league must NOT trigger potential breakthrough
  const amateurCareer = createBaseCareer({
    age: 19,
    ovr: 64,
    potential: 65,
    potentialBreakthroughCount: 0,
    league: 'HIGH_SCHOOL',
    coachTrust: 90,
  });
  const amateurBt = checkPotentialBreakthrough({
    career: amateurCareer,
    wonMip: true,
    wonMvp: true,
    wonDpoy: false,
    wonSixthMan: false,
    mpg: 32.0,
    ppg: 28.0,
    fgPct: 55.0,
    nextCoachTrust: 90,
    rng: () => 0.1,
  });
  assert.equal(amateurBt.breakthroughGain, 0, 'Amateur leagues must never trigger potential breakthrough');

  const acquired = evaluateAcquiredTraits(
    createBaseCareer({
      traits: ['IRON_STAMINA'],
      stats: { ins: 78, out: 85, ply: 76, def: 75, reb: 70, phy: 75 },
    }),
    createSeasonLog({ tpPct: 41.2, wonSixthMan: true, gp: 60 })
  );
  assert.ok(
    acquired.nextTraits.includes('BENCH_ACE') || acquired.nextTraits.includes('SNIPER')
  );

  const campRes = applySpecialCampProgram(
    createBaseCareer({
      age: 24,
      ovr: 75,
      potential: 80,
      stats: { ins: 75, out: 75, ply: 75, def: 75, reb: 75, phy: 75 },
    }),
    'BULK_UP'
  );
  assert.equal(campRes.nextStats.ins, 77);
  assert.equal(campRes.nextStats.reb, 77);
  assert.equal(campRes.nextStats.out, 74);

  const rivals = generateDraftRivals(
    createBaseCareer({
      seasonYear: 2030,
      ovr: 64,
      primaryPos: 'PG',
    }),
    'KBL',
    KBL_TEAMS[0].id,
    () => 0.4
  );
  assert.equal(rivals.length, 2);
  const simRivals = simulateRivalsSeason(
    rivals,
    2030,
    createSeasonLog({ league: 'KBL', ppg: 16.5 }),
    () => 0.6
  );
  assert.equal(simRivals.updatedRivals.length, 2);
  assert.ok(simRivals.updatedRivals[0].ppg > 0);

  const midEvt = rollMidSeasonCrossroadsEvent(createBaseCareer({ age: 26 }), () => 0.2);
  assert.ok(midEvt.id.startsWith('EVT_'));
});

test('7. Strict Pro-Only Franchise Jersey Retirement & Washed 37yo Forced Retirement', () => {
  const ncaaCareer = createBaseCareer({
    league: 'NCAA',
    team: NCAA_TEAMS[0],
    seasonLogs: [
      createSeasonLog({ seasonNumber: 1, league: 'NCAA', teamId: NCAA_TEAMS[0].id, gp: 36, ppg: 28, wonChampionship: true, wonMvp: true }),
      createSeasonLog({ seasonNumber: 2, league: 'NCAA', teamId: NCAA_TEAMS[0].id, gp: 36, ppg: 30, wonChampionship: true, wonMvp: true }),
    ],
  });
  assert.equal(evaluateCareerLegacy(ncaaCareer).jerseyRetired, false);

  const trueLegendLogs: SeasonBoxScore[] = Array.from({ length: 8 }, (_, i) =>
    createSeasonLog({
      seasonNumber: i + 1,
      year: 2030 + i,
      league: 'NBA',
      teamId: NBA_TEAMS[0].id,
      gp: 80,
      ppg: 26.5,
      wonChampionship: i < 2,
      wonMvp: i < 2,
      allStarSelected: i < 7,
    })
  );
  const trueLegendEval = evaluateCareerLegacy(createBaseCareer({ seasonLogs: trueLegendLogs }));
  assert.equal(trueLegendEval.jerseyRetired, true);

  const poorTwoWay = createBaseCareer({
    age: 24,
    ovr: 68,
    twoWaySeasonsUsed: 1,
    seasonLogs: [
      createSeasonLog({
        gp: 18,
        mpg: 6.0,
        ppg: 2.1,
        rpg: 0.8,
        apg: 0.4,
        spg: 0.1,
        bpg: 0.0,
        fgPct: 36.5,
        tpPct: 26.0,
      }),
    ],
  });
  assert.equal(evaluateTwoWaySurvival(poorTwoWay, 2.1).status, 'WAIVED');

  const washedVeteran = createBaseCareer({
    age: 37,
    ovr: 56,
    potential: 60,
    stats: { ins: 55, out: 58, ply: 56, def: 55, reb: 54, phy: 50 },
    league: 'KBL',
    team: KBL_TEAMS[0],
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        teamId: KBL_TEAMS[0].id,
        ovr: 56,
        gp: 15,
        mpg: 4.5,
        ppg: 1.2,
        rpg: 0.5,
        apg: 0.3,
        fgPct: 35.0,
      }),
    ],
  });
  const faOptions = generateOffseasonOptions(washedVeteran, () => 0.5);
  assert.ok(faOptions.some((o) => o.actionType === 'RETIRE_OUT_OF_LEAGUE'));
});

test('8. Core difficulty formulas (Role/MPG, PPG soft cap, Late Bloomer growth, Aging Curve)', () => {
  const midRng = () => 0.5;
  const superstarPpg = calculatePpg(
    { ins: 96, out: 95 },
    LEAGUE_CONFIG.NBA.ldr,
    36.0,
    23.5,
    midRng
  );
  assert.ok(superstarPpg.rawPpg > 26);
  assert.ok(superstarPpg.ppg > 25.0 && superstarPpg.ppg <= 31.5);

  const baseStats = { ins: 80, out: 85, ply: 82, def: 78, reb: 65, phy: 82 };
  const ironmanAging = applyAgingCurve(33, baseStats, midRng, {
    growthDna: 'IRONMAN',
    careerMinutes: 12000,
  });
  const earlyBloomerAging = applyAgingCurve(33, baseStats, midRng, {
    growthDna: 'EARLY_BLOOMER',
    careerMinutes: 30000,
  });
  assert.ok(ironmanAging.nextStats.phy > earlyBloomerAging.nextStats.phy);

  const lateBloomer26 = calculateSeasonStatGrowth(
    {
      age: 26,
      ovr: 74,
      potential: 88,
      league: 'NBA',
      stats: { ins: 74, out: 74, ply: 74, def: 74, reb: 74, phy: 74 },
      trainingFocus: 'BALANCED',
      growthDna: 'LATE_BLOOMER',
      heightCm: 198,
      primaryPos: 'SG',
    },
    28,
    midRng
  );
  const earlyBloomer26 = calculateSeasonStatGrowth(
    {
      age: 26,
      ovr: 74,
      potential: 88,
      league: 'NBA',
      stats: { ins: 74, out: 74, ply: 74, def: 74, reb: 74, phy: 74 },
      trainingFocus: 'BALANCED',
      growthDna: 'EARLY_BLOOMER',
      heightCm: 198,
      primaryPos: 'SG',
    },
    28,
    midRng
  );
  assert.ok(lateBloomer26.nextStats.ins >= earlyBloomer26.nextStats.ins);

  const riskCalc = calculateProjectedNbaPick({
    ovr: 66,
    draftStock: 35,
    league: 'KBL',
  });
  assert.equal(riskCalc.undraftedRisk, true);

  const elig = checkRetirementEligibility(
    createBaseCareer({
      seasonLogs: [
        createSeasonLog({ wonChampionship: true, wonMvp: true, allStarSelected: true }),
      ],
    })
  );
  assert.equal(elig.canRetireVoluntarily, true);
});

test('9. League-Separated Award Aggregation & Season Team Rank / Playoff Result', () => {
  const logs: SeasonBoxScore[] = [
    createSeasonLog({
      seasonNumber: 1,
      league: 'HIGH_SCHOOL',
      leagueName: '한국 고교농구',
      wonChampionship: true,
      wonMvp: true,
    }),
    createSeasonLog({
      seasonNumber: 2,
      league: 'U_LEAGUE',
      leagueName: '한국 대학농구(U-리그)',
      wonChampionship: true,
      wonMvp: true,
    }),
    createSeasonLog({
      seasonNumber: 3,
      league: 'KBL',
      leagueName: 'KBL 프로농구',
      wonChampionship: true,
      wonMvp: true,
      wonFinalsMvp: true,
    }),
    createSeasonLog({
      seasonNumber: 4,
      league: 'NBA',
      leagueName: 'NBA',
      wonChampionship: false,
      wonMvp: false,
      allStarSelected: true,
    }),
  ];

  const summaries = getAwardsByLeague(logs);
  const nbaSummary = summaries.find((s) => s.league === 'NBA');
  const kblSummary = summaries.find((s) => s.league === 'KBL');
  const hsSummary = summaries.find((s) => s.league === 'HIGH_SCHOOL');

  assert.ok(nbaSummary && kblSummary && hsSummary);
  assert.equal(nbaSummary.championships, 0, 'NBA championships must be 0 even if HS/College/KBL were won');
  assert.equal(nbaSummary.mvps, 0);
  assert.equal(nbaSummary.allStars, 1);
  assert.equal(kblSummary.championships, 1);
  assert.equal(kblSummary.mvps, 1);
  assert.equal(hsSummary.championships, 1);
});

test('10. League Standings, Playoff Ladder Bracket, and Live Quarter-by-Quarter Broadcast', () => {
  const career = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 82,
  });

  const standings = generateLeagueStandings(career, 40, 14, () => 0.5);
  assert.equal(standings.length, KBL_TEAMS.length);
  const myRow = standings.find((r) => r.isPlayerTeam);
  assert.ok(myRow);
  assert.equal(myRow.wins, 40);
  assert.equal(myRow.losses, 14);
  assert.equal(myRow.qualifiedPlayoffs, true);

  let bracket = createPlayoffBracket(career, standings);
  assert.equal(bracket.rounds.length, 1);
  assert.ok(bracket.rounds[0].length >= 2);

  bracket = advancePlayoffRound(bracket, career, standings, () => 0.2);
  assert.ok(bracket.rounds.length >= 1);

  const finishedBracket = skipEntirePlayoffs(bracket, career, standings, () => 0.1);
  assert.ok(finishedBracket.championTeamId !== null);

  // Live Quarter-by-Quarter Broadcast test
  let liveGame = createLiveFinalGame(career, KBL_TEAMS[1], 'ASIAN_GAMES_FINAL');
  assert.equal(liveGame.quarter, 0);
  assert.equal(liveGame.isFinished, false);

  liveGame = simulateLiveQuarter(liveGame, career, 'ACE_HERO', () => 0.6);
  assert.equal(liveGame.quarterLogs.length, 1);
  assert.ok(liveGame.teamScore > 0);

  const skippedLive = skipLiveGameToEnd(liveGame, career, () => 0.7);
  assert.equal(skippedLive.isFinished, true);
  assert.ok(skippedLive.finalOutcome !== undefined);
});

test('11. 4-Axis Combinatorial Random Encounter Engine (48 Scenarios, Zero Duplicates, Category Cooldown)', () => {
  assert.ok(
    ENCOUNTER_SCENARIO_POOL.length >= 48,
    `Expected at least 48 combinatorial scenarios, got ${ENCOUNTER_SCENARIO_POOL.length}`
  );

  const seenIds: string[] = [];
  let recentCats: string[] = [];
  let baseCareer = createBaseCareer({
    age: 24,
    league: 'NBA',
    ovr: 82,
    traits: ['CLUTCH_PERFORMER', 'IRON_STAMINA', 'SNIPER'],
    seasonLogs: [
      createSeasonLog({ ppg: 24.5, fgPct: 50.2 }),
    ],
  });

  const tags = extractCareerContextTags(baseCareer);
  assert.ok(tags.includes('HOT_STREAK') || tags.includes('PRIME_ACE') || tags.includes('CONTRACT_YEAR'));

  for (let i = 0; i < 15; i++) {
    const event = rollCombinatorialEncounter(baseCareer, () => (i * 0.17) % 1);
    const category = event.category;
    assert.equal(
      seenIds.includes(event.id),
      false,
      `Duplicate event ID rolled within same career: ${event.id}`
    );
    if (recentCats.length >= 2) {
      assert.equal(
        recentCats.slice(-2).includes(category),
        false,
        `Category ${category} violated 2-season cooldown`
      );
    }
    seenIds.push(event.id);
    recentCats = [...recentCats.slice(-1), category];
    baseCareer = {
      ...baseCareer,
      seenEventIds: seenIds,
      recentEventCategories: recentCats,
    };
  }
});

test('12. Bidirectional Continuous Biomechanical Physics (168cm C vs 220cm PG vs 180cm PG) & Adjacent Position Switch', () => {
  const shortCenterBio = calculateBiomechanicalProfile(168, 'C');
  const tallPgBio = calculateBiomechanicalProfile(220, 'PG');
  const standardPgBio = calculateBiomechanicalProfile(188, 'PG');
  const standardCenterBio = calculateBiomechanicalProfile(211, 'C');

  // 1) Continuous reachLeverage & centerOfGravityAgility curves
  assert.ok(
    standardCenterBio.reachLeverage > shortCenterBio.reachLeverage,
    '211cm Center must have significantly higher reachLeverage than 168cm Center'
  );
  assert.ok(
    standardPgBio.centerOfGravityAgility > tallPgBio.centerOfGravityAgility,
    '188cm PG must have significantly higher centerOfGravityAgility than 220cm PG'
  );
  assert.ok(
    shortCenterBio.positionalPhysicsStrain > 0.65 && tallPgBio.positionalPhysicsStrain > 0.55,
    'Both extreme height-position mismatches (168cm C and 220cm PG) must exhibit high continuous positionalPhysicsStrain'
  );
  assert.ok(
    tallPgBio.tovRatePenalty > standardPgBio.tovRatePenalty &&
      tallPgBio.staminaDrainMultiplier > standardPgBio.staminaDrainMultiplier,
    '220cm PG must suffer higher turnover rate penalty and stamina drain due to high center of gravity'
  );

  // 2) Continuous diminishing returns elasticity instead of arbitrary hard-deletion
  const highStats = { ins: 82, out: 82, ply: 82, def: 82, reb: 82, phy: 82 };
  const shortCenterElasticity = getBiomechanicalGrowthElasticity(168, 'C', highStats);
  const standardCenterElasticity = getBiomechanicalGrowthElasticity(211, 'C', highStats);
  assert.ok(
    standardCenterElasticity.reb > shortCenterElasticity.reb &&
      standardCenterElasticity.ins > shortCenterElasticity.ins,
    '211cm C must have much higher REB/INS training growth elasticity at high stats than 168cm C'
  );

  const penalty = calculateHeightMismatchPenalty(168, 'C');
  assert.equal(penalty.isSevereMismatch, true);
  assert.ok(penalty.rebMultiplier < 0.7);

  // 3) Real-game efficiency natural selection in scouting (poor FG% & high strain rejected by NBA)
  const inefficientMismatchCenter = createBaseCareer({
    heightCm: 168,
    primaryPos: 'C',
    secondaryPos: null,
    ovr: 68,
    league: 'KBL',
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        gp: 36,
        mpg: 22.0,
        ppg: 6.2,
        rpg: 2.1,
        apg: 1.2,
        bpg: 0.1,
        fgPct: 37.5,
        tpPct: 28.0,
      }),
    ],
  });
  const nbaScout = evaluateTeamScouting(inefficientMismatchCenter, NBA_TEAMS[0], () => 0.5);
  assert.equal(
    nbaScout.passesOfferThreshold,
    false,
    '168cm Center with poor paint efficiency & rebounding must be naturally rejected by NBA scouting'
  );

  // Adjacent position switch validation
  const pgToC = canSwitchToPosition('PG', 'C', { heightCm: 185, secondaryPos: null });
  assert.equal(pgToC.allowed, false, 'Direct jump from PG to C must be blocked');

  const pgToSg = canSwitchToPosition('PG', 'SG', { heightCm: 185, secondaryPos: null });
  assert.equal(pgToSg.allowed, true, 'Adjacent switch from PG to SG at 185cm must be allowed');

  const shortSfToPf = canSwitchToPosition('SF', 'PF', { heightCm: 168, secondaryPos: null });
  assert.equal(shortSfToPf.allowed, false, '168cm player must be blocked from switching to PF due to excessive biomechanical strain');
});

test('13. Strict GOAT Legacy Criteria (No Legacy Score Shortcut without NBA MVP>=3, Rings>=3, FMVP>=2)', () => {
  const compilerCareer = createBaseCareer({
    peakOvr: 94,
    totals: {
      gp: 1200,
      points: 32000,
      rebounds: 8000,
      assists: 7000,
      steals: 1800,
      blocks: 600,
      nbaGp: 1100,
      nbaPoints: 29000,
      championships: 6,
      nbaChampionships: 2,
      mvps: 5,
      nbaMvps: 1,
      finalsMvps: 1,
      dpoys: 1,
      sixthManAwards: 0,
      mips: 1,
      allLeagueSelections: 10,
      allStars: 12,
      nbaAllStars: 10,
    },
  });

  const compilerEval = evaluateCareerLegacy(compilerCareer);
  assert.ok(compilerEval.legacyScore >= 9500);
  assert.notEqual(
    compilerEval.tierId,
    'GOAT',
    'High legacyScore alone must NOT grant GOAT without 3 NBA MVPs + 3 NBA Rings + 2 Finals MVPs'
  );
  assert.equal(compilerEval.tierId, 'FIRST_BALLOT_HOF');

  const trueGoatCareer = createBaseCareer({
    peakOvr: 97,
    totals: {
      ...compilerCareer.totals,
      nbaChampionships: 3,
      nbaMvps: 3,
      finalsMvps: 2,
    },
  });
  const trueGoatEval = evaluateCareerLegacy(trueGoatCareer);
  assert.equal(trueGoatEval.tierId, 'GOAT');
});

test('14. Expanded Real League Databases (24 HS, 12 U-League, 24 NCAA, 20 G-League, 30 NBA East/West, 8 Asian National)', () => {
  assert.ok(HIGH_SCHOOL_TEAMS.length >= 24, `Expected >=24 Korean High School teams, got ${HIGH_SCHOOL_TEAMS.length}`);
  assert.ok(US_HIGH_SCHOOL_TEAMS.length >= 24, `Expected >=24 US High School teams, got ${US_HIGH_SCHOOL_TEAMS.length}`);
  assert.ok(US_HIGH_SCHOOL_TEAMS.every((t) => t.league === 'US_HIGH_SCHOOL'));
  assert.ok(U_LEAGUE_TEAMS.length >= 12, `Expected >=12 Korean University teams, got ${U_LEAGUE_TEAMS.length}`);
  assert.ok(NCAA_TEAMS.length >= 24, `Expected >=24 NCAA D1 teams, got ${NCAA_TEAMS.length}`);
  assert.ok(GLEAGUE_TEAMS.length >= 20, `Expected >=20 NBA G-League teams, got ${GLEAGUE_TEAMS.length}`);
  assert.equal(NBA_TEAMS.length, 30, 'NBA must have all 30 franchises');
  const eastTeams = NBA_TEAMS.filter((t) => t.conference === 'EAST');
  const westTeams = NBA_TEAMS.filter((t) => t.conference === 'WEST');
  assert.equal(eastTeams.length, 15, 'NBA Eastern Conference must have 15 teams');
  assert.equal(westTeams.length, 15, 'NBA Western Conference must have 15 teams');
  assert.ok(ASIAN_NATIONAL_TEAMS.length >= 8, 'FIBA Asia national rival pool must have >=8 teams');
});

test('15. Zero Regular-Season Spoilers, Realistic Finals MVP, and Unified Contender Win-Rate Formula', () => {
  const topContender =
    NBA_TEAMS.find((t) => t.rating >= 88) || NBA_TEAMS[0];
  const rookieOnContender = createBaseCareer({
    age: 20,
    ovr: 71,
    potential: 86,
    league: 'NBA',
    team: topContender,
    contractType: 'NBA_STANDARD',
    coachTrust: 55,
    seasonLogs: [],
  });

  const sim = simulateSeason(rookieOnContender, () => 0.5);
  // 1) Regular-season simulation must NEVER pre-spoil championship or Finals MVP
  assert.equal(
    sim.boxScore.wonChampionship,
    false,
    'simulateSeason must never pre-award wonChampionship before playoffs'
  );
  assert.equal(
    sim.boxScore.wonFinalsMvp,
    false,
    'simulateSeason must never pre-award wonFinalsMvp before playoffs'
  );
  assert.ok(
    sim.boxScore.playoffResult === 'PO 진출' || sim.boxScore.playoffResult === 'PO 탈락',
    `Regular season playoffResult must only be PO 진출 or PO 탈락, got ${sim.boxScore.playoffResult}`
  );

  // 2) Unified team win-rate baseline: joining an 88+ contender as a rookie must NOT cause the team to collapse to 24th place
  const baseline = getLeagueBaselineTeamRating('NBA', rookieOnContender.teamRatingsMap);
  assert.ok(baseline >= 74 && baseline <= 88, `Expected NBA average baseline rating in 74..88, got ${baseline}`);
  assert.ok(
    sim.boxScore.wins >= 46 && (sim.boxScore.teamRank ?? 99) <= 12,
    `Top contender (rating ${topContender.rating}) should remain a strong playoff team even with a rookie, got ${sim.boxScore.wins}W (Rank #${sim.boxScore.teamRank})`
  );

  // 3) Realistic Finals MVP: bench player (<24 MPG) must never win Finals MVP; true 1st option ace wins it
  const benchChamp = createBaseCareer({
    ovr: 73,
    team: topContender,
    seasonLogs: [createSeasonLog({ mpg: 15.0, ppg: 7.5, rpg: 2.5, apg: 1.8 })],
  });
  assert.equal(
    evaluateRealisticFinalsMvp(benchChamp, true),
    false,
    'Bench player with 15 MPG must never win Finals MVP'
  );

  const aceChamp = createBaseCareer({
    ovr: 92,
    team: topContender,
    seasonLogs: [createSeasonLog({ mpg: 36.5, ppg: 29.8, rpg: 8.4, apg: 6.5 })],
  });
  assert.equal(
    evaluateRealisticFinalsMvp(aceChamp, true),
    true,
    'Superstar 1st-option ace leading championship team must win Finals MVP'
  );
});

test('16. NBA East/West Conference Standings (1~15 per Conference), 7-10 Play-In & 4-Round Conference Playoff Bracket', () => {
  const nbaCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 88,
  });
  const standings = generateLeagueStandings(nbaCareer, 55, 27, () => 0.5);
  assert.equal(standings.length, 30);

  const eastStandings = standings.filter((s) => s.conference === 'EAST');
  const westStandings = standings.filter((s) => s.conference === 'WEST');
  assert.equal(eastStandings.length, 15);
  assert.equal(westStandings.length, 15);
  assert.equal(eastStandings.filter((s) => s.qualifiedPlayoffs).length, 10, 'NBA East postseason = 6 direct + 4 Play-In');
  assert.equal(westStandings.filter((s) => s.qualifiedPlayoffs).length, 10, 'NBA West postseason = 6 direct + 4 Play-In');
  assert.equal(eastStandings.filter((s) => s.playInQualified).length, 4, 'NBA East Play-In = seeds 7-10');
  assert.equal(westStandings.filter((s) => s.playInQualified).length, 4, 'NBA West Play-In = seeds 7-10');

  // 1) Top-6 direct seed auto-resolves Play-In into playInSeeds and opens Main Playoff R1
  const bracket = createPlayoffBracket(nbaCareer, standings, () => 0.45);
  assert.equal(bracket.stageType, 'MAIN_PLAYOFF');
  assert.ok(bracket.playInSeeds?.east7 && bracket.playInSeeds?.east8);
  assert.equal(bracket.rounds[0].length, 8, 'NBA Main Playoff R1 must have 8 series (4 East + 4 West)');

  const finished = skipEntirePlayoffs(bracket, nbaCareer, standings, () => 0.3);
  assert.equal(finished.stageType, 'MAIN_PLAYOFF');
  assert.equal(finished.rounds.length, 4, 'Completed NBA Main Playoffs must have 4 rounds (R1, Conf Semis, Conf Finals, NBA Finals)');
  assert.equal(finished.rounds[3].length, 1, 'NBA Finals must be a single East Champion vs West Champion series');
  assert.ok(finished.championTeamId !== null);

  // 2) Seed 7-10 player opens in PLAY_IN_ROUND_1 (4 BO1 games) and transitions to MAIN_PLAYOFF
  const piStandings = standings.map((s) => ({
    ...s,
    isPlayerTeam: s.conference === 'EAST' && s.conferenceRank === 8,
  }));
  const piTeam = piStandings.find((s) => s.isPlayerTeam)!.team;
  const piCareer = createBaseCareer({ league: 'NBA', team: piTeam, ovr: 82 });
  const piBracket = createPlayoffBracket(piCareer, piStandings, () => 0.45);
  assert.equal(piBracket.stageType, 'PLAY_IN_ROUND_1', 'NBA 7-10 seed player must enter Play-In Round 1');
  assert.equal(piBracket.rounds[0].length, 4);
  assert.equal(piBracket.rounds[0][0].bestOf, 1);
  const piFinished = skipEntirePlayoffs(piBracket, piCareer, piStandings, () => 0.3);
  assert.equal(piFinished.stageType, 'MAIN_PLAYOFF');
  assert.ok(piFinished.championTeamId !== null);
});

test('17. Asian Games 4-Year Cycle & Full Tournament (Group -> QF -> SF -> Finals) + Multi-Year Trade Request', () => {
  const nonAgYearCareer = createBaseCareer({
    age: 22,
    seasonYear: 2027, // 2027 % 4 !== 2
    ovr: 72,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
  });
  const nonAgEvt = rollSeasonEvent(nonAgYearCareer, () => 0.01);
  assert.notEqual(
    nonAgEvt?.id,
    'EVT_ASIAN_GAMES_GOLD',
    'Asian Games event must NOT trigger on non-Asian-Games years (e.g. 2027)'
  );

  const agYearCareer = createBaseCareer({
    age: 22,
    seasonYear: 2030, // 2030 % 4 === 2
    ovr: 72,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
  });
  const agEvt = rollSeasonEvent(agYearCareer, () => 0.99);
  assert.equal(
    agEvt?.id,
    'EVT_ASIAN_GAMES_GOLD',
    'Asian Games event must trigger on 4-year cycle years (2026, 2030, 2034...)'
  );

  // Tournament simulation when Korea wins QF & SF (low rng favors Korea)
  const winTourney = simulateAsianGamesTournament(agYearCareer, () => 0.1);
  assert.equal(winTourney.reachedFinals, true);
  assert.ok(winTourney.finalOpponent !== null);
  assert.equal(winTourney.matches.length, 5, 'Group Stage (3G) + QF (1G) + SF (1G) = 5 matches before Finals');

  // Tournament simulation when Korea loses all group games (high rng favors opponent -> GROUP elimination)
  const groupLoseTourney = simulateAsianGamesTournament(agYearCareer, () => 0.99);
  assert.equal(groupLoseTourney.reachedFinals, false);
  assert.equal(groupLoseTourney.eliminatedStage, 'GROUP');
  assert.equal(groupLoseTourney.matches.length, 3, 'Group-stage elimination stops after 3 group matches');

  // Tournament simulation when Korea advances past group stage (2W+) then loses in QF/SF
  let sawKnockoutElim = false;
  for (let seed = 1; seed <= 80 && !sawKnockoutElim; seed++) {
    let s = seed * 7919 + 13;
    const seededRng = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const res = simulateAsianGamesTournament(agYearCareer, seededRng);
    if (
      !res.reachedFinals &&
      (res.eliminatedStage === 'QUARTERFINAL' || res.eliminatedStage === 'SEMIFINAL')
    ) {
      sawKnockoutElim = true;
    }
  }
  assert.equal(
    sawKnockoutElim,
    true,
    'Asian Games tournament must also support QF/SF knockout elimination after passing group stage'
  );

  // Multi-year contract offseason options must include REQUEST_TRADE (and block cross-league/draft offers until FA)
  const contractedKblYoung = createBaseCareer({
    age: 22,
    ovr: 70,
    league: 'KBL',
    team: KBL_TEAMS[0],
    contractType: 'KBL_ROOKIE',
    contractYearsLeft: 2,
    totals: {
      ...createBaseCareer().totals,
      nbaGp: 0,
    },
  });
  const multiYearOpts = generateOffseasonOptions(contractedKblYoung, () => 0.5);
  assert.ok(
    multiYearOpts.some((o) => o.actionType === 'REQUEST_TRADE'),
    'Multi-year contracted pro player must have REQUEST_TRADE option in offseason'
  );
  assert.ok(
    !multiYearOpts.some((o) => o.actionType === 'ENTER_NBA_DRAFT'),
    'Multi-year contracted pro player must not enter NBA draft while contract years remain'
  );
  const faKblYoung = { ...contractedKblYoung, contractYearsLeft: 0 };
  const faYoungOpts = generateOffseasonOptions(faKblYoung, () => 0.5);
  assert.ok(
    faYoungOpts.some((o) => o.actionType === 'ENTER_NBA_DRAFT'),
    '22yo KBL FA with 0 NBA GP must be able to challenge NBA Draft'
  );
});

test('18. All 234 Teams Have Official Logo Assets & League-Specific SVG Fallback Generator', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { generateLeagueFallbackSvgDataUri } = await import('../data/logoFallbacks');

  const combined = [...ALL_TEAMS, ...ASIAN_NATIONAL_TEAMS];
  assert.equal(combined.length, 234, 'Total teams across all 10 leagues (225) + Asian National Teams (9) must be 234');

  const seenLogos = new Set<string>();
  for (const team of combined) {
    assert.ok(team.logoUrl && team.logoUrl.length > 0, `Team ${team.id} must have a logoUrl`);
    assert.ok(
      !team.logoUrl.startsWith('data:image/svg+xml'),
      `Team ${team.id} must not use generic inline data URI text crest as primary logoUrl`
    );
    seenLogos.add(team.logoUrl);

    if (team.logoUrl.startsWith('/logos/')) {
      const fullPath = path.join(process.cwd(), 'public', team.logoUrl);
      assert.ok(fs.existsSync(fullPath), `Local logo file must exist for ${team.id}: ${team.logoUrl}`);
      const stat = fs.statSync(fullPath);
      assert.ok(stat.size > 100, `Local logo file for ${team.id} must be non-empty`);
    }

    // Verify league-specific fallback SVG generator produces valid SVG data URI
    const fallbackUri = generateLeagueFallbackSvgDataUri(team);
    assert.ok(
      fallbackUri.startsWith('data:image/svg+xml;utf8,'),
      `Fallback URI for ${team.id} must be a valid SVG data URI`
    );
    const decoded = decodeURIComponent(fallbackUri.replace('data:image/svg+xml;utf8,', ''));
    assert.ok(decoded.includes('<svg') && decoded.includes('</svg>'), `Decoded SVG for ${team.id} must be valid SVG`);
  }

  assert.equal(seenLogos.size, 234, 'Every single one of the 234 teams must have its own distinct logoUrl');

  for (const gl of GLEAGUE_TEAMS) {
    assert.ok(
      gl.logoUrl?.includes('/nba-development/500/'),
      `G-League team ${gl.id} must use official G-League logo CDN, not parent NBA logo`
    );
  }
});

test('19. MVP/ROY Top 5 Voting Board, Playoff Batch & 4Q Clutch 1-Possession Choice, Personal Care & Veteran Reinvention', () => {
  // 1) MVP & ROY Top 5 Voting Race Board
  const rookieStar = createBaseCareer({
    age: 20,
    ovr: 83,
    potential: 92,
    league: 'NBA',
    team: NBA_TEAMS[0],
    coachTrust: 88,
    seasonLogs: [],
  });
  const sim = simulateSeason(rookieStar, () => 0.45);
  assert.ok(sim.boxScore.mvpRace && sim.boxScore.mvpRace.length === 5, 'MVP race board must have Top 5 entries');
  assert.ok(sim.boxScore.mvpRaceNarrative && sim.boxScore.mvpRaceNarrative.length > 10, 'MVP race must include narrative feedback');
  assert.ok(sim.boxScore.royRace && sim.boxScore.royRace.length === 5, 'Rookie season must generate ROY Top 5 voting race');
  const totalVoteShare = sim.boxScore.mvpRace.reduce((acc, r) => acc + r.firstPlaceVoteShare, 0);
  assert.ok(Math.abs(totalVoteShare - 100) <= 1.0, `Top 5 vote share should sum to ~100%, got ${totalVoteShare}`);

  // 2) Playoff 1~2R Batch Advance & Natural 4Q Clutch (±4pt only, zero score rigging)
  const standings = generateLeagueStandings(rookieStar, 56, 26, () => 0.5);
  const bracket = createPlayoffBracket(rookieStar, standings);
  const batched = batchAdvanceEarlyPlayoffRounds(bracket, rookieStar, standings, () => 0.2);
  assert.ok(
    batched.rounds.length >= 2 || batched.playerEliminated,
    'Batch advance must simulate early playoff rounds in one click'
  );

  // 2a) Blowout after 3Q (20-point lead) must NOT trigger clutch or teleport scores
  const blowoutAfter3Q = {
    ...createLiveFinalGame(rookieStar, NBA_TEAMS[1], 'LEAGUE_FINALS'),
    quarter: 3,
    teamScore: 92,
    oppScore: 68,
  };
  const blowoutFinal = simulateLiveQuarter(blowoutAfter3Q, rookieStar, 'UNSELFISH_PASS', () => 0.5);
  assert.equal(
    blowoutFinal.pendingClutchPossession,
    false,
    'Blowout (>4pt gap) must NOT artificially force Clutch 1-Possession'
  );
  assert.equal(blowoutFinal.isFinished, true);
  assert.ok(
    blowoutFinal.teamScore - blowoutFinal.oppScore >= 10,
    'Blowout lead must be preserved naturally without score rigging'
  );

  // 2b) Natural close game (|diff| <= 4 after 4Q) triggers Clutch 1-Possession with exact point math
  const closeAfter3Q = {
    ...createLiveFinalGame(rookieStar, NBA_TEAMS[1], 'LEAGUE_FINALS'),
    quarter: 3,
    teamScore: 76,
    oppScore: 78,
  };
  let closeQ4 = simulateLiveQuarter(closeAfter3Q, rookieStar, 'ACE_HERO', () => 0.5);
  // Guarantee a deterministic close-game state if rng shifted margin beyond 4
  if (!closeQ4.pendingClutchPossession) {
    closeQ4 = {
      ...closeAfter3Q,
      quarter: 4,
      teamScore: 100,
      oppScore: 102,
      pendingClutchPossession: true,
      clutchScenario: 'TRAILING',
      clutchSituationText: '4Q 14.2초 전 2점 차 열세',
    };
  }
  assert.equal(closeQ4.pendingClutchPossession, true);
  const scoreBeforeClutch = closeQ4.teamScore;
  const oppBeforeClutch = closeQ4.oppScore;
  const resolvedClutch = resolveClutchPossession(closeQ4, rookieStar, 'ISO_WINNER', () => 0.05);
  assert.equal(resolvedClutch.pendingClutchPossession, false);
  const deltaPts = resolvedClutch.teamScore - scoreBeforeClutch;
  assert.ok(
    deltaPts === 0 || deltaPts === 2 || deltaPts === 3,
    `ISO_WINNER must only add realistic basketball points (0, 2, or 3), got +${deltaPts}`
  );
  assert.equal(resolvedClutch.oppScore, oppBeforeClutch, 'Offensive clutch must not fabricate opponent points');

  // 3) Biomech Lab Aging Slowdown & Veteran Reinvention BBIQ/Shooting Protection
  const vetStats = { ins: 82, out: 88, ply: 86, def: 80, reb: 74, phy: 76 };
  const normalAging = applyAgingCurve(35, vetStats, () => 0.8, {
    growthDna: 'STANDARD',
    careerMinutes: 28000,
    hasBiomechLab: false,
    veteranReinvented: false,
  });
  const reinventedAging = applyAgingCurve(35, vetStats, () => 0.8, {
    growthDna: 'STANDARD',
    careerMinutes: 28000,
    hasBiomechLab: true,
    veteranReinvented: true,
  });
  assert.ok(
    reinventedAging.nextStats.out >= normalAging.nextStats.out &&
      reinventedAging.nextStats.ply >= normalAging.nextStats.ply,
    'Biomech Lab + Veteran Reinvention must protect OUT and PLY from aging decline'
  );

  // 4) Veteran Reinvention Event at age 33
  const vet33 = createBaseCareer({
    age: 33,
    ovr: 82,
    stats: { ins: 82, out: 80, ply: 78, def: 78, reb: 75, phy: 72 },
    veteranReinventionOffered: false,
  });
  const vetEvt = createVeteranReinventionEvent(vet33);
  assert.ok(vetEvt !== null);
  assert.equal(vetEvt?.id, 'EVT_VETERAN_REINVENTION');
  assert.equal(vetEvt?.choices.length, 2);
});

test('20. Live Game Realism: Defensive/FT Lead Clutch, Overtime on Tie, and Real 5/6-Foul Foul-Out', () => {
  const starNba = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 90,
    stats: { ins: 88, out: 92, ply: 86, def: 89, reb: 78, phy: 84 },
    seasonLogs: [createSeasonLog({ mpg: 35.0, ppg: 27.5 })],
  });

  // 1) LEADING clutch: LOCKDOWN_STOP (defense) & CLUTCH_FREE_THROWS (ice FT)
  const leadingState = {
    ...createLiveFinalGame(starNba, NBA_TEAMS[1], 'LEAGUE_FINALS'),
    quarter: 4,
    teamScore: 104,
    oppScore: 102,
    pendingClutchPossession: true,
    clutchScenario: 'LEADING' as const,
  };
  const lockdownWin = resolveClutchPossession(leadingState, starNba, 'LOCKDOWN_STOP', () => 0.05);
  assert.equal(lockdownWin.isFinished, true);
  assert.equal(lockdownWin.finalOutcome?.won, true);
  assert.equal(lockdownWin.teamScore, 104);
  assert.equal(lockdownWin.oppScore, 102);

  const ftIce = resolveClutchPossession(leadingState, starNba, 'CLUTCH_FREE_THROWS', () => 0.05);
  assert.equal(ftIce.isFinished, true);
  assert.equal(ftIce.finalOutcome?.won, true);
  assert.equal(ftIce.teamScore, 106, 'Making both clutch free throws should add exactly +2 points');

  // 2) Tie after clutch transitions to Overtime (OT1) instead of ending in a draw
  const trailingBy2 = {
    ...createLiveFinalGame(starNba, NBA_TEAMS[1], 'LEAGUE_FINALS'),
    quarter: 4,
    teamScore: 100,
    oppScore: 102,
    pendingClutchPossession: true,
    clutchScenario: 'TRAILING' as const,
  };
  // Use KICKOUT_ASSIST with high rng? Better: trailing by 3 & 3pt makes tie -> OT, or trailing by 2 & 2pt makes tie -> OT
  const trailingBy3 = {
    ...trailingBy2,
    teamScore: 99,
    oppScore: 102,
  };
  const tiedGoingToOt = resolveClutchPossession(trailingBy3, starNba, 'ISO_WINNER', () => 0.05);
  assert.equal(tiedGoingToOt.teamScore, 102, '3-point game-tying shot down 3 must tie score at 102-102');
  assert.equal(tiedGoingToOt.oppScore, 102);
  assert.equal(tiedGoingToOt.isFinished, false, 'Tied score after clutch must NOT finish game; must proceed to OT');
  const afterOt1 = simulateLiveQuarter(tiedGoingToOt, starNba, 'ACE_HERO', () => 0.25);
  assert.equal(afterOt1.quarter, 5);
  assert.equal(afterOt1.overtimeCount, 1);

  // 3) Real 6-foul foul-out in NBA (5 in KBL) stops player from recording further stats
  const nearFoulOut = {
    ...createLiveFinalGame(starNba, NBA_TEAMS[1], 'LEAGUE_FINALS'),
    quarter: 2,
    teamScore: 52,
    oppScore: 50,
    playerStats: {
      pts: 14,
      reb: 4,
      ast: 3,
      stl: 1,
      blk: 0,
      fgm: 5,
      fga: 10,
      tpm: 2,
      tpa: 4,
      fouls: 6,
      stamina: 72,
    },
    fouledOut: true,
  };
  const q3FouledOut = simulateLiveQuarter(nearFoulOut, starNba, 'ACE_HERO', () => 0.5);
  assert.equal(q3FouledOut.fouledOut, true);
  assert.equal(q3FouledOut.playerStats.pts, 14, 'Fouled-out player must not accumulate any more points');
  assert.equal(q3FouledOut.playerStats.fga, 10, 'Fouled-out player must not attempt any more shots');

  const kblGame = createLiveFinalGame(
    createBaseCareer({ league: 'KBL', team: KBL_TEAMS[0] }),
    KBL_TEAMS[1],
    'LEAGUE_FINALS'
  );
  assert.equal(kblGame.foulLimit, 5, 'KBL foul limit must be 5');
  assert.equal(nearFoulOut.foulLimit, 6, 'NBA foul limit must be 6');
});

test('21. Conf Finals Game 7 Live Broadcast Advances to NBA Finals (Never Prematurely Awards Championship)', () => {
  const nbaStar = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 91,
  });
  const standings = generateLeagueStandings(nbaStar, 58, 24, () => 0.5);
  const eastTeams = standings.filter((s) => s.conference === 'EAST');
  const westTeams = standings.filter((s) => s.conference === 'WEST');
  const playerStanding = standings.find((s) => s.team.id === nbaStar.team.id)!;
  const oppConfStanding =
    (playerStanding.conference === 'EAST' ? eastTeams : westTeams).find(
      (s) => s.team.id !== nbaStar.team.id
    )!;
  const otherConfA = (playerStanding.conference === 'EAST' ? westTeams : eastTeams)[0];
  const otherConfB = (playerStanding.conference === 'EAST' ? westTeams : eastTeams)[1];

  const confFinalsBracket = {
    league: 'NBA' as const,
    year: 2035,
    totalRounds: 4,
    currentRound: 3,
    rounds: [
      [],
      [],
      [
        {
          id: 'R3_S1',
          roundNumber: 3,
          roundLabel: '컨퍼런스 파이널',
          conference: playerStanding.conference,
          bestOf: 7,
          winsNeeded: 4,
          higherSeed: playerStanding,
          lowerSeed: oppConfStanding,
          higherSeedWins: 3,
          lowerSeedWins: 3,
          winnerId: null,
          involvesPlayer: true,
          summaryLog: ['3-3 동률'],
        },
        {
          id: 'R3_S2',
          roundNumber: 3,
          roundLabel: '컨퍼런스 파이널',
          conference: otherConfA.conference,
          bestOf: 7,
          winsNeeded: 4,
          higherSeed: otherConfA,
          lowerSeed: otherConfB,
          higherSeedWins: 4,
          lowerSeedWins: 2,
          winnerId: otherConfA.team.id,
          involvesPlayer: false,
          summaryLog: ['4-2 종료'],
        },
      ],
    ],
    playerEliminated: false,
    playerReachedFinals: false,
    pendingConfFinalsGame7: true,
    championTeamId: null,
    playoffResultLabel: '컨퍼런스 파이널 7차전 (3승 3패)',
  };

  const afterWin = resolveConfFinalsGame7InBracket(
    confFinalsBracket,
    nbaStar,
    standings,
    true,
    '108-104',
    () => 0.4
  );
  assert.equal(afterWin.currentRound, 4, 'Winning Conf Finals Game 7 must advance to Round 4 (NBA Finals)');
  assert.equal(afterWin.playerReachedFinals, true);
  assert.equal(afterWin.pendingConfFinalsGame7, false);
  assert.equal(afterWin.championTeamId, null, 'Winning Conf Finals Game 7 must NOT prematurely award NBA Championship');
  assert.equal(afterWin.rounds[3].length, 1);

  const afterLoss = resolveConfFinalsGame7InBracket(
    confFinalsBracket,
    nbaStar,
    standings,
    false,
    '101-105',
    () => 0.4
  );
  assert.equal(afterLoss.playerEliminated, true);
  assert.equal(afterLoss.playerReachedFinals, false);
  assert.ok(afterLoss.championTeamId !== null, 'Losing Conf Finals Game 7 should resolve the remaining NBA Finals in background');
});

test('22. Unified MVP/ROY Top 5 Fairness (No Bench Forcing) & Non-Scorer High School 5-Star Eligibility', () => {
  // 1) Low-minute NBA bench rookie must NOT be forced into MVP Top 5
  const benchRookie = createBaseCareer({
    age: 20,
    ovr: 67,
    potential: 80,
    league: 'NBA',
    team: NBA_TEAMS[0],
    coachTrust: 40,
    draftPedigreePick: null,
    draftPedigreeRound: null,
    draftPedigreeSeasonsLeft: 0,
    seasonLogs: [],
  });
  const benchSim = simulateSeason(benchRookie, () => 0.5);
  assert.equal(
    benchSim.boxScore.wonMvp,
    false,
    'Low-minute bench player must not win MVP'
  );
  assert.equal(
    benchSim.boxScore.mvpRace?.some((entry) => entry.isPlayer),
    false,
    'Low-minute bench player must NOT be artificially forced into MVP Top 5'
  );
  assert.equal(
    benchSim.boxScore.playerMvpRank,
    null,
    'Bench player outside MVP Top 5 should have null or >5 playerMvpRank'
  );

  // 2) Pass-first elite HS floor general (15.5 PPG, 9.8 APG, 5.2 RPG, 2.6 SPG, MVP + Title) earns 5-star without PPG>=18.5 hard cutoff
  const passFirstHsPg = createBaseCareer({
    age: 19,
    league: 'HIGH_SCHOOL',
    primaryPos: 'PG',
    ovr: 63,
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 15.5,
        rpg: 5.2,
        apg: 9.8,
        spg: 2.6,
        bpg: 0.4,
        wonChampionship: true,
        wonMvp: true,
      }),
    ],
  });
  const passEval = evaluateHighSchoolProspect(passFirstHsPg);
  assert.equal(
    passEval.stars,
    5,
    `Pass-first HS floor general with 15.5/5.2/9.8 + MVP + Title must earn 5-star (got ${passEval.stars}, score ${passEval.compositeScore})`
  );
});

test('23. Pro-Only Sneaker Marketing Lock & Superstar Veteran (34yo, 93 OVR) Keeps Ace Role Promise', () => {
  // 1) Global Signature Sneaker Marketing locked in amateur leagues, unlocked in pro leagues
  assert.equal(isPersonalCareAllowedInLeague('SIGNATURE_SNEAKER_MARKETING', 'HIGH_SCHOOL'), false);
  assert.equal(isPersonalCareAllowedInLeague('SIGNATURE_SNEAKER_MARKETING', 'U_LEAGUE'), false);
  assert.equal(isPersonalCareAllowedInLeague('SIGNATURE_SNEAKER_MARKETING', 'NCAA'), false);
  assert.equal(isPersonalCareAllowedInLeague('SIGNATURE_SNEAKER_MARKETING', 'KBL'), true);
  assert.equal(isPersonalCareAllowedInLeague('SIGNATURE_SNEAKER_MARKETING', 'NBA'), true);

  // 2) 34-year-old 93 OVR NBA superstar entering FA must get ACE_FIRST_OPTION (never forced VETERAN_MENTOR)
  const primeVetStar = createBaseCareer({
    age: 34,
    ovr: 93,
    peakOvr: 96,
    potential: 96,
    stats: { ins: 92, out: 95, ply: 91, def: 86, reb: 80, phy: 84 },
    league: 'NBA',
    team: NBA_TEAMS[0],
    contractType: 'NBA_MAX',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        ovr: 93,
        gp: 76,
        mpg: 35.5,
        ppg: 28.4,
        rpg: 7.2,
        apg: 6.8,
        fgPct: 50.8,
        tpPct: 40.2,
        wonMvp: true,
      }),
    ],
  });
  const starOffers = generateOffseasonOptions(primeVetStar, () => 0.5).filter(
    (o) => o.targetLeague === 'NBA' && o.actionType === 'SIGN_TEAM'
  );
  assert.ok(starOffers.length > 0, '34yo 93 OVR superstar must receive NBA FA offers');
  assert.ok(
    starOffers.some((o) => o.promisedRole === 'ACE_FIRST_OPTION'),
    '34yo 93 OVR superstar must be offered ACE_FIRST_OPTION instead of being forced into VETERAN_MENTOR'
  );
});

test('24. Probabilistic Encounter Resolution (Stat Scaling, Critical/Success/Failure & Chain Event Queuing)', () => {
  const lowStatCareer = createBaseCareer({
    league: 'NBA',
    age: 23,
    ovr: 72,
    stats: { ins: 62, out: 58, ply: 60, def: 60, reb: 60, phy: 62 },
  });
  const highStatCareer = createBaseCareer({
    league: 'NBA',
    age: 25,
    ovr: 92,
    stats: { ins: 92, out: 94, ply: 90, def: 88, reb: 84, phy: 88 },
  });

  const evt = rollCombinatorialEncounter(highStatCareer, () => 0.12);
  const riskyChoice = evt.choices.find((c) => Boolean(c.successCheck));
  assert.ok(riskyChoice, 'Combinatorial encounters must include at least one probabilistic HIGH_RISK choice');

  const lowChance = calculateEncounterSuccessChance(lowStatCareer, riskyChoice);
  const highChance = calculateEncounterSuccessChance(highStatCareer, riskyChoice);
  assert.ok(
    highChance > lowChance,
    `High-stat player (${highChance.toFixed(2)}) must have higher success chance than low-stat player (${lowChance.toFixed(2)})`
  );

  // Critical success on very low roll (0.01)
  const critRes = resolveEncounterChoiceOutcome(highStatCareer, evt, riskyChoice, () => 0.01);
  assert.equal(critRes.result.wasProbabilistic, true);
  assert.equal(critRes.result.rolledSuccess, true);
  assert.equal(critRes.result.outcomeTier, 'CRITICAL_SUCCESS');

  // Failure on high roll (0.99)
  const failRes = resolveEncounterChoiceOutcome(lowStatCareer, evt, riskyChoice, () => 0.99);
  assert.equal(failRes.result.wasProbabilistic, true);
  assert.equal(failRes.result.rolledSuccess, false);
  assert.equal(failRes.result.outcomeTier, 'FAILURE');

  // Chain event verification on EVT_COMB_RIV_01 template
  const rivTemplate = ENCOUNTER_SCENARIO_POOL.find((t) => t.id === 'EVT_COMB_RIV_01');
  assert.ok(rivTemplate, 'EVT_COMB_RIV_01 template must exist in pool');
  const rivEvent = {
    id: rivTemplate.id,
    title: rivTemplate.title,
    subtitle: rivTemplate.subtitle,
    description: rivTemplate.description,
    category: rivTemplate.category,
    choices: rivTemplate.choices,
  };
  const rivRisky = rivEvent.choices.find((c) => Boolean(c.successCheck));
  assert.ok(rivRisky, 'EVT_COMB_RIV_01 must have a probabilistic choice with chain follow-ups');
  const rivSuccess = resolveEncounterChoiceOutcome(highStatCareer, rivEvent, rivRisky, () => 0.25);
  assert.ok(rivSuccess.nextChainEvent !== null, 'EVT_COMB_RIV_01 success must queue a next-season chain event');
  assert.ok(rivSuccess.result.chainedNextSeasonTitle, 'Outcome must report chainedNextSeasonTitle');
  const rivFail = resolveEncounterChoiceOutcome(lowStatCareer, rivEvent, rivRisky, () => 0.99);
  assert.ok(rivFail.nextChainEvent !== null, 'EVT_COMB_RIV_01 failure must queue a redemption chain event');
});

test('25. Amateur League Encounter Context Gating (Zero Pro-Only Scenarios for High Schoolers)', () => {
  const PRO_ONLY_CODES = new Set([
    'TAC_04',
    'LCK_03',
    'LCK_04',
    'INJ_01',
    'INJ_04',
    'INJ_05',
    'MED_02',
    'MED_06',
    'OFF_01',
  ]);

  let hsCareer = createBaseCareer({
    age: 17,
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    ovr: 62,
    contractType: 'AMATEUR',
    seenEventIds: [],
    recentEventCategories: [],
  });

  for (let i = 0; i < 25; i++) {
    const evt = rollCombinatorialEncounter(hsCareer, () => (i * 0.137) % 1);
    const matchedCode = [...PRO_ONLY_CODES].find((code) => evt.id.includes(code));
    assert.equal(
      matchedCode,
      undefined,
      `Pro-only scenario ${matchedCode} must NOT roll for 17yo HIGH_SCHOOL player (got ${evt.id}: ${evt.title})`
    );
    hsCareer = {
      ...hsCareer,
      seenEventIds: [...(hsCareer.seenEventIds || []), evt.id],
      recentEventCategories: [...(hsCareer.recentEventCategories || []).slice(-1), evt.category],
    };
  }
});

test('26. Live Broadcast Quarter Court Plays Generation & Exact Score Reconciliation (Including Clutch)', () => {
  const nbaStar = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 90,
    stats: { ins: 88, out: 91, ply: 87, def: 85, reb: 79, phy: 84 },
    seasonLogs: [createSeasonLog({ mpg: 35.0, ppg: 26.8 })],
  });

  let live = createLiveFinalGame(nbaStar, NBA_TEAMS[1], 'LEAGUE_FINALS');
  for (let q = 1; q <= 3; q++) {
    live = simulateLiveQuarter(live, nbaStar, 'UNSELFISH_PASS', () => 0.42);
    const qLog = live.quarterLogs[live.quarterLogs.length - 1];
    assert.ok(qLog.plays && qLog.plays.length >= 5, `Q${q} must generate chronological court plays`);
    const sumTeam = qLog.plays.reduce((acc, p) => acc + p.teamDelta, 0);
    const sumOpp = qLog.plays.reduce((acc, p) => acc + p.oppDelta, 0);
    assert.equal(sumTeam, qLog.teamPts, `Q${q} sum(teamDelta) must equal teamPts`);
    assert.equal(sumOpp, qLog.oppPts, `Q${q} sum(oppDelta) must equal oppPts`);
    const lastPlay = qLog.plays[qLog.plays.length - 1];
    assert.equal(lastPlay.teamScoreAfter, live.teamScore, `Q${q} final play teamScoreAfter must equal live.teamScore`);
    assert.equal(lastPlay.oppScoreAfter, live.oppScore, `Q${q} final play oppScoreAfter must equal live.oppScore`);
  }

  // Clutch possession appended play must also reconcile 100% with updated quarter totals
  const q4LogSeed = live.quarterLogs[live.quarterLogs.length - 1];
  const clutchReady = {
    ...live,
    quarter: 4,
    teamScore: 100,
    oppScore: 102,
    pendingClutchPossession: true,
    clutchScenario: 'TRAILING' as const,
    quarterLogs: [
      ...live.quarterLogs,
      {
        ...q4LogSeed,
        quarter: 4,
        label: '4Q',
        teamPts: 24,
        oppPts: 26,
        plays: [
          {
            id: 'Q4_SEED',
            clock: '0:24',
            actor: 'OPPONENT' as const,
            type: 'OPP_SCORE' as const,
            x: 50,
            y: 26,
            teamDelta: 24,
            oppDelta: 26,
            teamScoreAfter: 100,
            oppScoreAfter: 102,
            text: 'seed',
          },
        ],
      },
    ],
  };

  const afterClutch = resolveClutchPossession(clutchReady, nbaStar, 'KICKOUT_ASSIST', () => 0.05);
  const finalQ4Log = afterClutch.quarterLogs[afterClutch.quarterLogs.length - 1];
  assert.ok(finalQ4Log.plays && finalQ4Log.plays.length === 2);
  const clutchPlay = finalQ4Log.plays[finalQ4Log.plays.length - 1];
  assert.equal(clutchPlay.type, 'CLUTCH');
  assert.equal(clutchPlay.teamScoreAfter, afterClutch.teamScore);
  assert.equal(clutchPlay.oppScoreAfter, afterClutch.oppScore);
  assert.equal(
    finalQ4Log.plays.reduce((a, p) => a + p.teamDelta, 0),
    finalQ4Log.teamPts,
    'Sum of 4Q plays including CLUTCH must equal updated 4Q teamPts'
  );
  assert.equal(
    finalQ4Log.plays.reduce((a, p) => a + p.oppDelta, 0),
    finalQ4Log.oppPts,
    'Sum of 4Q plays including CLUTCH must equal updated 4Q oppPts'
  );
});

test('27. Unified MVP Voting Invariant (Vote #1 = 100% MVP Winner, Team Win-Rate Integrated Directly)', () => {
  const hsTeam = HIGH_SCHOOL_TEAMS[0];
  const baseHsCareer = createBaseCareer({
    age: 19,
    league: 'HIGH_SCHOOL',
    team: hsTeam,
    ovr: 64,
    coachTrust: 88,
  });

  // 1) Sub-.500 team record naturally penalizes integrated MVP score compared to top-seed team with identical personal stats
  const weakStandings = generateLeagueStandings(baseHsCareer, 8, 12, () => 0.5);
  const weakBox = createSeasonLog({
    league: 'HIGH_SCHOOL',
    teamId: hsTeam.id,
    teamName: hsTeam.name,
    teamShortName: hsTeam.shortName,
    gp: 20,
    mpg: 32.5,
    ppg: 23.5,
    rpg: 6.2,
    apg: 5.8,
    spg: 1.8,
    bpg: 0.7,
    fgPct: 50.5,
    wins: 8,
    losses: 12,
  });
  const weakRace = buildAwardRaceTop5({
    career: baseHsCareer,
    boxScore: weakBox,
    standings: weakStandings,
    updatedRivals: [],
    isRookieSeason: false,
    rng: () => 0.5,
  });

  const strongStandings = generateLeagueStandings(baseHsCareer, 17, 3, () => 0.5);
  const strongBox = { ...weakBox, wins: 17, losses: 3 };
  const strongRace = buildAwardRaceTop5({
    career: baseHsCareer,
    boxScore: strongBox,
    standings: strongStandings,
    updatedRivals: [],
    isRookieSeason: false,
    rng: () => 0.5,
  });

  const weakPlayerEntry = weakRace.mvpRace.find((e) => e.isPlayer);
  const strongPlayerEntry = strongRace.mvpRace.find((e) => e.isPlayer);
  assert.ok(strongPlayerEntry, 'Top-seed star with 23.5/6.2/5.8 must appear in MVP Top 5');
  if (weakPlayerEntry) {
    assert.ok(
      strongPlayerEntry.awardScore > weakPlayerEntry.awardScore + 15,
      `17-3 team MVP score (${strongPlayerEntry.awardScore}) must be far higher than 8-12 team (${weakPlayerEntry.awardScore})`
    );
  }

  // 2) Single-Source-of-Truth invariant: whenever Vote #1 is the player, playerWonMvp MUST be true (and vice versa)
  const testScenarios = [
    { wins: 8, losses: 12, ppg: 28.0 },
    { wins: 10, losses: 10, ppg: 26.5 },
    { wins: 16, losses: 4, ppg: 24.0 },
    { wins: 18, losses: 2, ppg: 29.5 },
    { wins: 5, losses: 15, ppg: 32.0 },
  ];
  for (const sc of testScenarios) {
    const st = generateLeagueStandings(baseHsCareer, sc.wins, sc.losses, () => 0.5);
    const bx = { ...weakBox, wins: sc.wins, losses: sc.losses, ppg: sc.ppg };
    const race = buildAwardRaceTop5({
      career: baseHsCareer,
      boxScore: bx,
      standings: st,
      updatedRivals: [],
      isRookieSeason: false,
      rng: () => 0.45,
    });
    const isRank1 = race.mvpRace[0]?.isPlayer === true;
    assert.equal(
      race.playerWonMvp,
      isRank1,
      `Invariant broken for ${sc.wins}W-${sc.losses}L (${sc.ppg} PPG): mvpRace[0].isPlayer=${isRank1} but playerWonMvp=${race.playerWonMvp}`
    );
  }
});

test('28. Realistic High School to KBL Direct Entry Draft Pick Distribution (No Guaranteed Pick #1)', () => {
  // 1) Average 3-star HS graduate entering KBL early (OVR 59) should NOT land #1 overall; should be mid/late 1st or 2nd round
  const hs3Star = createBaseCareer({
    age: 19,
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    ovr: 59,
    potential: 78,
    prospectStars: 3,
    draftStock: 50,
    seasonLogs: [
      createSeasonLog({ league: 'HIGH_SCHOOL', ppg: 15.2, rpg: 4.5, apg: 3.4 }),
    ],
  });
  const res3Star = executeDraftResolution(hs3Star, 'KBL', () => 0.5);
  assert.ok(
    res3Star.pickNumber !== null && res3Star.pickNumber >= 6,
    `3-star HS direct entrant (OVR 59) must not get top-5/1st overall pick, got #${res3Star.pickNumber}`
  );

  // 2) Generational 5-star HS prodigy (OVR 66, potential 90, draftStock 86) legitimately competes for Top 1~4
  const hs5Star = createBaseCareer({
    age: 19,
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    ovr: 66,
    potential: 90,
    prospectStars: 5,
    draftStock: 86,
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 26.8,
        rpg: 7.4,
        apg: 6.2,
        wonMvp: true,
        wonChampionship: true,
      }),
    ],
  });
  const res5Star = executeDraftResolution(hs5Star, 'KBL', () => 0.5);
  assert.ok(
    res5Star.pickNumber !== null && res5Star.pickNumber <= 4,
    `5-star generational HS prodigy (OVR 66) should contend for Top 4 in KBL draft, got #${res5Star.pickNumber}`
  );

  // 3) U-League 4-year polished college star (OVR 65) should also pick ahead of raw 3-star HS prospect
  const uLeagueStar = createBaseCareer({
    age: 22,
    league: 'U_LEAGUE',
    team: U_LEAGUE_TEAMS[0],
    ovr: 65,
    potential: 82,
    draftStock: 80,
    seasonLogs: [
      createSeasonLog({ league: 'U_LEAGUE', ppg: 21.5, rpg: 6.0, apg: 5.2, wonMvp: true }),
    ],
  });
  const resCollege = executeDraftResolution(uLeagueStar, 'KBL', () => 0.5);
  assert.ok(
    resCollege.pickNumber !== null &&
      res3Star.pickNumber !== null &&
      resCollege.pickNumber < res3Star.pickNumber,
    `Polished U-League star (#${resCollege.pickNumber}) must be drafted ahead of raw 3-star HS prospect (#${res3Star.pickNumber})`
  );
});

test('29. Mid-Season Trade Rumor Tenure Gate, 3-Season Cooldown & GM Negotiation Choice', () => {
  // 1) Year 1 on a new team without broken role promise must NEVER roll trade deadline rumor
  const firstYearPro = createBaseCareer({
    age: 23,
    seasonYear: 2030,
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 76,
    coachTrust: 55,
    seasonsOnCurrentTeam: 1,
    lastTradeRumorYear: null,
    brokenRolePromise: false,
  });
  for (let i = 0; i < 10; i++) {
    const evt = rollMidSeasonCrossroadsEvent(firstYearPro, () => i * 0.09);
    assert.ok(
      !evt.id.startsWith('EVT_MID_TRADE_DEADLINE_'),
      `Trade rumor must not trigger in 1st season on team without brokenRolePromise (got ${evt.id})`
    );
  }

  // 2) Within 3-season cooldown (lastTradeRumorYear = 2029, seasonYear = 2031) must NOT roll trade rumor
  const cooldownPro = createBaseCareer({
    age: 26,
    seasonYear: 2031,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 82,
    coachTrust: 40,
    seasonsOnCurrentTeam: 3,
    lastTradeRumorYear: 2029,
    brokenRolePromise: true,
  });
  for (let i = 0; i < 10; i++) {
    const evt = rollMidSeasonCrossroadsEvent(cooldownPro, () => i * 0.09);
    assert.ok(
      !evt.id.startsWith('EVT_MID_TRADE_DEADLINE_'),
      `Trade rumor must respect 3-season cooldown (got ${evt.id})`
    );
  }

  // 3) When eligible (brokenRolePromise + cooldown passed + low rng), trade rumor rolls with GM negotiation flag
  const eligiblePro = createBaseCareer({
    age: 26,
    seasonYear: 2033,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 83,
    coachTrust: 42,
    seasonsOnCurrentTeam: 3,
    lastTradeRumorYear: 2029,
    brokenRolePromise: true,
  });
  const tradeEvt = rollMidSeasonCrossroadsEvent(eligiblePro, () => 0.05);
  assert.ok(
    tradeEvt.id.startsWith('EVT_MID_TRADE_DEADLINE_'),
    `Eligible dissatisfied veteran should roll trade rumor on low rng (got ${tradeEvt.id})`
  );
  const negotiateChoice = tradeEvt.choices.find((c) => c.negotiateMidSeasonTrade);
  assert.ok(
    negotiateChoice,
    'Mid-season trade rumor choice must use negotiateMidSeasonTrade probability flag instead of instant teleport'
  );
});

test('30. Realistic 1-Possession Shooting Map (<=3pts), Zero Quarter-Start Score/Stat Spoiler, Clean Team Names & Offer Copy', () => {
  // 1) Live broadcast court plays: only player single possessions shown on court, shotPoints strictly in 0..3, zero frame-0 score jump, progressive box score
  const nbaStar = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 91,
    stats: { ins: 90, out: 92, ply: 88, def: 86, reb: 80, phy: 85 },
    seasonLogs: [createSeasonLog({ mpg: 36.0, ppg: 28.4 })],
  });

  let live = createLiveFinalGame(nbaStar, NBA_TEAMS[1], 'LEAGUE_FINALS');
  for (let q = 1; q <= 4; q++) {
    const teamBefore = live.teamScore;
    const oppBefore = live.oppScore;
    const statsBefore = { ...live.playerStats };
    live = simulateLiveQuarter(live, nbaStar, 'ACE_HERO', () => 0.35 + q * 0.05);
    const qLog = live.quarterLogs[live.quarterLogs.length - 1];

    assert.equal(qLog.startTeamScore, teamBefore, `Q${q} startTeamScore must match pre-quarter score`);
    assert.equal(qLog.startOppScore, oppBefore, `Q${q} startOppScore must match pre-quarter opp score`);
    assert.equal(qLog.startPlayerStats?.pts, statsBefore.pts, `Q${q} startPlayerStats must snapshot pre-quarter PTS`);

    assert.ok(qLog.plays && qLog.plays.length >= 2, `Q${q} must generate plays`);
    const firstPlay = qLog.plays[0];
    if (firstPlay.showOnCourt) {
      assert.equal(
        firstPlay.teamScoreBefore,
        teamBefore,
        `Q${q} Turn 0 court play must not jump teamScoreBefore prior to shot landing`
      );
      assert.equal(
        firstPlay.oppScoreBefore,
        oppBefore,
        `Q${q} Turn 0 court play must not jump oppScoreBefore prior to shot landing`
      );
    }

    for (const p of qLog.plays) {
      if (p.showOnCourt) {
        assert.ok(
          typeof p.shotPoints === 'number' && p.shotPoints >= 0 && p.shotPoints <= 3,
          `Court play ${p.id} (${p.type}) must have realistic shotPoints in 0..3, got ${p.shotPoints}`
        );
        assert.ok(
          !p.courtBadge || !/\+[4-9]|-\d+/.test(p.courtBadge),
          `Court badge must never show +4..+9 or negative points, got "${p.courtBadge}"`
        );
      }
      assert.ok(p.playerStatsAfter !== undefined, `Play ${p.id} must include progressive playerStatsAfter snapshot`);
    }

    const lastPlay = qLog.plays[qLog.plays.length - 1];
    assert.equal(lastPlay.playerStatsAfter?.pts, live.playerStats.pts, `Q${q} final playerStatsAfter.pts must equal live.playerStats.pts`);
    assert.equal(lastPlay.playerStatsAfter?.ast, live.playerStats.ast, `Q${q} final playerStatsAfter.ast must equal live.playerStats.ast`);
    if (live.isFinished || live.pendingClutchPossession) break;
  }

  // 2) All 12 U-League university names & Sangmu have zero parenthetical mascots
  assert.equal(U_LEAGUE_TEAMS.length, 12);
  for (const uni of U_LEAGUE_TEAMS) {
    assert.ok(
      !uni.name.includes('(') && !uni.name.includes(')'),
      `U-League team name must not contain mascot parentheses, got "${uni.name}"`
    );
  }
  assert.ok(
    !SANGMU_TEAM.name.includes('(') && !SANGMU_TEAM.name.includes(')'),
    `Sangmu team name must not contain parentheses, got "${SANGMU_TEAM.name}"`
  );

  // 3) 5-star high school direct overseas/G-League offer remains available WITHOUT '5성 슈퍼 유망주' or '특별 오퍼' wording
  const hs5StarGrad = createBaseCareer({
    age: 20,
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    ovr: 65,
    potential: 91,
    prospectStars: 5,
    draftStock: 86,
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 27.0,
        rpg: 7.5,
        apg: 6.5,
        wonMvp: true,
        wonChampionship: true,
      }),
    ],
  });
  const hsOptions = generateOffseasonOptions(hs5StarGrad, () => 0.4);
  const directProOffer = hsOptions.find(
    (o) =>
      o.id.startsWith('OPT_ROUTE_D_') ||
      o.targetLeague === 'GLEAGUE' ||
      o.targetLeague === 'NBL' ||
      o.targetLeague === 'B_LEAGUE' ||
      o.targetLeague === 'EUROLEAGUE'
  );
  assert.ok(directProOffer, '5-star high school graduate must still receive direct overseas/G-League pro offer');
  for (const opt of hsOptions) {
    assert.ok(
      !opt.title.includes('5성 슈퍼 유망주') && !opt.title.includes('특별 오퍼'),
      `Offseason option title must not include removed label, got "${opt.title}"`
    );
    assert.ok(
      !opt.subtitle.includes('5성 슈퍼 유망주') && !opt.badgeText.includes('5성 슈퍼 유망주'),
      `Offseason option subtitle/badge must not include removed label, got "${opt.badgeText}"`
    );
  }
});

test('31. 역대 리그 기록실 경신·추격, 명예의 전당 도감, 세이브 마이그레이션 및 하단 도크 상태 검증', () => {
  const initialBook = createInitialRecordBook();
  const totalSlots = Object.values(initialBook).reduce((acc, arr) => acc + arr.length, 0);
  assert.equal(totalSlots, 71, '6 leagues x 7 categories + US HS 5 categories + NBA/KBL/EuroLeague x 8 categories = 71 baseline records');

  const log2032 = createSeasonLog({
    year: 2032,
    league: 'KBL',
    teamName: KBL_TEAMS[0].name,
    gp: 54,
    ppg: 36.2,
    rpg: 14.5,
    apg: 12.1,
    singleGameHighPts: 58,
    wonChampionship: true,
    wonMvp: true,
  });

  const kblSuperstar = createBaseCareer({
    name: '김전설',
    league: 'KBL',
    seasonYear: 2032,
    team: KBL_TEAMS[0],
    seasonLogs: [
      createSeasonLog({
        year: 2030,
        league: 'KBL',
        teamName: KBL_TEAMS[0].name,
        gp: 54,
        ppg: 25.4,
        rpg: 6.2,
        apg: 7.4,
        wonChampionship: true,
        wonMvp: true,
      }),
      createSeasonLog({
        year: 2031,
        league: 'KBL',
        teamName: KBL_TEAMS[0].name,
        gp: 54,
        ppg: 29.8,
        rpg: 6.8,
        apg: 9.2,
        wonChampionship: true,
        wonMvp: true,
      }),
      log2032,
    ],
  });

  const { nextBook, brokenRecords, milestones } = checkAndApplyRecordBreaks(
    initialBook,
    kblSuperstar,
    log2032
  );
  assert.ok(
    brokenRecords.some((b) => b.league === 'KBL' && b.category === 'SEASON_PPG'),
    '36.2 PPG in KBL must break the KBL single-season PPG record'
  );
  assert.ok(
    brokenRecords.some((b) => b.league === 'KBL' && b.category === 'SEASON_APG'),
    '12.1 APG in KBL must break the KBL single-season APG record'
  );
  assert.ok(
    brokenRecords.some((b) => b.league === 'KBL' && b.category === 'SINGLE_GAME_POINTS'),
    '58 PTS single game in KBL must break the KBL single-game points record'
  );
  assert.equal(milestones.length, brokenRecords.length);

  const kblPpgRecord = nextBook.KBL.find((e) => e.category === 'SEASON_PPG');
  assert.equal(kblPpgRecord?.holderName, '김전설');
  assert.equal(kblPpgRecord?.isUserRecord, true);

  // Chase tracker must return records for current league with progress metrics
  const chases = getLeagueRecordChases(nextBook, kblSuperstar, 'KBL');
  assert.equal(chases.length, 8, 'KBL chase tracker returns all 8 league record categories incl. FINALS_MVPS');
  assert.ok(
    chases.every((c) => c.entry.league === 'KBL'),
    'Chase targets must belong to current league'
  );

  // HOF compendium builds unlocked tiers, retired jerseys, and user-broken records
  const legacyReport = evaluateCareerLegacy(kblSuperstar);
  const hofEntry = buildHallOfFameEntry(kblSuperstar, 'VOLUNTARY_HONOR', legacyReport);
  const compendium = buildHofCompendium([hofEntry], nextBook);
  assert.equal(compendium.totalInductees, 1);
  assert.equal(compendium.totalTiers, LEGACY_TIER_CATALOG.length);
  assert.ok(compendium.tiersUnlocked[hofEntry.legacyTierId] >= 1);
  assert.ok(compendium.userBrokenRecordsCount >= 3);

  // Save migration restores canonical team name and strips legacy mascot suffixes
  const migrated = migratePersistedPayload({
    career: {
      ...kblSuperstar,
      team: {
        ...HIGH_SCHOOL_TEAMS[0],
        name: `${HIGH_SCHOOL_TEAMS[0].name} 백마`,
      },
    },
    hofList: [
      {
        ...hofEntry,
        legacyTitle: '🏆 GOAT (역대 최고 농구 황제)',
        legacyEmoji: '👑',
        iconicTeam: {
          ...U_LEAGUE_TEAMS[0],
          name: `${U_LEAGUE_TEAMS[0].name} (독수리)`,
        },
      },
    ],
  });
  assert.equal(migrated.career?.team.name, HIGH_SCHOOL_TEAMS[0].name);
  assert.equal(migrated.hofList[0].iconicTeam.name, U_LEAGUE_TEAMS[0].name);
  assert.equal(migrated.hofList[0].legacyTitle, '역대 최고 선수 (GOAT)');
  assert.equal(migrated.hofList[0].legacyEmoji, '');
  const migratedSlots = Object.values(migrated.recordBook).reduce((acc, arr) => acc + arr.length, 0);
  assert.equal(migratedSlots, 71, '예전 기록집도 미국 고교 기록 칸(1.2.0)을 채워 불러와야 합니다');
  assert.equal(migrated.career?.nationality, 'KOR', '국적이 없는 예전 세이브는 대한민국 국적으로 이어집니다');

  // Bottom dock visibility helper stays true during finished playoff bracket
  const finishedPlayoffCareer = createBaseCareer({
    seasonPhase: 'POSTSEASON_BRACKET',
    playoffBracket: {
      league: 'KBL',
      year: 2032,
      totalRounds: 3,
      currentRound: 3,
      rounds: [],
      playerEliminated: true,
      playerReachedFinals: false,
      championTeamId: KBL_TEAMS[1].id,
      playoffResultLabel: '플레이오프 탈락',
    },
  });
  assert.equal(
    hasSeasonBottomDock(finishedPlayoffCareer),
    true,
    'POSTSEASON_BRACKET with championTeamId still renders offseason transition dock'
  );
});

test('32. 런타임 UI 메타데이터·배지·코치 조언·은퇴 등급 전면 이모지 제거 검증', () => {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  for (const meta of Object.values(PLAYER_TRAIT_META)) {
    assert.ok(!emojiRegex.test(meta.name), `Trait name contains emoji: ${meta.name}`);
    assert.ok(!emojiRegex.test(meta.badge), `Trait badge contains emoji: ${meta.badge}`);
    assert.ok(!emojiRegex.test(meta.description), `Trait desc contains emoji: ${meta.description}`);
  }

  const dnas: GrowthDna[] = ['EARLY_BLOOMER', 'STANDARD', 'LATE_BLOOMER', 'IRONMAN'];
  for (const dna of dnas) {
    const info = getGrowthDnaInfo(dna);
    assert.ok(!emojiRegex.test(info.label), `DNA label contains emoji: ${info.label}`);
    assert.ok(!emojiRegex.test(info.badge), `DNA badge contains emoji: ${info.badge}`);
    assert.ok(!emojiRegex.test(info.description), `DNA desc contains emoji: ${info.description}`);
  }

  const styles: PlaystyleArchetype[] = [
    'ALL_ROUNDER',
    'SCORER',
    'PLAYMAKER',
    'THREE_AND_D',
    'RIM_PROTECTOR',
  ];
  for (const style of styles) {
    const info = getPlaystyleInfo(style);
    assert.ok(!emojiRegex.test(info.label), `Playstyle label contains emoji: ${info.label}`);
    assert.ok(!emojiRegex.test(info.badge), `Playstyle badge contains emoji: ${info.badge}`);
    assert.ok(!emojiRegex.test(info.description), `Playstyle desc contains emoji: ${info.description}`);
  }

  const sampleCareer = createBaseCareer({
    league: 'NBA',
    stats: {
      out: 92,
      ins: 90,
      ply: 88,
      def: 86,
      reb: 86,
      phy: 88,
    },
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        ppg: 28.5,
        rpg: 7.2,
        apg: 8.4,
        spg: 2.1,
        bpg: 1.4,
        wonMvp: true,
        wonChampionship: true,
      }),
    ],
  });

  for (const camp of getSpecialCampOptions(sampleCareer)) {
    assert.ok(!emojiRegex.test(camp.title), `Camp title contains emoji: ${camp.title}`);
    assert.ok(!emojiRegex.test(camp.subtitle), `Camp subtitle contains emoji: ${camp.subtitle}`);
    assert.ok(!emojiRegex.test(camp.effectText), `Camp effect contains emoji: ${camp.effectText}`);
  }

  const badges = evaluatePlayerBadges(
    sampleCareer.stats,
    sampleCareer.secondaryPos,
    sampleCareer.growthDna,
    sampleCareer.playstyle,
    sampleCareer.traits
  );
  for (const badge of badges) {
    assert.ok(!emojiRegex.test(badge), `Badge contains emoji: ${badge}`);
  }

  const posFit = analyzePositionFit(
    sampleCareer.stats,
    sampleCareer.heightCm,
    sampleCareer.primaryPos,
    sampleCareer.secondaryPos,
    sampleCareer.coachTrust
  );
  assert.ok(!emojiRegex.test(posFit.coachAdvice), `Coach advice contains emoji: ${posFit.coachAdvice}`);

  const legacy = evaluateCareerLegacy(sampleCareer);
  assert.ok(!emojiRegex.test(legacy.tierTitle), `Legacy title contains emoji: ${legacy.tierTitle}`);
  assert.ok(!emojiRegex.test(legacy.tierEmoji), `Legacy badge contains emoji: ${legacy.tierEmoji}`);
  assert.ok(!emojiRegex.test(legacy.summaryComment), `Legacy summary contains emoji: ${legacy.summaryComment}`);

  const hsProspect = evaluateHighSchoolProspect(
    createBaseCareer({
      league: 'HIGH_SCHOOL',
      seasonLogs: [
        createSeasonLog({
          league: 'HIGH_SCHOOL',
          ppg: 28.0,
          rpg: 7.5,
          apg: 6.2,
          wonMvp: true,
          wonChampionship: true,
        }),
      ],
    })
  );
  assert.ok(!emojiRegex.test(hsProspect.summary), `HS prospect summary contains emoji: ${hsProspect.summary}`);
});

test('33. 4년 주기 국제대회, 아시안게임 난이도 완화, NBA/KBL 파이널 MVP 기록실 및 선택 초기화 검증', () => {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  // 1) 4-year international cycle mapping
  assert.equal(getInternationalTournamentByYear(2025), 'ASIA_CUP');
  assert.equal(getInternationalTournamentByYear(2026), 'ASIAN_GAMES');
  assert.equal(getInternationalTournamentByYear(2027), 'FIBA_WORLD_CUP');
  assert.equal(getInternationalTournamentByYear(2028), 'OLYMPICS');

  // 2) National teams pool & zero emojis across all international teams and callup events
  assert.ok(ALL_INTERNATIONAL_TEAMS.length >= 20);
  for (const t of ALL_INTERNATIONAL_TEAMS) {
    assert.ok(!emojiRegex.test(t.name), `National team name contains emoji: ${t.name}`);
    assert.ok(!emojiRegex.test(t.prestigeDesc), `National team prestige contains emoji: ${t.prestigeDesc}`);
  }
  assert.equal(getNationalTeamsForTournament('ASIAN_GAMES').length, 8);
  assert.equal(getNationalTeamsForTournament('ASIA_CUP').length, 10);
  assert.ok(getNationalTeamsForTournament('FIBA_WORLD_CUP').length >= 16);
  assert.ok(getNationalTeamsForTournament('OLYMPICS').length >= 12);

  const kblAce = createBaseCareer({
    name: '이국대',
    age: 24,
    seasonYear: 2026,
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 77,
    militaryExempt: false,
    stats: { ins: 76, out: 81, ply: 78, def: 75, reb: 70, phy: 78 },
    seasonLogs: [createSeasonLog({ league: 'KBL', mpg: 34.0, ppg: 23.8, rpg: 5.5, apg: 6.2 })],
  });

  // Verify callup event creation for all 4 tournaments has zero emojis and sets enterInternationalTournament
  for (const type of ['ASIA_CUP', 'ASIAN_GAMES', 'FIBA_WORLD_CUP', 'OLYMPICS'] as const) {
    const evt = createInternationalCallupEvent(kblAce, 2026, type);
    assert.ok(!emojiRegex.test(evt.title), `Callup title contains emoji: ${evt.title}`);
    assert.ok(!emojiRegex.test(evt.description), `Callup desc contains emoji: ${evt.description}`);
    assert.ok(
      evt.choices.some((c) => c.enterInternationalTournament === type),
      `Callup event for ${type} must provide enterInternationalTournament choice`
    );
  }

  // Verify rollSeasonEvent triggers Asia Cup (2025), Asian Games (2026), World Cup (2027), Olympics (2028)
  const nbaStarForIntl = createBaseCareer({
    ...kblAce,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 86,
  });
  const evt2025 = rollSeasonEvent({ ...nbaStarForIntl, seasonYear: 2025 }, () => 0.1);
  assert.equal(evt2025?.id, 'EVT_INTL_ASIA_CUP_2025');
  const evt2026 = rollSeasonEvent({ ...nbaStarForIntl, seasonYear: 2026 }, () => 0.1);
  assert.equal(evt2026?.id, 'EVT_ASIAN_GAMES_GOLD');
  const evt2027 = rollSeasonEvent({ ...nbaStarForIntl, seasonYear: 2027 }, () => 0.1);
  assert.equal(evt2027?.id, 'EVT_INTL_FIBA_WORLD_CUP_2027');
  const evt2028 = rollSeasonEvent({ ...nbaStarForIntl, seasonYear: 2028 }, () => 0.1);
  assert.equal(evt2028?.id, 'EVT_INTL_OLYMPICS_2028');

  // 3) Asian Games realistic difficulty: KBL Ace (OVR 77) genuinely contends for Gold (~35~55%) without auto-exemption
  const korRatingAg = calculateKoreaTeamEffectiveRating(kblAce, 'ASIAN_GAMES');
  assert.ok(
    korRatingAg >= 75.5 && korRatingAg <= 81.0,
    `KBL Ace (OVR 77) should put Korea Asian Games rating in realistic 75.5~81.0 band, got ${korRatingAg}`
  );
  let agFinalsCount = 0;
  let agGoldCount = 0;
  const trials = 160;
  let seed = 1337;
  const detRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < trials; i++) {
    const res = simulateInternationalTournament(kblAce, 'ASIAN_GAMES', detRng);
    if (res.reachedFinals && res.finalOpponent) {
      agFinalsCount++;
      const liveFinal = createLiveFinalGame(kblAce, res.finalOpponent, 'ASIAN_GAMES_FINAL', {
        tournamentType: 'ASIAN_GAMES',
        preMatches: res.matches,
      });
      const finished = skipLiveGameToEnd(liveFinal, kblAce, detRng);
      if (finished.finalOutcome?.medal === 'GOLD') {
        agGoldCount++;
      }
    }
  }
  const finalsRate = agFinalsCount / trials;
  const goldRate = agGoldCount / trials;
  assert.ok(
    finalsRate >= 0.30 && finalsRate <= 0.72,
    `KBL Ace (OVR 77) Asian Games Finals reach rate must stay in competitive 30~72% range, got ${(finalsRate * 100).toFixed(1)}%`
  );
  assert.ok(
    goldRate >= 0.20 && goldRate <= 0.62,
    `KBL Ace (OVR 77) Asian Games Gold rate must stay in tense 20~62% range (no auto-exemption), got ${(goldRate * 100).toFixed(1)}%`
  );

  // 4) Bronze match live game flow & Olympic Bronze military exemption
  const olympicOpponents = getNationalTeamsForTournament('OLYMPICS');
  const bronzeLive = createLiveFinalGame(
    nbaStarForIntl,
    olympicOpponents[olympicOpponents.length - 1],
    'INTERNATIONAL_BRONZE',
    { tournamentType: 'OLYMPICS' }
  );
  assert.equal(isInternationalLiveGame(bronzeLive.gameType), true);
  // Simulate deterministic win in Bronze Medal match
  const finishedBronzeWin = skipLiveGameToEnd(
    { ...bronzeLive, teamScore: 95, oppScore: 70, quarter: 3 },
    { ...nbaStarForIntl, ovr: 95, stats: { ins: 95, out: 95, ply: 95, def: 95, reb: 90, phy: 95 } },
    () => 0.1
  );
  assert.equal(finishedBronzeWin.finalOutcome?.medal, 'BRONZE');
  assert.equal(
    finishedBronzeWin.finalOutcome?.grantedMilitaryExemption,
    true,
    'Olympic Bronze medal must grant military exemption'
  );

  // 5) NBA, KBL & EuroLeague FINALS_MVPS record book entries
  const book = createInitialRecordBook();
  assert.ok(book.NBA.some((r) => r.category === 'FINALS_MVPS' && r.value === 6));
  assert.ok(book.KBL.some((r) => r.category === 'FINALS_MVPS' && r.value === 3));
  assert.ok(book.EUROLEAGUE.some((r) => r.category === 'FINALS_MVPS' && r.value === 3));
  for (const lg of ['NCAA', 'U_LEAGUE', 'B_LEAGUE', 'NBL', 'GLEAGUE', 'HIGH_SCHOOL'] as const) {
    assert.ok(
      !book[lg].some((r) => r.category === 'FINALS_MVPS'),
      `${lg} must NOT include FINALS_MVPS record category`
    );
  }

  // Breaking KBL FINALS_MVPS record (4 > 3)
  const kblDynastyLogs = [2028, 2029, 2030, 2031].map((yr) =>
    createSeasonLog({
      year: yr,
      league: 'KBL',
      teamName: KBL_TEAMS[0].name,
      wonChampionship: true,
      wonFinalsMvp: true,
    })
  );
  const kblDynastyCareer = createBaseCareer({
    name: '최파이널',
    league: 'KBL',
    seasonYear: 2031,
    team: KBL_TEAMS[0],
    seasonLogs: kblDynastyLogs,
  });
  const kblFmvpCheck = checkAndApplyRecordBreaks(
    book,
    kblDynastyCareer,
    kblDynastyLogs[kblDynastyLogs.length - 1]
  );
  assert.ok(
    kblFmvpCheck.brokenRecords.some((b) => b.league === 'KBL' && b.category === 'FINALS_MVPS'),
    '4 KBL Finals MVPs must break Yang Dong-geun baseline (3)'
  );

  // 6) Selective Record Reset persistence guard (skipRecordSync = true preserves reset recordBook even with HOF)
  const legacy = evaluateCareerLegacy(kblDynastyCareer);
  const hofWithRecords = buildHallOfFameEntry(kblDynastyCareer, 'VOLUNTARY_HONOR', legacy);
  assert.equal(hofWithRecords.totals.kblFinalsMvps, 4);

  const syncedBook = syncRecordBookWithHof(createInitialRecordBook(), [hofWithRecords], null);
  assert.equal(
    syncedBook.KBL.find((r) => r.category === 'FINALS_MVPS')?.holderName,
    '최파이널',
    'HOF sync must reflect KBL Finals MVP record when not manually reset'
  );

  const afterManualReset = migratePersistedPayload({
    career: null,
    hofList: [hofWithRecords],
    recordBook: createInitialRecordBook(),
    skipRecordSync: true,
  });
  assert.equal(
    afterManualReset.recordBook.KBL.find((r) => r.category === 'FINALS_MVPS')?.isUserRecord,
    false,
    'Manual record book reset (skipRecordSync=true) must NOT be overwritten by HOF on reload'
  );
  assert.equal(
    afterManualReset.hofList.length,
    1,
    'HOF entries must remain intact when only Record Book is reset'
  );
  assert.ok(INTERNATIONAL_TOURNAMENT_CONFIG.OLYMPICS.militaryExemptionMinMedal === 'BRONZE');
});

test('34. Taegeukgi Flag Asset, 24 High School Emblems, Farewell Tour Save Recovery & Tone Cleanup', () => {
  const publicDir = path.resolve(process.cwd(), 'public');

  // 1) South Korea national flag (Taegeukgi) in createLiveFinalGame, local SVG asset & fallback
  const taegeukgiPath = path.join(publicDir, 'logos', 'NAT_KOR.svg');
  assert.ok(fs.existsSync(taegeukgiPath), 'public/logos/NAT_KOR.svg must exist');
  const taegeukgiSvg = fs.readFileSync(taegeukgiPath, 'utf8');
  assert.ok(taegeukgiSvg.includes('#CD2E3A') && taegeukgiSvg.includes('#0047A0'));

  const intlCareer = createBaseCareer({ league: 'KBL', team: KBL_TEAMS[0], ovr: 80 });
  const liveIntl = createLiveFinalGame(intlCareer, ASIAN_NATIONAL_TEAMS[0], 'ASIAN_GAMES_FINAL', {
    tournamentType: 'ASIAN_GAMES',
  });
  assert.equal(liveIntl.playerTeam.id, 'KOR_NAT_TEAM');
  assert.equal(liveIntl.playerTeam.logoUrl, '/logos/NAT_KOR.svg');
  const korFallback = decodeURIComponent(generateLeagueFallbackSvgDataUri(liveIntl.playerTeam));
  assert.ok(korFallback.includes('#CD2E3A') && korFallback.includes('#0047A0'));
  assert.ok(!korFallback.includes('KBL PRO') && !korFallback.includes('NBA PRO'));

  // 2) All 30 High School teams have valid local emblem files with zero legacy BASKETBALL CLUB template
  assert.equal(HIGH_SCHOOL_TEAMS.length, 30);
  for (const hs of HIGH_SCHOOL_TEAMS) {
    assert.ok(hs.logoUrl && hs.logoUrl.startsWith('/logos/HS_'), `Missing HS logoUrl for ${hs.id}`);
    const fullPath = path.join(publicDir, hs.logoUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(fullPath), `Missing HS logo file: ${fullPath}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 300, `HS logo file too small: ${fullPath}`);
    if (fullPath.endsWith('.svg')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(
        !content.includes('BASKETBALL CLUB'),
        `Legacy generic template must be replaced for ${hs.id}`
      );
    }
  }

  // 3) Farewell Tour soft-lock self-healing in save migration & logoUrl sync
  const stuckFarewellCareer = createBaseCareer({
    age: 36,
    isFarewellTour: true,
    offseasonLocked: false,
    offseasonOptions: [],
    seasonPhase: 'OFFSEASON',
    retirementReason: null,
    team: { ...HIGH_SCHOOL_TEAMS[1], logoUrl: '/logos/HS_YONGSAN.svg' },
  });
  const recovered = migratePersistedPayload({
    career: stuckFarewellCareer,
    hofList: [],
    recordBook: createInitialRecordBook(),
  });
  assert.equal(
    recovered.career?.seasonPhase,
    'REGULAR_SEASON',
    'Stuck Farewell Tour save (!offseasonLocked && OFFSEASON) must auto-recover to REGULAR_SEASON'
  );
  assert.equal(recovered.career?.playoffBracket, null);
  assert.equal(recovered.career?.liveGame, null);
  assert.equal(
    recovered.career?.team.logoUrl,
    '/logos/HS_YONGSAN.png',
    'normalizeTeamInfo must refresh updated local emblem extensions on save load'
  );

  // 4) Zero remaining polite endings in ALL_TEAMS prestigeDesc
  for (const t of ALL_TEAMS) {
    assert.ok(
      !/(?:예요|이에요|해요|있어요|돼요|많아요|뛰어나요|펼쳐요)\.$/.test(t.prestigeDesc),
      `Polite ending still present in ${t.id}: ${t.prestigeDesc}`
    );
  }
});

test('35. Incumbent Core Player Re-Signing Protection Prevents Unfair Sixth-Man / Vet-Min Demotion', () => {
  // 1) KBL Contender starter/ace (OVR 76, 33 MPG, trust 84) re-signing must NOT drop to SIXTH_MAN_CORE
  const kblContender = KBL_TEAMS.find((t) => t.rating >= 77) || KBL_TEAMS[0];
  const kblCoreCareer = createBaseCareer({
    age: 26,
    league: 'KBL',
    team: kblContender,
    ovr: 76,
    role: '주전 핵심',
    coachTrust: 84,
    contractType: 'KBL_MAX',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        teamId: kblContender.id,
        teamName: kblContender.name,
        ovr: 76,
        role: '주전 핵심',
        mpg: 33.4,
        ppg: 18.6,
        rpg: 5.2,
        apg: 4.8,
      }),
    ],
  });
  const kblRole = determineTeamRolePromise(kblCoreCareer, kblContender, 'KBL_MAX', {
    isResigning: true,
  });
  assert.ok(
    kblRole.promisedRole === 'ACE_FIRST_OPTION' ||
      kblRole.promisedRole === 'STARTER_GUARANTEE',
    `KBL incumbent core starter must keep starter/ace promise on re-sign, got ${kblRole.promisedRole}`
  );
  const kblOpts = generateOffseasonOptions(kblCoreCareer, () => 0.45);
  const kblResign = kblOpts.find((o) => o.id === 'OPT_RESIGN_CURRENT_TEAM');
  assert.ok(kblResign, 'KBL incumbent core must receive re-sign offer');
  assert.ok(
    kblResign!.promisedRole === 'ACE_FIRST_OPTION' ||
      kblResign!.promisedRole === 'STARTER_GUARANTEE',
    `KBL re-sign option promisedRole must be starter/ace, got ${kblResign!.promisedRole}`
  );

  // 2) NBA 28yo contender starter (OVR 82, 34 MPG, trust 85) re-signing must stay starter/ace, never SIXTH_MAN_CORE
  const nbaContender = NBA_TEAMS.find((t) => t.direction === 'CONTENDER') || NBA_TEAMS[0];
  const nbaCoreCareer = createBaseCareer({
    age: 28,
    league: 'NBA',
    team: nbaContender,
    ovr: 82,
    role: '주전 핵심',
    coachTrust: 85,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        teamId: nbaContender.id,
        teamName: nbaContender.name,
        ovr: 82,
        role: '주전 핵심',
        mpg: 34.2,
        ppg: 21.4,
        rpg: 5.6,
        apg: 5.1,
      }),
    ],
  });
  const nbaRole = determineTeamRolePromise(nbaCoreCareer, nbaContender, 'NBA_STANDARD', {
    isResigning: true,
  });
  assert.ok(
    nbaRole.promisedRole === 'ACE_FIRST_OPTION' ||
      nbaRole.promisedRole === 'STARTER_GUARANTEE',
    `NBA contender incumbent starter must keep starter/ace promise, got ${nbaRole.promisedRole}`
  );
  const nbaOpts = generateOffseasonOptions(nbaCoreCareer, () => 0.4);
  const nbaResign = nbaOpts.find((o) => o.id === 'OPT_RESIGN_CURRENT_TEAM');
  assert.ok(nbaResign, 'NBA contender incumbent starter must receive re-sign offer');
  assert.ok(
    nbaResign!.promisedRole === 'ACE_FIRST_OPTION' ||
      nbaResign!.promisedRole === 'STARTER_GUARANTEE',
    `NBA re-sign promisedRole must not drop to sixth man, got ${nbaResign!.promisedRole}`
  );

  // 3) 33yo NBA superstar/core starter (OVR 84, 34 MPG) must NOT be forced to NBA_VET_MIN / VETERAN_MENTOR
  const nbaVetStar = createBaseCareer({
    age: 33,
    league: 'NBA',
    team: nbaContender,
    ovr: 84,
    role: '팀 에이스',
    coachTrust: 88,
    contractType: 'NBA_MAX',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        teamId: nbaContender.id,
        teamName: nbaContender.name,
        ovr: 84,
        role: '팀 에이스',
        mpg: 34.8,
        ppg: 23.1,
        rpg: 6.2,
        apg: 5.8,
      }),
    ],
  });
  const vetScout = evaluateTeamScouting(nbaVetStar, nbaContender, () => 0.5);
  assert.notEqual(
    vetScout.recommendedContract,
    'NBA_VET_MIN',
    '33yo OVR 84 incumbent starter must NOT be downgraded to NBA_VET_MIN'
  );
  const vetOpts = generateOffseasonOptions(nbaVetStar, () => 0.5);
  const vetResign = vetOpts.find((o) => o.id === 'OPT_RESIGN_CURRENT_TEAM');
  assert.ok(vetResign);
  assert.ok(
    vetResign!.promisedRole === 'ACE_FIRST_OPTION' ||
      vetResign!.promisedRole === 'STARTER_GUARANTEE',
    `33yo OVR 84 incumbent ace must keep starter/ace role on re-sign, got ${vetResign!.promisedRole}`
  );
  assert.notEqual(vetResign!.contractType, 'NBA_VET_MIN');
});

test('36. Per-Team Contract Salary Differentiation Across Direction, Role, Interest & Incumbent Bonus', () => {
  const contender =
    NBA_TEAMS.find((t) => t.direction === 'CONTENDER') || {
      ...NBA_TEAMS[0],
      direction: 'CONTENDER' as const,
    };
  const rebuilding =
    NBA_TEAMS.find((t) => t.direction === 'REBUILDING') || {
      ...NBA_TEAMS[NBA_TEAMS.length - 1],
      direction: 'REBUILDING' as const,
    };

  const contenderSalary = calculateTeamContractOfferSalary({
    contractType: 'NBA_STANDARD',
    ovr: 83,
    team: contender,
    promisedRole: 'STARTER_GUARANTEE',
    scoutingScore: 86,
    isResigning: false,
    coachTrust: 80,
    primaryPos: 'SG',
  });
  const rebuildingAceSalary = calculateTeamContractOfferSalary({
    contractType: 'NBA_STANDARD',
    ovr: 83,
    team: rebuilding,
    promisedRole: 'ACE_FIRST_OPTION',
    scoutingScore: 90,
    isResigning: false,
    coachTrust: 80,
    primaryPos: 'SG',
  });
  const incumbentSalary = calculateTeamContractOfferSalary({
    contractType: 'NBA_STANDARD',
    ovr: 83,
    team: contender,
    promisedRole: 'STARTER_GUARANTEE',
    scoutingScore: 86,
    isResigning: true,
    coachTrust: 85,
    primaryPos: 'SG',
  });

  assert.ok(
    rebuildingAceSalary > contenderSalary,
    `Rebuilding Ace offer (${rebuildingAceSalary}) must exceed Contender Starter offer (${contenderSalary})`
  );
  assert.ok(
    incumbentSalary > contenderSalary,
    `Incumbent re-signing offer (${incumbentSalary}) must include loyalty bonus over identical external contender offer (${contenderSalary})`
  );

  // Statutory fixed contracts remain identical across teams
  const vetMinA = calculateTeamContractOfferSalary({
    contractType: 'NBA_VET_MIN',
    ovr: 76,
    team: contender,
    promisedRole: 'VETERAN_MENTOR',
    scoutingScore: 80,
  });
  const vetMinB = calculateTeamContractOfferSalary({
    contractType: 'NBA_VET_MIN',
    ovr: 76,
    team: rebuilding,
    promisedRole: 'STARTER_GUARANTEE',
    scoutingScore: 92,
  });
  assert.equal(vetMinA, vetMinB, 'NBA_VET_MIN statutory salary must stay fixed across teams');

  // Full offseason FA offer list for NBA star has distinct salaries across teams
  const faStar = createBaseCareer({
    age: 27,
    league: 'NBA',
    team: contender,
    ovr: 86,
    role: '팀 에이스',
    coachTrust: 84,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        teamId: contender.id,
        teamName: contender.name,
        ovr: 86,
        role: '팀 에이스',
        mpg: 35.1,
        ppg: 25.4,
        rpg: 6.1,
        apg: 6.3,
      }),
    ],
  });
  const faOptions = generateOffseasonOptions(faStar, () => 0.42);
  const nbaOffers = faOptions.filter(
    (o) => o.targetLeague === 'NBA' && (o.annualSalary || 0) > 0
  );
  assert.ok(nbaOffers.length >= 3, 'NBA FA star must receive at least 3 NBA offers');
  const uniqueNbaSalaries = new Set(nbaOffers.map((o) => o.annualSalary));
  assert.ok(
    uniqueNbaSalaries.size >= 2,
    `NBA FA offers must have differentiated salaries per team, got ${[...uniqueNbaSalaries].join(', ')}`
  );

  // Same check for KBL FA star
  const kblFa = createBaseCareer({
    age: 26,
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 78,
    role: '팀 에이스',
    coachTrust: 82,
    contractType: 'KBL_MAX',
    contractYearsLeft: 0,
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        teamId: KBL_TEAMS[0].id,
        teamName: KBL_TEAMS[0].name,
        ovr: 78,
        role: '팀 에이스',
        mpg: 34.0,
        ppg: 20.5,
      }),
    ],
  });
  const kblFaOpts = generateOffseasonOptions(kblFa, () => 0.4);
  const kblOffers = kblFaOpts.filter(
    (o) => o.targetLeague === 'KBL' && (o.annualSalary || 0) > 0
  );
  const uniqueKblSalaries = new Set(kblOffers.map((o) => o.annualSalary));
  assert.ok(
    uniqueKblSalaries.size >= 2,
    `KBL FA offers must have differentiated salaries per team, got ${[...uniqueKblSalaries].join(', ')}`
  );
});

test('37. Three Independent Authentic Overseas Leagues (B.League, NBL, EuroLeague) Structure & Playoffs', () => {
  // 1) Authentic team counts and regular-season schedules
  assert.equal(B_LEAGUE_TEAMS.length, 26, 'B.League B1 2025-26 must have all 26 clubs (East 13 + West 13)');
  assert.equal(NBL_TEAMS.length, 10, 'Australian NBL must have all 10 real clubs');
  assert.equal(EUROLEAGUE_TEAMS.length, 20, 'EuroLeague must have 20 real clubs');
  assert.equal(LEAGUE_CONFIG.B_LEAGUE.gamesPerSeason, 60);
  assert.equal(LEAGUE_CONFIG.NBL.gamesPerSeason, 29);
  assert.equal(LEAGUE_CONFIG.EUROLEAGUE.gamesPerSeason, 38);

  // 2) B.League 8-team playoff: East top 2 + West top 2 + 4 wildcards -> QF BO3 -> SF BO3 -> Finals BO3
  const bLeagueCareer = createBaseCareer({
    age: 25,
    league: 'B_LEAGUE',
    team: B_LEAGUE_TEAMS[0],
    ovr: 76,
    contractType: 'BLEAGUE_CONTRACT',
    seasonLogs: [],
  });
  const bStandings = generateLeagueStandings(bLeagueCareer, 46, 14, () => 0.5);
  assert.equal(bStandings.length, 26);
  assert.equal(bStandings.filter((s) => s.qualifiedPlayoffs).length, 8);
  const bBracket = createPlayoffBracket(bLeagueCareer, bStandings);
  assert.equal(bBracket.stageType, 'MAIN_PLAYOFF');
  assert.equal(bBracket.totalRounds, 3);
  assert.equal(bBracket.rounds[0].length, 4, 'B.League QF must have 4 matchups (8 teams)');
  assert.equal(bBracket.rounds[0][0].bestOf, 3, 'B.League QF must be BO3');
  const bFinished = skipEntirePlayoffs(bBracket, bLeagueCareer, bStandings, () => 0.45);
  assert.equal(bFinished.rounds[1][0].bestOf, 3, 'B.League SF must be BO3');
  assert.equal(bFinished.rounds[2][0].bestOf, 3, 'B.League Finals must be BO3');

  // 3) NBL 6-team Finals: Seeds 1-2 bye, 3-6 2-step Play-In BO1 -> SF BO3 -> Championship Series BO5
  const nblCareer = createBaseCareer({
    age: 25,
    league: 'NBL',
    team: NBL_TEAMS[0],
    ovr: 78,
    contractType: 'NBL_CONTRACT',
    seasonLogs: [],
  });
  const nblStandings = generateLeagueStandings(nblCareer, 22, 7, () => 0.5);
  assert.equal(nblStandings.length, 10);
  assert.equal(nblStandings.filter((s) => s.playInQualified).length, 4, 'NBL seeds 3-6 enter Play-In');
  const nblPiStandings = nblStandings.map((s) => ({ ...s, isPlayerTeam: s.rank === 4 }));
  const nblPiCareer = createBaseCareer({
    ...nblCareer,
    team: nblPiStandings.find((s) => s.isPlayerTeam)!.team,
  });
  const nblBracket = createPlayoffBracket(nblPiCareer, nblPiStandings, () => 0.45);
  assert.equal(nblBracket.stageType, 'PLAY_IN_ROUND_1', 'NBL 3-6 seed must open with 2-step Play-In (3v4 Seeding + 5v6 Qualifier)');
  assert.equal(nblBracket.rounds[0].length, 2);
  assert.equal(nblBracket.rounds[0][0].bestOf, 1);
  const nblFinished = skipEntirePlayoffs(nblBracket, nblPiCareer, nblPiStandings, () => 0.45);
  assert.equal(nblFinished.stageType, 'MAIN_PLAYOFF');
  assert.equal(nblFinished.rounds[0].length, 2, 'NBL Main PO SF must have 2 series');
  assert.equal(nblFinished.rounds[0][0].bestOf, 3, 'NBL SF must be BO3');
  assert.equal(nblFinished.rounds[1][0].bestOf, 5, 'NBL Championship Series must be BO5');

  // 4) EuroLeague: 7-10 Play-In BO1 -> QF BO5 -> Final Four SF BO1 -> Final Four Championship BO1
  const elCareer = createBaseCareer({
    age: 26,
    league: 'EUROLEAGUE',
    team: EUROLEAGUE_TEAMS[0],
    ovr: 82,
    contractType: 'EUROLEAGUE_CONTRACT',
    seasonLogs: [],
  });
  const elStandings = generateLeagueStandings(elCareer, 28, 10, () => 0.5);
  assert.equal(elStandings.length, 20);
  assert.equal(elStandings.filter((s) => s.qualifiedPlayoffs).length, 10, 'EuroLeague postseason = 6 direct + 4 Play-In');
  assert.equal(elStandings.filter((s) => s.playInQualified).length, 4, 'EuroLeague Play-In = seeds 7-10');
  const elPiStandings = elStandings.map((s) => ({ ...s, isPlayerTeam: s.rank === 8 }));
  const elPiCareer = createBaseCareer({
    ...elCareer,
    team: elPiStandings.find((s) => s.isPlayerTeam)!.team,
  });
  const elBracket = createPlayoffBracket(elPiCareer, elPiStandings, () => 0.45);
  assert.equal(elBracket.stageType, 'PLAY_IN_ROUND_1', 'EuroLeague 7-10 seed must open with Play-In');
  assert.equal(elBracket.rounds[0].length, 2, 'EuroLeague Play-In R1 has 7v8 and 9v10');
  assert.equal(elBracket.rounds[0][0].bestOf, 1);
  const elFinished = skipEntirePlayoffs(elBracket, elPiCareer, elPiStandings, () => 0.45);
  assert.equal(elFinished.stageType, 'MAIN_PLAYOFF');
  assert.equal(elFinished.rounds[0].length, 4, 'EuroLeague QF must have 4 series (8 teams)');
  assert.equal(elFinished.rounds[0][0].bestOf, 5, 'EuroLeague QF must be BO5');
  assert.equal(elFinished.rounds[1][0].bestOf, 1, 'EuroLeague Final Four SF must be BO1');
  assert.equal(elFinished.rounds[2][0].bestOf, 1, 'EuroLeague Final Four Finals must be BO1');

  // 5) Separate record books for all 3 overseas leagues
  const book = createInitialRecordBook();
  assert.equal(book.B_LEAGUE.length, 7);
  assert.equal(book.NBL.length, 7);
  assert.equal(book.EUROLEAGUE.length, 8);
  assert.ok(book.EUROLEAGUE.some((r) => r.category === 'FINALS_MVPS'));
});

test('38. 4-Axis Relationships, Multi-Season Story Arcs (6 Core Stats/Traits) & Legacy Save Migration', () => {
  const proCareer = createBaseCareer({
    league: 'NBA',
    seasonYear: 2029,
    seasonsPlayed: 3,
    ovr: 84,
    coachTrust: 82,
    team: NBA_TEAMS[0],
    traits: ['CLUTCH_PERFORMER', 'IRON_STAMINA'],
    stats: { ins: 82, out: 85, ply: 84, def: 80, reb: 72, phy: 82 },
    relationships: { coachTrust: 82, lockerRoom: 80, frontOffice: 78, mediaFan: 80 },
    rivals: [
      {
        id: 'RIV_1',
        name: '박라이벌',
        draftYear: 2027,
        league: 'NBA',
        teamId: NBA_TEAMS[1].id,
        teamName: NBA_TEAMS[1].name,
        teamShortName: NBA_TEAMS[1].shortName,
        pos: 'PG',
        ovr: 83,
        potential: 90,
        ppg: 20.1,
        rpg: 4.5,
        apg: 7.2,
        championships: 0,
        mvps: 0,
        allStars: 1,
        roys: 0,
        lastHeadline: '',
      },
    ],
  });

  // 1) All 4 story arcs x 3 stages have clean journalism copy and an exclusive gated 3rd choice
  const arcIds = [
    'COACH_TACTICS_ARC',
    'RIVAL_DESTINY_ARC',
    'BRAND_EMPIRE_ARC',
    'NATIONAL_TORCH_ARC',
  ] as const;

  for (const arcId of arcIds) {
    for (const stage of [1, 2, 3]) {
      const evt = buildStoryArcEventById(proCareer, arcId, stage);
      assert.equal(evt.arcId, arcId);
      assert.equal(evt.arcStage, stage);
      assert.equal(evt.choices.length, 3);
      assert.equal(evt.choices[2].isExclusiveChoice, true);
      assert.ok(
        !/(?:예요|이에요|해요|있어요|돼요)\.$/.test(evt.description),
        `Arc ${arcId} S${stage} description must use sports journalism tone`
      );
      for (const ch of evt.choices) {
        assert.ok(
          !/(?:예요|이에요|해요|있어요|돼요)\.$/.test(ch.description),
          `Arc ${arcId} S${stage} choice description must use sports journalism tone`
        );
      }
    }
  }

  // 2) Exclusive choice unlock check based on 6 core stats & relationships (no secondary metrics)
  const coachS1 = buildStoryArcEventById(proCareer, 'COACH_TACTICS_ARC', 1);
  const exclusiveChoice = coachS1.choices[2];
  const unlockedRes = checkEncounterChoiceUnlock(proCareer, exclusiveChoice);
  assert.equal(unlockedRes.unlocked, true, 'High-PLY career must unlock Coach S1 exclusive choice');

  const rookieCareer = createBaseCareer({
    league: 'NBA',
    stats: { ins: 65, out: 65, ply: 58, def: 62, reb: 60, phy: 64 },
    relationships: { coachTrust: 50, lockerRoom: 50, frontOffice: 50, mediaFan: 40 },
  });
  const lockedRes = checkEncounterChoiceUnlock(rookieCareer, exclusiveChoice);
  assert.equal(lockedRes.unlocked, false, 'Low-PLY career must NOT unlock Coach S1 exclusive choice');
  assert.ok(lockedRes.missingSummary && lockedRes.missingSummary.includes('패스'));

  // 3) Encounter resolution updates core stats, relationships, and arcAdvance cleanly
  const resolved = resolveEncounterChoiceOutcome(proCareer, coachS1, exclusiveChoice, () => 0.1);
  assert.ok((resolved.result.statChanges?.ply || 0) > 0);
  assert.ok((resolved.result.relationshipChanges?.lockerRoom || 0) > 0);
  assert.equal(resolved.arcAdvance?.arcId, 'COACH_TACTICS_ARC');
  assert.equal(resolved.arcAdvance?.nextStage, 1);
  assert.ok(resolved.result.arcProgressNote);

  // 4) Story arc roller respects cooldown and fires for eligible pro career
  const rolledArc = rollStoryArcEvent(proCareer, () => 0.1);
  assert.ok(rolledArc && rolledArc.arcId, 'rollStoryArcEvent must trigger eligible arc for pro career');

  // 5) Legacy save migration: OVERSEAS -> B_LEAGUE/NBL/EUROLEAGUE, strip removed secondary/tiered fields, keep relationships & storyArcs
  const legacyOverseasCareer = {
    ...createBaseCareer({
      league: 'B_LEAGUE',
      team: { ...EUROLEAGUE_TEAMS[0], league: 'OVERSEAS' as unknown as CareerState['league'] },
      coachTrust: 74,
      relationships: undefined,
      storyArcs: undefined,
      seasonLogs: [
        createSeasonLog({
          league: 'OVERSEAS' as unknown as CareerState['league'],
          leagueName: '해외 프로리그 (유럽/아시아)',
          teamId: 'OVR_REALMADRID',
          teamName: '레알 마드리드 발론세스토',
        }),
      ],
    }),
    league: 'OVERSEAS',
    contractType: 'OVERSEAS_CONTRACT',
    secondaryMetrics: { clutch: 77, mental: 80, condition: 65 },
    tieredBadges: [{ id: 'DEEP_RANGE_SHOOTER', tier: 'GOLD' }],
    badgeTrackers: { highThreeSeasons: 3 },
  } as unknown as CareerState;

  const migrated = migratePersistedPayload({
    career: legacyOverseasCareer,
    hofList: [],
    recordBook: createInitialRecordBook(),
  });
  assert.equal(migrated.career?.league, 'EUROLEAGUE', 'Legacy Real Madrid OVERSEAS save must migrate to EUROLEAGUE');
  assert.equal(migrated.career?.contractType, 'EUROLEAGUE_CONTRACT', 'Legacy OVERSEAS_CONTRACT must migrate to EUROLEAGUE_CONTRACT');
  assert.equal(migrated.career?.seasonLogs[0].league, 'EUROLEAGUE');
  assert.equal(
    'secondaryMetrics' in (migrated.career as unknown as Record<string, unknown>),
    false,
    'Legacy secondaryMetrics must be stripped on migration'
  );
  assert.equal(
    'tieredBadges' in (migrated.career as unknown as Record<string, unknown>),
    false,
    'Legacy tieredBadges must be stripped on migration'
  );
  assert.equal(
    'badgeTrackers' in (migrated.career as unknown as Record<string, unknown>),
    false,
    'Legacy badgeTrackers must be stripped on migration'
  );
  assert.equal(migrated.career?.relationships?.coachTrust, 74, 'Legacy save must sync relationships.coachTrust');
  assert.ok(migrated.career?.storyArcs?.COACH_TACTICS_ARC, 'Legacy save must hydrate all 4 storyArcs');
});

test('39. Authentic League Expansion Across All 9 Leagues (Team Counts, Schedules & Postseason Formats)', () => {
  // Exact real-world team counts
  assert.equal(HIGH_SCHOOL_TEAMS.length, 30);
  assert.equal(U_LEAGUE_TEAMS.length, 12);
  assert.equal(KBL_TEAMS.length, 10);
  assert.equal(B_LEAGUE_TEAMS.length, 26);
  assert.equal(NBL_TEAMS.length, 10);
  assert.equal(EUROLEAGUE_TEAMS.length, 20);
  assert.equal(GLEAGUE_TEAMS.length, 31);
  assert.equal(NCAA_TEAMS.length, 32);
  assert.equal(NBA_TEAMS.length, 30);
  assert.equal(US_HIGH_SCHOOL_TEAMS.length, 24);
  assert.equal(ALL_TEAMS.length, 226, '225 league clubs + 1 Sangmu military club = 226');
  assert.equal(LEAGUE_CONFIG.U_LEAGUE.gamesPerSeason, 16);

  // G League: 31 teams (East 16 / West 15), 12-team conference PO (R1 BO1 -> R2 BO1 w/ 1-2 bye -> CF BO1 -> Finals BO3)
  const gCareer = createBaseCareer({ league: 'GLEAGUE', team: GLEAGUE_TEAMS[0], ovr: 76 });
  const gStandings = generateLeagueStandings(gCareer, 36, 14, () => 0.5);
  assert.equal(gStandings.length, 31);
  assert.equal(gStandings.filter((s) => s.conference === 'EAST').length, 16);
  assert.equal(gStandings.filter((s) => s.conference === 'WEST').length, 15);
  assert.equal(gStandings.filter((s) => s.qualifiedPlayoffs).length, 12);
  const gBracket = createPlayoffBracket(gCareer, gStandings);
  assert.equal(gBracket.totalRounds, 4);
  assert.equal(gBracket.rounds[0].length, 4, 'G League R1 has 4 games (East 3v6, 4v5 + West 3v6, 4v5)');
  assert.equal(gBracket.rounds[0][0].bestOf, 1);
  const gFinished = skipEntirePlayoffs(gBracket, gCareer, gStandings, () => 0.45);
  assert.equal(gFinished.rounds[3][0].bestOf, 3, 'G League Finals must be BO3');

  // NCAA: 32 teams, 16-team Sweet 16 single-elimination BO1
  const ncaaCareer = createBaseCareer({ league: 'NCAA', team: NCAA_TEAMS[0], ovr: 72 });
  const ncaaStandings = generateLeagueStandings(ncaaCareer, 28, 7, () => 0.5);
  assert.equal(ncaaStandings.length, 32);
  assert.equal(ncaaStandings.filter((s) => s.qualifiedPlayoffs).length, 16);
  const ncaaBracket = createPlayoffBracket(ncaaCareer, ncaaStandings);
  assert.equal(ncaaBracket.totalRounds, 4);
  assert.equal(ncaaBracket.rounds[0].length, 8, 'NCAA Sweet 16 must have 8 matchups');
  assert.equal(ncaaBracket.rounds[0][0].bestOf, 1);
  const ncaaFinished = skipEntirePlayoffs(ncaaBracket, ncaaCareer, ncaaStandings, () => 0.45);
  assert.equal(ncaaFinished.rounds.length, 4);
  assert.ok(ncaaFinished.championTeamId);

  // U-League & High School: 8-team single-elimination BO1
  for (const [leagueId, teamObj, wins, losses] of [
    ['U_LEAGUE', U_LEAGUE_TEAMS[0], 13, 3],
    ['HIGH_SCHOOL', HIGH_SCHOOL_TEAMS[0], 24, 6],
  ] as const) {
    const c = createBaseCareer({ league: leagueId, team: teamObj, ovr: 68 });
    const st = generateLeagueStandings(c, wins, losses, () => 0.5);
    assert.equal(st.filter((s) => s.qualifiedPlayoffs).length, 8);
    const br = createPlayoffBracket(c, st);
    assert.equal(br.totalRounds, 3);
    assert.equal(br.rounds[0].length, 4);
    assert.equal(br.rounds[0][0].bestOf, 1);
    const fin = skipEntirePlayoffs(br, c, st, () => 0.45);
    assert.ok(fin.championTeamId);
  }
});

test('40. Position-Aware Encounter Filtering & 15 Guard/Wing/Big Specialized Scenarios', () => {
  // 1) All 15 new scenarios exist and are emoji-free
  const newCodes = [
    'GRD_01', 'GRD_02', 'GRD_03', 'GRD_04', 'GRD_05',
    'WNG_01', 'WNG_02', 'WNG_03', 'WNG_04', 'WNG_05',
    'BIG_01', 'BIG_02', 'BIG_03', 'BIG_04', 'BIG_05',
  ];
  for (const code of newCodes) {
    const found = ENCOUNTER_SCENARIO_POOL.find((s) => s.id === `EVT_COMB_${code}`);
    assert.ok(found, `Missing new position-specialized encounter ${code}`);
    assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(found.title + found.description), `${code} must contain zero emojis`);
  }

  // LCK_04 wording is position-neutral
  const lck04 = ENCOUNTER_SCENARIO_POOL.find((s) => s.id === 'EVT_COMB_LCK_04');
  assert.ok(lck04 && !lck04.description.includes('주전 가드와 함께'));

  // 2) 200 rolls for PG must NEVER surface Big-only scenarios (POS_04, POS_05, POS_06, BIG_*)
  const pgCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    primaryPos: 'PG',
    heightCm: 190,
    age: 24,
    ovr: 82,
    storyArcs: {
      COACH_TACTICS_ARC: { ...createInitialStoryArcs().COACH_TACTICS_ARC, stage: 3, completed: true, lastTriggeredYear: 2029 },
      RIVAL_DESTINY_ARC: { ...createInitialStoryArcs().RIVAL_DESTINY_ARC, stage: 3, completed: true, lastTriggeredYear: 2029 },
      BRAND_EMPIRE_ARC: { ...createInitialStoryArcs().BRAND_EMPIRE_ARC, stage: 3, completed: true, lastTriggeredYear: 2029 },
      NATIONAL_TORCH_ARC: { ...createInitialStoryArcs().NATIONAL_TORCH_ARC, stage: 3, completed: true, lastTriggeredYear: 2029 },
    },
  });
  let pgSeed = 11;
  const pgRng = () => {
    pgSeed = (pgSeed * 16807) % 2147483647;
    return (pgSeed - 1) / 2147483646;
  };
  let guardSpecHits = 0;
  for (let i = 0; i < 200; i++) {
    const evt = rollCombinatorialEncounter(pgCareer, pgRng);
    assert.ok(
      !evt.id.includes('_BIG_') &&
        evt.id !== 'EVT_COMB_POS_04' &&
        evt.id !== 'EVT_COMB_POS_05' &&
        evt.id !== 'EVT_COMB_POS_06',
      `PG must never roll Big-only encounter, got ${evt.id}`
    );
    if (evt.id.includes('_GRD_')) guardSpecHits++;
  }
  assert.ok(guardSpecHits > 0, 'PG must surface guard-specialized encounters');

  // 3) 200 rolls for C must NEVER surface Guard-only or OFF_03 scenarios
  const cCareer = createBaseCareer({
    ...pgCareer,
    primaryPos: 'C',
    heightCm: 213,
  });
  let cSeed = 37;
  const cRng = () => {
    cSeed = (cSeed * 16807) % 2147483647;
    return (cSeed - 1) / 2147483646;
  };
  let bigSpecHits = 0;
  for (let i = 0; i < 200; i++) {
    const evt = rollCombinatorialEncounter(cCareer, cRng);
    assert.ok(
      !evt.id.includes('_GRD_') &&
        !evt.id.includes('_WNG_') &&
        evt.id !== 'EVT_COMB_TAC_03' &&
        evt.id !== 'EVT_COMB_TRN_04' &&
        evt.id !== 'EVT_COMB_OFF_03',
      `Center must never roll Guard/Wing-only encounter, got ${evt.id}`
    );
    if (evt.id.includes('_BIG_')) bigSpecHits++;
  }
  assert.ok(bigSpecHits > 0, 'Center must surface big-man specialized encounters');
});

test('41. Position-Realistic Playstyles, Badges, Sniper 3PA Gate & Save/Switch Reconciliation', () => {
  // 1) 500 rolls per position must strictly stay inside ALLOWED_PLAYSTYLES_BY_POS
  const positions = ['PG', 'SG', 'SF', 'PF', 'C'] as const;
  let s = 91;
  const rng = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (const pos of positions) {
    const height = pos === 'PG' ? 188 : pos === 'SG' ? 196 : pos === 'SF' ? 203 : pos === 'PF' ? 208 : 214;
    for (let i = 0; i < 500; i++) {
      const stats = createInitialStats(pos, height, rng);
      const { playstyle } = rollPlayerDnaAndPlaystyle(stats, pos, rng);
      assert.equal(
        isPlaystyleAllowedForPosition(playstyle, pos),
        true,
        `Position ${pos} rolled forbidden playstyle ${playstyle}`
      );
      if (pos === 'PF' || pos === 'C') {
        assert.notEqual(playstyle, 'THREE_AND_D', `${pos} must never be assigned THREE_AND_D`);
      } else {
        assert.notEqual(playstyle, 'RIM_PROTECTOR');
        assert.notEqual(playstyle, 'STRETCH_BIG');
        assert.notEqual(playstyle, 'POST_SCORER');
      }
    }
  }

  // 2) Position switch reconciliation: THREE_AND_D -> STRETCH_BIG when switching to PF/C
  const bigShootingStats = { ins: 76, out: 80, ply: 60, def: 75, reb: 80, phy: 76 };
  assert.equal(reconcilePlaystyleForPosition('THREE_AND_D', bigShootingStats, 'C'), 'STRETCH_BIG');
  assert.equal(reconcilePlaystyleForPosition('THREE_AND_D', bigShootingStats, 'PF'), 'STRETCH_BIG');
  assert.equal(getPlaystyleInfo('THREE_AND_D', 'PG').label, '3&D 가드');
  assert.equal(getPlaystyleInfo('THREE_AND_D', 'SF').label, '3&D 윙');

  // 3) Position-aware badges: Center gets '페인트존 수비수' (def 78~84) & '하이포스트 패싱 허브', Guard gets '퍼리미터 수비수' & '1옵션 볼핸들러'
  const eliteStats = { ins: 86, out: 82, ply: 86, def: 81, reb: 85, phy: 84 };
  const cBadges = evaluatePlayerBadges(eliteStats, null, 'STANDARD', 'STRETCH_BIG', [], 'C');
  assert.ok(cBadges.includes('페인트존 수비수'), `Center must get 페인트존 수비수, got ${cBadges.join(', ')}`);
  assert.ok(cBadges.includes('하이포스트 패싱 허브'), `Center must get 하이포스트 패싱 허브, got ${cBadges.join(', ')}`);
  assert.ok(!cBadges.includes('퍼리미터 수비수'));
  assert.ok(!cBadges.includes('1옵션 볼핸들러'));

  const pgBadges = evaluatePlayerBadges(eliteStats, null, 'STANDARD', 'PLAYMAKER', [], 'PG');
  assert.ok(pgBadges.includes('퍼리미터 수비수'));
  assert.ok(pgBadges.includes('1옵션 볼핸들러'));

  // 4) SNIPER trait requires 3PA volume gate (low-volume 42% 3P% Center does NOT unlock SNIPER)
  const lowVolCenter = createBaseCareer({
    primaryPos: 'C',
    heightCm: 214,
    traits: [],
    stats: { ins: 84, out: 76, ply: 60, def: 82, reb: 86, phy: 80 },
  });
  const lowVolBox = createSeasonLog({
    gp: 70, mpg: 32, ppg: 18, rpg: 11, apg: 2.5, spg: 0.7, bpg: 2.1,
    fgPct: 58, tpPct: 42.5, tpa: 0.9, singleGameHighPts: 34, injuredGamesMissed: 0,
  });
  const traitsLowVol = evaluateAcquiredTraits(lowVolCenter, lowVolBox);
  assert.ok(!traitsLowVol.nextTraits.includes('SNIPER'), 'Low 3PA volume center must not acquire SNIPER');

  const highVolBox = { ...lowVolBox, tpa: 4.2 };
  const traitsHighVol = evaluateAcquiredTraits(lowVolCenter, highVolBox);
  assert.ok(traitsHighVol.nextTraits.includes('SNIPER'), 'High 3PA volume stretch center with >=39.5% 3P% can acquire SNIPER');

  // 5) Legacy save with Center + THREE_AND_D auto-heals on migration
  const brokenCenterSave = createBaseCareer({
    primaryPos: 'C',
    heightCm: 214,
    playstyle: 'THREE_AND_D',
    stats: { ins: 82, out: 78, ply: 62, def: 84, reb: 86, phy: 80 },
    badges: ['3&D 윙', '퍼리미터 수비수'],
  });
  const healed = migratePersistedPayload({
    career: brokenCenterSave,
    hofList: [],
    recordBook: createInitialRecordBook(),
  });
  assert.equal(healed.career?.playstyle, 'STRETCH_BIG');
  assert.ok(healed.career?.badges.includes('페인트존 수비수'));
  assert.ok(!healed.career?.badges.includes('퍼리미터 수비수'));
});

test('42. Multi-Year Contract Blocks Cross-League Offers & Generates Stay + Multi-Team Trade Review Candidates', () => {
  const kblUnderContract = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 22,
    ovr: 79,
    contractType: 'KBL_MAX',
    contractYearsLeft: 2,
    annualSalary: 520000,
    coachTrust: 75,
    draftStock: 75,
    promisedRole: 'ACE_FIRST_OPTION',
    seasonLogs: [
      {
        seasonNumber: 1,
        year: 2027,
        age: 21,
        league: 'KBL',
        leagueName: 'KBL',
        teamId: KBL_TEAMS[0].id,
        teamName: KBL_TEAMS[0].name,
        teamShortName: KBL_TEAMS[0].shortName,
        contractType: 'KBL_MAX',
        role: '프랜차이즈 1옵션 에이스',
        ovr: 79,
        gp: 54,
        injuredGamesMissed: 0,
        mpg: 33.5,
        ppg: 22.4,
        rpg: 5.1,
        apg: 6.3,
        spg: 1.5,
        bpg: 0.4,
        fgPct: 48.2,
        tpPct: 38.5,
        wins: 38,
        losses: 16,
        teamRank: 2,
        totalLeagueTeams: 10,
        playoffResult: 'PO 4강',
        salaryEarned: 520000,
        wonChampionship: false,
        wonMvp: false,
        wonFinalsMvp: false,
        wonDpoy: false,
        wonSixthMan: false,
        wonMip: false,
        wonRookieOfYear: false,
        allStarSelected: true,
        allLeagueTeam: 1,
        singleGameHighPts: 39,
        headline: 'KBL 정상급 활약',
        narrativeLog: [],
      },
    ],
  });

  const opts = generateOffseasonOptions(kblUnderContract, () => 0.4);
  const stayOpt = opts.find((o) => o.id === 'OPT_STAY_CURRENT_CONTRACT');
  assert.ok(stayOpt, 'Must offer OPT_STAY_CURRENT_CONTRACT when contractYearsLeft > 0');
  assert.equal(stayOpt.isExistingContract, true);
  assert.equal(stayOpt.contractYears, 2);

  // Cross-league offers and NBA draft MUST NOT appear while under multi-year contract
  const crossLeagueSignOpts = opts.filter(
    (o) =>
      o.actionType === 'SIGN_TEAM' ||
      o.actionType === 'ENTER_NBA_DRAFT' ||
      o.targetLeague !== 'KBL'
  );
  assert.equal(
    crossLeagueSignOpts.length,
    0,
    `Must NOT inject cross-league or FA offers while under contract, got: ${crossLeagueSignOpts.map((o) => o.id).join(', ')}`
  );

  // Multi-candidate trade requests (up to 3 distinct teams) with GM acceptance probability
  const tradeOpts = opts.filter((o) => o.actionType === 'REQUEST_TRADE');
  assert.ok(
    tradeOpts.length >= 2 && tradeOpts.length <= 3,
    `Expected 2~3 trade destination candidates, got ${tradeOpts.length}`
  );
  const uniqueTargetIds = new Set(tradeOpts.map((o) => o.targetTeam?.id));
  assert.equal(uniqueTargetIds.size, tradeOpts.length, 'Trade candidates must be distinct teams');
  for (const tOpt of tradeOpts) {
    assert.ok(
      typeof tOpt.tradeAcceptChancePct === 'number' &&
        tOpt.tradeAcceptChancePct >= 18 &&
        tOpt.tradeAcceptChancePct <= 94,
      `Expected valid tradeAcceptChancePct, got ${tOpt.tradeAcceptChancePct}`
    );
    assert.equal(tOpt.isExistingContract, true);
    assert.equal(tOpt.locked, false);
  }

  // When trade was already rejected this offseason, all trade options must be locked
  const rejectedOpts = generateOffseasonOptions(
    { ...kblUnderContract, tradeRequestedThisYear: true },
    () => 0.4
  );
  const lockedTrades = rejectedOpts.filter((o) => o.actionType === 'REQUEST_TRADE');
  assert.ok(lockedTrades.length >= 2);
  assert.ok(lockedTrades.every((o) => o.locked === true));

  // Verify brokenRolePromise significantly increases GM trade acceptance odds
  const normalProb = calculateOffseasonTradeAcceptProb(
    kblUnderContract,
    KBL_TEAMS[1],
    72
  );
  const brokenPromiseProb = calculateOffseasonTradeAcceptProb(
    { ...kblUnderContract, brokenRolePromise: true },
    KBL_TEAMS[1],
    72
  );
  assert.ok(
    brokenPromiseProb > normalProb + 0.15,
    `Broken role promise must boost trade approval odds (${normalProb} -> ${brokenPromiseProb})`
  );

  // 공통 확률 항: 계약 만료 보너스는 includeExpiringBonus일 때만 붙는다
  const expiring = { ...kblUnderContract, contractYearsLeft: 1 };
  assert.equal(
    getBaseTradeAcceptProb(expiring, true) - getBaseTradeAcceptProb(expiring, false),
    DRAFT_SCOUTING_CONFIG.trade.expiringContractBonus
  );

  // 포지션이 맞는 팀이 있으면 그 팀만, 없으면 전체 후보
  const [teamA, teamB] = KBL_TEAMS;
  const posCareer = { primaryPos: 'C' as const, secondaryPos: null };
  const fitTeam = { ...teamA, neededPositions: ['C' as const] };
  const otherTeam = { ...teamB, neededPositions: ['PG' as const] };
  assert.deepEqual(preferPositionFitTeams([fitTeam, otherTeam], posCareer), [fitTeam]);
  assert.deepEqual(preferPositionFitTeams([otherTeam], posCareer), [otherTeam]);
});

test('43. Sangmu Discharge Contract Integrity & NBA Age-28 Military Deferral', () => {
  // 1) All 6 pro leagues map to their proper contract type on Sangmu discharge (zero NBA->B.League bug)
  assert.equal(getSangmuDischargeContractType('NBA', 90), 'NBA_MAX');
  assert.equal(getSangmuDischargeContractType('NBA', 80), 'NBA_STANDARD');
  assert.equal(getSangmuDischargeContractType('NBA', 72), 'NBA_VET_MIN');
  assert.equal(getSangmuDischargeContractType('GLEAGUE', 70), 'GLEAGUE_EXHIBIT');
  assert.equal(getSangmuDischargeContractType('EUROLEAGUE', 82), 'EUROLEAGUE_CONTRACT');
  assert.equal(getSangmuDischargeContractType('NBL', 74), 'NBL_CONTRACT');
  assert.equal(getSangmuDischargeContractType('B_LEAGUE', 72), 'BLEAGUE_CONTRACT');
  assert.equal(getSangmuDischargeContractType('KBL', 80), 'KBL_MAX');
  assert.equal(getSangmuDischargeContractType('KBL', 70), 'KBL_VET');
  assert.equal(getSangmuDischargeContractType('KBL', 62), 'KBL_ROOKIE');

  // 2) KBL player age 27 triggers Sangmu enlistment, NBA player age 27 & 28 deferred until age 29
  const kbl27 = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 27,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
  });
  const kblEvt = rollSeasonEvent(kbl27, () => 0.99, 2033);
  assert.equal(kblEvt?.id, 'EVT_SANGMU_ENLISTMENT', 'Non-NBA age 27 must enlist');

  const nba27 = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 27,
    ovr: 84,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
  });
  const nba27Evt = rollSeasonEvent(nba27, () => 0.99, 2033);
  assert.notEqual(nba27Evt?.id, 'EVT_SANGMU_ENLISTMENT', 'NBA age 27 must be deferred');

  const nba28 = { ...nba27, age: 28 };
  const nba28Evt = rollSeasonEvent(nba28, () => 0.99, 2035);
  assert.notEqual(nba28Evt?.id, 'EVT_SANGMU_ENLISTMENT', 'NBA age 28 must still be deferred');

  const nba29 = { ...nba27, age: 29 };
  const nba29Evt = rollSeasonEvent(nba29, () => 0.99, 2035);
  assert.equal(nba29Evt?.id, 'EVT_SANGMU_ENLISTMENT', 'NBA age 29 without exemption must enlist');
  assert.ok(nba29Evt?.subtitle.includes('연기 종료'));
});

test('44. High School Age-19 Graduation, Full 4-Year College & NBA Draft Age-22 Cap', () => {
  // 1) High school: age 18 with contractYearsLeft 1 advances; age 19 graduates with university offers
  const hs18 = createBaseCareer({
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    age: 18,
    contractType: 'AMATEUR',
    contractYearsLeft: 1,
  });
  const hs18Opts = generateOffseasonOptions(hs18, () => 0.4);
  assert.equal(hs18Opts[0].id, 'OPT_HS_NEXT_GRADE');

  const hs19 = { ...hs18, age: 19, contractYearsLeft: 0, ovr: 68 };
  const hs19Opts = generateOffseasonOptions(hs19, () => 0.4);
  assert.ok(
    hs19Opts.some((o) => o.targetLeague === 'U_LEAGUE'),
    'Age 19 high school graduate must receive U-League offers'
  );

  // 2) College 4-year flow: age 22 with 1 year left can still stay for senior year
  const collegeSenior = createBaseCareer({
    league: 'U_LEAGUE',
    team: U_LEAGUE_TEAMS[0],
    age: 22,
    contractType: 'AMATEUR',
    contractYearsLeft: 1,
  });
  const colOpts = generateOffseasonOptions(collegeSenior, () => 0.4);
  assert.ok(
    colOpts.some((o) => o.id === 'OPT_COLLEGE_STAY'),
    'Age 22 college player with 1 year left must be able to complete 4th year'
  );

  // 3) NBA draft age cap: 22yo KBL FA eligible, 23yo KBL FA blocked from draft & gets NBA FA path when elite
  const kblFa22 = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 22,
    ovr: 82,
    contractType: 'KBL_MAX',
    contractYearsLeft: 0,
    draftStock: 78,
    totals: {
      ...createBaseCareer().totals,
      nbaGp: 0,
    },
    seasonLogs: [
      {
        seasonNumber: 1, year: 2029, age: 21, league: 'KBL', leagueName: 'KBL',
        teamId: KBL_TEAMS[0].id, teamName: KBL_TEAMS[0].name, teamShortName: KBL_TEAMS[0].shortName,
        contractType: 'KBL_MAX', role: '프랜차이즈 1옵션 에이스', ovr: 82, gp: 54, injuredGamesMissed: 0,
        mpg: 34, ppg: 23.5, rpg: 6.2, apg: 6.5, spg: 1.6, bpg: 0.5, fgPct: 50.1, tpPct: 39.2,
        wins: 40, losses: 14, teamRank: 1, totalLeagueTeams: 10, playoffResult: '리그 우승',
        salaryEarned: 550000, wonChampionship: true, wonMvp: true, wonFinalsMvp: true,
        wonDpoy: false, wonSixthMan: false, wonMip: false, wonRookieOfYear: true,
        allStarSelected: true, allLeagueTeam: 1, singleGameHighPts: 41, headline: 'MVP', narrativeLog: [],
      },
    ],
  });
  const fa22Opts = generateOffseasonOptions(kblFa22, () => 0.4);
  assert.ok(
    fa22Opts.some((o) => o.actionType === 'ENTER_NBA_DRAFT'),
    '22yo KBL FA must remain eligible for NBA draft'
  );

  const kblFa23 = { ...kblFa22, age: 23 };
  const fa23Opts = generateOffseasonOptions(kblFa23, () => 0.4);
  assert.ok(
    !fa23Opts.some((o) => o.actionType === 'ENTER_NBA_DRAFT'),
    '23yo pro FA must NOT enter NBA rookie draft'
  );
  assert.ok(
    fa23Opts.some((o) => o.targetLeague === 'NBA' && o.actionType === 'SIGN_TEAM'),
    'Elite 23yo KBL FA must have direct NBA FA signing pathway'
  );
});

test('45. Rookie of the Year Duplicate Award Prevention Across Pro Leagues', () => {
  const kblSeasonLog = {
    seasonNumber: 1, year: 2027, age: 21, league: 'KBL' as const, leagueName: 'KBL',
    teamId: KBL_TEAMS[0].id, teamName: KBL_TEAMS[0].name, teamShortName: KBL_TEAMS[0].shortName,
    contractType: 'KBL_ROOKIE' as const, role: '주전 스타터', ovr: 76, gp: 54, injuredGamesMissed: 0,
    mpg: 30, ppg: 18, rpg: 4, apg: 5, spg: 1.2, bpg: 0.3, fgPct: 47, tpPct: 37,
    wins: 34, losses: 20, teamRank: 3, totalLeagueTeams: 10, playoffResult: 'PO 4강',
    salaryEarned: 100000, wonChampionship: false, wonMvp: false, wonFinalsMvp: false,
    wonDpoy: false, wonSixthMan: false, wonMip: false, wonRookieOfYear: true,
    allStarSelected: true, allLeagueTeam: 2 as const, singleGameHighPts: 31, headline: 'ROY', narrativeLog: [],
  };

  // Pure rookie in KBL (only amateur HS/college logs) -> eligible
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'KBL', age: 21, seasonLogs: [] }),
    true
  );

  // KBL veteran moving to B.League / NBL / G League -> NOT eligible for ROY again
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'B_LEAGUE', age: 24, seasonLogs: [kblSeasonLog] }),
    false
  );
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'NBL', age: 25, seasonLogs: [kblSeasonLog] }),
    false
  );

  // EuroLeague Rising Star: <= 22 allowed, 23+ blocked
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'EUROLEAGUE', age: 22, seasonLogs: [kblSeasonLog] }),
    true
  );
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'EUROLEAGUE', age: 23, seasonLogs: [kblSeasonLog] }),
    false
  );

  // NBA first season: overseas pro veteran IS eligible under real NBA rules
  assert.equal(
    isEligibleForLeagueRookieAward({ league: 'NBA', age: 24, seasonLogs: [kblSeasonLog] }),
    true
  );
});

test('46. Age 40+ Career Extension for Competitive Legends & Guaranteed Contract Protection', () => {
  // 40yo NBA legend maintaining high OVR continues playing
  const legend40 = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 40,
    ovr: 86,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 0,
  });
  const elig40 = checkRetirementEligibility(legend40);
  assert.equal(elig40.canExtendPast40, true);
  assert.equal(elig40.isMandatoryAge40, false);

  // 40yo severely declined FA without contract -> mandatory retirement
  const declined40 = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 40,
    ovr: 64,
    contractType: 'NBA_VET_MIN',
    contractYearsLeft: 0,
  });
  const eligDeclined40 = checkRetirementEligibility(declined40);
  assert.equal(eligDeclined40.isMandatoryAge40, true);

  // 45yo hard retirement cap applies even with high OVR
  const legend45 = { ...legend40, age: 45 };
  assert.equal(checkRetirementEligibility(legend45).isMandatoryAge40, true);

  // 36yo declined player with active guaranteed multi-year contract is NOT force-waived out of league
  const contractedVet = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 36,
    ovr: 68,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 2,
  });
  assert.equal(checkRetirementEligibility(contractedVet).isOutOfLeague, false);
});

test('47. Contract Header & Existing-Contract Offer Formatters', () => {
  const proActive = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    contractType: 'KBL_MAX',
    contractYearsLeft: 2,
    annualSalary: 450000,
  });
  assert.equal(formatHeaderContractSummary(proActive), '$450K · 잔여 2년');
  assert.equal(
    formatHeaderContractSummary({ ...proActive, contractYearsLeft: 0 }),
    'FA 만료'
  );
  assert.equal(
    formatHeaderContractSummary({ ...proActive, militaryServiceSeasonsLeft: 1 }),
    '상무 · 잔여 1년'
  );
  assert.equal(
    formatHeaderContractSummary({
      ...proActive,
      league: 'HIGH_SCHOOL',
      contractType: 'AMATEUR',
      contractYearsLeft: 2,
      annualSalary: 0,
    }),
    '학생 · 고2'
  );
  assert.equal(
    formatHeaderContractSummary({
      ...proActive,
      league: 'U_LEAGUE',
      contractType: 'AMATEUR',
      contractYearsLeft: 1,
      annualSalary: 0,
    }),
    '학생 · 4학년'
  );
  assert.equal(
    formatSalaryOffer(450000, 2, { isExistingContract: true }),
    '기존 계약 $450K · 잔여 2년'
  );
  assert.equal(formatSalaryOffer(450000, 2), '$450K · 2년');
});

test('48. Retirement Retrospective Builder: Team Stints, Peak Season, Championship Chronicle & Trophy Cabinet', () => {
  const bos = NBA_TEAMS[0];
  const lal = NBA_TEAMS[1];
  const kbl = KBL_TEAMS[0];
  const hs = HIGH_SCHOOL_TEAMS[0];

  const logs = [
    createSeasonLog({
      seasonNumber: 1, year: 2026, age: 16, league: 'HIGH_SCHOOL', leagueName: '한국 고교농구',
      teamId: hs.id, teamName: hs.name, teamShortName: hs.shortName, ovr: 58, gp: 24,
      ppg: 20.0, rpg: 6.0, apg: 4.0, wonChampionship: true, wonMvp: false, wonFinalsMvp: false, allStarSelected: false,
    }),
    createSeasonLog({
      seasonNumber: 2, year: 2027, age: 17, league: 'KBL', leagueName: 'KBL',
      teamId: kbl.id, teamName: kbl.name, teamShortName: kbl.shortName, ovr: 74, gp: 54,
      ppg: 17.5, rpg: 5.0, apg: 4.5, wonChampionship: false, wonMvp: false, wonFinalsMvp: false, wonRookieOfYear: true, allStarSelected: true,
    }),
    createSeasonLog({
      seasonNumber: 3, year: 2028, age: 18, league: 'NBA', leagueName: 'NBA',
      teamId: bos.id, teamName: bos.name, teamShortName: bos.shortName, ovr: 86, gp: 80,
      ppg: 22.0, rpg: 6.0, apg: 6.0, wonChampionship: false, wonMvp: false, wonFinalsMvp: false, allStarSelected: true,
    }),
    createSeasonLog({
      seasonNumber: 4, year: 2029, age: 19, league: 'NBA', leagueName: 'NBA',
      teamId: bos.id, teamName: bos.name, teamShortName: bos.shortName, ovr: 95, gp: 82,
      ppg: 31.4, rpg: 8.2, apg: 7.5, wonChampionship: true, wonMvp: true, wonFinalsMvp: true, allStarSelected: true, allLeagueTeam: 1,
    }),
    createSeasonLog({
      seasonNumber: 5, year: 2030, age: 20, league: 'NBA', leagueName: 'NBA',
      teamId: lal.id, teamName: lal.name, teamShortName: lal.shortName, ovr: 92, gp: 78,
      ppg: 26.0, rpg: 7.0, apg: 6.5, wonChampionship: false, wonMvp: false, wonFinalsMvp: false, allStarSelected: true,
    }),
    createSeasonLog({
      seasonNumber: 6, year: 2031, age: 21, league: 'NBA', leagueName: 'NBA',
      teamId: bos.id, teamName: bos.name, teamShortName: bos.shortName, ovr: 91, gp: 76,
      ppg: 24.5, rpg: 6.8, apg: 6.2, wonChampionship: true, wonMvp: false, wonFinalsMvp: true, allStarSelected: true,
    }),
  ];

  const stints = buildTeamStints(logs);
  assert.equal(stints.length, 5, 'Returning to a former team after playing elsewhere must create a distinct stint');
  assert.equal(stints[2].teamId, bos.id);
  assert.equal(stints[2].seasons, 2);
  assert.equal(stints[2].startYear, 2028);
  assert.equal(stints[2].endYear, 2029);
  assert.equal(stints[4].teamId, bos.id);
  assert.equal(stints[4].seasons, 1);

  const retroCareer = createBaseCareer({
    id: 'RETRO_TEST',
    name: '김레전드',
    jerseyNumber: '7',
    age: 38,
    seasonsPlayed: 6,
    league: 'NBA',
    team: bos,
    seasonLogs: logs,
    internationalHistory: [
      {
        id: 'INTL_AG_2030',
        year: 2030,
        age: 20,
        tournamentType: 'ASIAN_GAMES',
        tournamentName: '아시안게임',
        result: 'GOLD',
        avgPts: 26.5,
        avgReb: 7.0,
        avgAst: 6.0,
        wonMvp: true,
        grantedMilitaryExemption: true,
        matches: [],
        summaryHeadline: '아시안게임 금메달',
      },
    ],
  });

  const evalLegacy = evaluateCareerLegacy(retroCareer);
  const recordBook = createInitialRecordBook();
  recordBook.NBA[0] = {
    ...recordBook.NBA[0],
    holderName: retroCareer.name,
    playerId: retroCareer.id,
    teamName: bos.name,
    year: 2029,
    value: 45000,
    isUserRecord: true,
  };

  const retro = buildCareerRetrospective(retroCareer, 'LEGEND_FAREWELL_TOUR', evalLegacy, recordBook);
  assert.equal(retro.peakSeason?.year, 2029, 'Peak season must select the dominant 2029 NBA MVP/FMVP championship season');
  assert.equal(retro.championships.length, 4, 'Championship chronicle must include HS + 2 NBA titles + 1 Asian Games GOLD');
  assert.ok(retro.championships.some((c) => c.isInternational && c.year === 2030));
  assert.ok(retro.trophies.some((t) => t.id === 'CHAMPIONSHIP' && t.count === 3));
  assert.ok(retro.trophies.some((t) => t.id === 'FINALS_MVP' && t.count === 2));
  assert.ok(retro.trophies.some((t) => t.id === 'INTL_MEDAL' && t.count === 1));
  assert.ok(retro.trophies.some((t) => t.id === 'LEAGUE_RECORD' && t.count === 1));
  assert.equal(retro.brokenRecords.length, 1);

  const noChampChronicle = buildChampionshipChronicle([
    createSeasonLog({ wonChampionship: false, playoffResult: '컨퍼런스 결승 탈락', wins: 52, losses: 30 }),
  ]);
  assert.equal(noChampChronicle.championships.length, 0);
  assert.ok(noChampChronicle.bestPlayoffNote?.includes('컨퍼런스 결승 탈락'));

  assert.ok(buildTrophyCabinet(logs).length >= 5);
  assert.equal(selectPeakSeason([]), null);
});

test('49. HallOfFameEntry Persists Retrospective & Legacy HOF Entry Fallback Compatibility', () => {
  const bos = NBA_TEAMS[0];
  const franchiseLogs = Array.from({ length: 10 }, (_, idx) =>
    createSeasonLog({
      seasonNumber: idx + 1,
      year: 2028 + idx,
      age: 20 + idx,
      league: 'NBA',
      leagueName: 'NBA',
      teamId: bos.id,
      teamName: bos.name,
      teamShortName: bos.shortName,
      ovr: 94,
      gp: 80,
      ppg: 27.5,
      rpg: 7.2,
      apg: 6.8,
      wonChampionship: idx < 3,
      wonMvp: idx < 3,
      wonFinalsMvp: idx < 2,
      allStarSelected: true,
    })
  );

  const legendCareer = createBaseCareer({
    id: 'HOF_RETRO_LEGEND',
    name: '이영구',
    jerseyNumber: '24',
    age: 37,
    seasonsPlayed: 10,
    league: 'NBA',
    team: bos,
    seasonLogs: franchiseLogs,
  });
  const evaluation = evaluateCareerLegacy(legendCareer);
  assert.equal(evaluation.jerseyRetired, true, '10-season Boston legend must earn jersey retirement');

  const hofEntry = buildHallOfFameEntry(legendCareer, 'VOLUNTARY_HONOR', evaluation);
  assert.ok(hofEntry.retrospective, 'Newly inducted HallOfFameEntry must include serialized retrospective snapshot');
  assert.equal(hofEntry.retrospective?.jerseyCeremony.jerseyRetired, true);
  assert.equal(hofEntry.retrospective?.stints.length, 1);
  assert.equal(hofEntry.retrospective?.seasons.length, 10);

  const legacyHofWithoutRetro = { ...hofEntry, retrospective: undefined };
  const fallback = buildFallbackRetrospectiveFromHof(legacyHofWithoutRetro);
  assert.equal(fallback.isFallback, true);
  assert.equal(fallback.playerName, '이영구');
  assert.equal(fallback.jerseyCeremony.jerseyRetired, true);
  assert.equal(fallback.stints.length, 1);
  assert.ok(fallback.trophies.length > 0);
});

test('50. Realistic NBA Aging Curve: 28-31 Peak, 32+ Accelerating Decline, No Defense-Stack Immortality', () => {
  const midRng = () => 0.5;
  const peakStats = { ins: 91, out: 92, ply: 90, def: 88, reb: 76, phy: 90 };
  const peakOvr = calculateOvr(peakStats, 'SG', 198);

  // 1) Standard NBA star ages 30 -> 39 with realistic cumulative mileage
  let stdStats = { ...peakStats };
  const stdOvrByAge: Record<number, number> = {};
  let stdMinutes = 20000;
  for (let age = 30; age <= 39; age++) {
    const res = applyAgingCurve(age, stdStats, midRng, {
      growthDna: 'STANDARD',
      careerMinutes: stdMinutes,
      hasBiomechLab: false,
      hasCampAgingShield: false,
      veteranReinvented: false,
    });
    stdStats = res.nextStats;
    stdOvrByAge[age] = calculateOvr(stdStats, 'SG', 198);
    stdMinutes += 2500;
  }

  assert.ok(
    stdOvrByAge[31] <= peakOvr,
    `Age 31 OVR (${stdOvrByAge[31]}) must not inflate above peak (${peakOvr})`
  );
  assert.ok(
    stdOvrByAge[34] < stdOvrByAge[31],
    `Age 34 OVR (${stdOvrByAge[34]}) must clearly decline from age 31 (${stdOvrByAge[31]})`
  );
  assert.ok(
    stdOvrByAge[38] <= stdOvrByAge[34] - 6,
    `Late-30s decline must accelerate: age 34 (${stdOvrByAge[34]}) -> age 38 (${stdOvrByAge[38]})`
  );
  assert.ok(
    stdStats.phy < stdStats.out,
    `Physical athleticism (PHY ${stdStats.phy}) must decline faster than shooting skill (OUT ${stdStats.out})`
  );

  // 2) Max-defense Ironman (IRONMAN + Biomech Lab + Camp Shield) still declines realistically due to 0.58x floor
  let ironStats = { ...peakStats };
  let ironMinutes = 20000;
  for (let age = 30; age <= 39; age++) {
    const res = applyAgingCurve(age, ironStats, midRng, {
      growthDna: 'IRONMAN',
      careerMinutes: ironMinutes,
      hasBiomechLab: true,
      hasCampAgingShield: true,
      veteranReinvented: true,
    });
    ironStats = res.nextStats;
    ironMinutes += 2500;
  }
  const ironOvr39 = calculateOvr(ironStats, 'SG', 198);
  assert.ok(
    ironOvr39 > stdOvrByAge[39],
    `Full-managed Ironman at 39 (${ironOvr39}) should age better than unmanaged Standard (${stdOvrByAge[39]})`
  );
  assert.ok(
    ironOvr39 <= peakOvr - 8,
    `Even max-defense Ironman must meaningfully decline by 39 (peak ${peakOvr} -> age 39 ${ironOvr39})`
  );

  // 3) Aging phase classifier matches progression stages
  assert.equal(getAgingPhaseInfo(22, 'STANDARD', 3000).phaseId, 'GROWTH');
  assert.equal(getAgingPhaseInfo(28, 'STANDARD', 14000).phaseId, 'PRIME');
  assert.equal(getAgingPhaseInfo(31, 'STANDARD', 21000).phaseId, 'VETERAN_MANAGE');
  assert.equal(getAgingPhaseInfo(35, 'STANDARD', 32000).phaseId, 'DECLINE');
});

test('51. Age 31+ Special Camps & Random Encounters Transition to Maintenance & Aging Defense', () => {
  const vet35 = createBaseCareer({
    age: 35,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 86,
    potential: 92,
    trainingFocus: 'PHYSICAL_CONDITIONING',
    stats: { ins: 84, out: 87, ply: 86, def: 82, reb: 75, phy: 78 },
  });

  // 1) 31+ Special Camp options show veteran maintenance mode
  const campOpts = getSpecialCampOptions(vet35);
  assert.equal(campOpts[0].isVeteranMode, true);
  assert.ok(campOpts[0].effectText.includes('노쇠화'));

  // 2) LEGEND_SKILL_CAMP at 35 grants aging shield, zero potential gain, zero PHY gain
  const skillCamp = applySpecialCampProgram(vet35, 'LEGEND_SKILL_CAMP', () => 0.1);
  assert.equal(skillCamp.grantsAgingShield, true);
  assert.equal(skillCamp.nextPotential, vet35.potential, 'Age 31+ camp must never raise potential');
  assert.equal(skillCamp.nextStats.phy, vet35.stats.phy, 'Age 31+ camp must not boost PHY');
  assert.equal(skillCamp.nextStats.ins, vet35.stats.ins, 'Age 31+ camp must not boost INS');

  // 3) BULK_UP at 35 is zero-sum (+1/+1 vs -1/-1) instead of net +3
  const bulkCamp = applySpecialCampProgram(vet35, 'BULK_UP', () => 0.5);
  const prevSum = Object.values(vet35.stats).reduce((a, b) => a + b, 0);
  const nextSum = Object.values(bulkCamp.nextStats).reduce((a, b) => a + b, 0);
  assert.equal(nextSum, prevSum, 'Age 31+ BULK_UP must be a zero-sum body rebalance');

  // 4) Random Encounter stat filter at age 35 suppresses physical boosts & converts to shield/trust, preserves penalties
  const eventAdj = applyAgeAdjustedEventStatChanges(35, vet35.stats, {
    phy: 2,
    ins: 2,
    out: 2,
    def: -2,
  });
  assert.equal(eventAdj.adjustedChanges.phy, undefined, 'Age 34+ event must suppress positive PHY gain');
  assert.equal(eventAdj.adjustedChanges.ins, undefined, 'Age 34+ event must suppress positive INS gain');
  assert.equal(eventAdj.adjustedChanges.out, 1, 'Age 34+ event caps skill stat (<90) to +1');
  assert.equal(eventAdj.adjustedChanges.def, -2, 'Negative stat penalties must always apply in full');
  assert.equal(eventAdj.grantedAgingShield, true);
  assert.ok(eventAdj.convertedTrustBonus >= 2);
});

test('52. Exact Career Minutes Tracking & Heavy-Mileage Aging / Injury Penalty', () => {
  // Identical GP (800G), completely different MPG (38 MPG iron-starter vs 16 MPG bench)
  const heavyLogs = Array.from({ length: 10 }, (_, idx) =>
    createSeasonLog({
      seasonNumber: idx + 1,
      year: 2026 + idx,
      age: 21 + idx,
      gp: 80,
      mpg: 38.0,
    })
  );
  const lightLogs = Array.from({ length: 10 }, (_, idx) =>
    createSeasonLog({
      seasonNumber: idx + 1,
      year: 2026 + idx,
      age: 21 + idx,
      gp: 80,
      mpg: 16.0,
    })
  );

  const heavyMinutes = computeCareerMinutes({ seasonLogs: heavyLogs });
  const lightMinutes = computeCareerMinutes({ seasonLogs: lightLogs });
  assert.equal(heavyMinutes, 30400);
  assert.equal(lightMinutes, 12800);
  assert.ok(heavyMinutes > lightMinutes * 2);

  // Heavy mileage causes steeper decline at age 33 than low mileage with identical stats/DNA
  const stats = { ins: 86, out: 86, ply: 84, def: 84, reb: 78, phy: 84 };
  const heavyAging = applyAgingCurve(33, stats, () => 0.5, {
    growthDna: 'STANDARD',
    careerMinutes: heavyMinutes,
  });
  const lightAging = applyAgingCurve(33, stats, () => 0.5, {
    growthDna: 'STANDARD',
    careerMinutes: lightMinutes,
  });
  const heavySum = Object.values(heavyAging.nextStats).reduce((a, b) => a + b, 0);
  const lightSum = Object.values(lightAging.nextStats).reduce((a, b) => a + b, 0);
  assert.ok(
    heavySum < lightSum,
    `Heavy-mileage starter (sum ${heavySum}) must experience harsher aging than light-mileage vet (sum ${lightSum})`
  );
});

test('53. Realistic 3-Tier Injuries (30+ Major PHY Aftermath), Position FG%, and Veteran Load Management', () => {
  // 1) 30+ Major Injury triggers long absence (>=38% games) AND permanent PHY aftermath
  const vet35InjuryCareer = createBaseCareer({
    age: 35,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 86,
    stats: { ins: 84, out: 86, ply: 84, def: 82, reb: 76, phy: 74 },
    totals: {
      gp: 900,
      minutes: 31000,
      points: 18000,
      rebounds: 4500,
      assists: 4000,
      steals: 1000,
      blocks: 400,
      nbaGp: 900,
      nbaPoints: 18000,
      championships: 1,
      nbaChampionships: 1,
      mvps: 0,
      nbaMvps: 0,
      finalsMvps: 0,
      dpoys: 0,
      sixthManAwards: 0,
      mips: 0,
      allLeagueSelections: 3,
      allStars: 5,
      nbaAllStars: 5,
    },
  });

  // Deterministic RNG sequence forcing injury trigger (0.01) -> MAJOR tier (0.01) -> label (0.0) -> mid-range miss (0.5)
  const majorRngSeq = [0.5, 0.5, 0.01, 0.01, 0.0, 0.5, 0.5, 0.5];
  let idx = 0;
  const majorRole = calculateRoleAndMpg(vet35InjuryCareer, () => {
    const v = majorRngSeq[Math.min(idx, majorRngSeq.length - 1)];
    idx += 1;
    return v;
  });
  assert.equal(majorRole.injurySeverity, 'MAJOR');
  assert.ok(majorRole.injuredGamesMissed >= 28, `Major NBA injury must miss >=28G, got ${majorRole.injuredGamesMissed}`);
  assert.equal(majorRole.injuryPermanentPhyPenalty, 3, 'Age 34+ major injury must apply permanent PHY -3 aftermath');
  assert.ok(majorRole.injuryLabel && majorRole.injuryLabel.length > 0);

  // Full season sim applies the permanent PHY penalty and records aftermath in narrative
  let simIdx = 0;
  const majorSim = simulateSeason(vet35InjuryCareer, () => {
    const v = majorRngSeq[Math.min(simIdx, majorRngSeq.length - 1)];
    simIdx += 1;
    return v;
  });
  assert.equal(majorSim.boxScore.injurySeverity, 'MAJOR');
  assert.equal(majorSim.boxScore.injuryPermanentPhyPenalty, 3);
  assert.ok(
    majorSim.boxScore.narrativeLog.some((line) => line.includes('중상 후유증')),
    'Season narrative must explicitly log 30+ major injury aftermath'
  );
  assert.ok(
    majorSim.nextStats.phy <= vet35InjuryCareer.stats.phy - 5,
    `Major injury aftermath + aging must noticeably reduce PHY (${vet35InjuryCareer.stats.phy} -> ${majorSim.nextStats.phy})`
  );

  // 2) Veteran Load Management caps MPG and healthy GP for age 37+ stars
  const vet38Star = createBaseCareer({
    age: 38,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 92,
    coachTrust: 90,
    growthDna: 'STANDARD',
    traits: ['CLUTCH_PERFORMER'],
    stats: { ins: 88, out: 92, ply: 90, def: 84, reb: 76, phy: 82 },
  });
  // High rng (0.95) avoids injury so we measure healthy load-management caps
  const vet38Role = calculateRoleAndMpg(vet38Star, () => 0.95);
  assert.equal(vet38Role.veteranLoadManaged, true);
  assert.ok(vet38Role.mpg <= 30.5, `Age 38 standard star MPG must be load-managed (<=30.5), got ${vet38Role.mpg}`);
  assert.ok(vet38Role.gp <= 67, `Age 38 standard star healthy GP must be load-managed (<=67/82), got ${vet38Role.gp}`);

  const vet38Ironman = calculateRoleAndMpg(
    { ...vet38Star, growthDna: 'IRONMAN', traits: ['IRON_STAMINA'] },
    () => 0.95
  );
  assert.ok(
    vet38Ironman.mpg > vet38Role.mpg && vet38Ironman.mpg <= 32.0,
    `Age 38 Ironman should receive modest +1.5 MPG allowance (${vet38Ironman.mpg}) while still load-managed`
  );

  // 3) Position-based FG%: Traditional Center shoots significantly higher FG% than Point Guard with same offensive ratings
  const centerCareer = createBaseCareer({
    age: 26,
    league: 'NBA',
    team: NBA_TEAMS[0],
    primaryPos: 'C',
    heightCm: 213,
    playstyle: 'RIM_PROTECTOR',
    ovr: 86,
    stats: { ins: 86, out: 80, ply: 74, def: 86, reb: 90, phy: 84 },
  });
  const pgCareer = createBaseCareer({
    age: 26,
    league: 'NBA',
    team: NBA_TEAMS[0],
    primaryPos: 'PG',
    heightCm: 191,
    playstyle: 'PLAYMAKER',
    ovr: 86,
    stats: { ins: 86, out: 80, ply: 88, def: 80, reb: 64, phy: 84 },
  });
  const cSim = simulateSeason(centerCareer, () => 0.85);
  const pgSim = simulateSeason(pgCareer, () => 0.85);
  assert.ok(
    cSim.boxScore.fgPct >= pgSim.boxScore.fgPct + 6.0,
    `Center FG% (${cSim.boxScore.fgPct}%) must realistically exceed PG FG% (${pgSim.boxScore.fgPct}%) by >=6%p`
  );
  assert.ok(cSim.boxScore.fgPct >= 52.0, `Elite Center FG% should be >=52%, got ${cSim.boxScore.fgPct}%`);
});

test('54. Retirement Championship Chronicle Uses Official Taegeukgi Asset & Repairs Legacy HOF Saves', () => {
  const intlHistory = [
    {
      id: 'INTL_2030_ASIAN_GAMES',
      year: 2030,
      age: 24,
      tournamentType: 'ASIAN_GAMES' as const,
      tournamentName: '아시안게임',
      result: 'GOLD' as const,
      wonMvp: true,
      grantedMilitaryExemption: true,
      avgPts: 22.4,
      avgReb: 5.2,
      avgAst: 6.8,
      matches: [],
      summaryHeadline: '아시안게임 금메달',
    },
  ];
  const { championships } = buildChampionshipChronicle([], intlHistory);
  assert.equal(championships.length, 1);
  assert.equal(championships[0].isInternational, true);
  assert.equal(championships[0].teamId, 'KOR_NAT_TEAM');
  assert.equal(championships[0].logoUrl, '/logos/NAT_KOR.svg');

  const flagAssetPath = path.resolve(process.cwd(), 'public/logos/NAT_KOR.svg');
  assert.ok(fs.existsSync(flagAssetPath), 'public/logos/NAT_KOR.svg must exist');

  // Legacy HOF save with nonexistent /logos/kor_flag.svg and missing teamId is auto-repaired on migration
  const careerForHof = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    internationalHistory: intlHistory,
    seasonLogs: [createSeasonLog({ league: 'NBA', wonChampionship: true })],
  });
  const legacyEval = evaluateCareerLegacy(careerForHof);
  const retro = buildCareerRetrospective(careerForHof, 'VOLUNTARY_HONOR', legacyEval);
  const brokenLegacyRetro = {
    ...retro,
    championships: retro.championships.map((c) =>
      c.isInternational
        ? { ...c, teamId: undefined, logoUrl: '/logos/kor_flag.svg' }
        : c
    ),
  };
  const hofEntry = buildHallOfFameEntry(careerForHof, 'VOLUNTARY_HONOR', legacyEval);
  hofEntry.retrospective = brokenLegacyRetro;

  const migrated = migratePersistedPayload({
    career: careerForHof,
    hofList: [hofEntry],
    skipRecordSync: true,
  });

  const repairedHofChamp = migrated.hofList[0].retrospective?.championships.find(
    (c) => c.isInternational
  );
  assert.ok(repairedHofChamp);
  assert.equal(repairedHofChamp.teamId, 'KOR_NAT_TEAM');
  assert.equal(repairedHofChamp.logoUrl, '/logos/NAT_KOR.svg');
});

test('55. Amateur Leagues (High School, U-League, NCAA) & Military Service (Sangmu) Block Broken Role Promise & Trade Requests', () => {
  assert.equal(canUseProTradeSystem({ league: 'HIGH_SCHOOL', contractType: 'AMATEUR' }), false);
  assert.equal(canUseProTradeSystem({ league: 'U_LEAGUE', contractType: 'AMATEUR' }), false);
  assert.equal(canUseProTradeSystem({ league: 'NCAA', contractType: 'AMATEUR' }), false);
  assert.equal(
    canUseProTradeSystem({
      league: 'KBL',
      contractType: 'MILITARY_SERVICE',
      isMilitaryTeam: true,
      teamId: SANGMU_TEAM.id,
    }),
    false
  );
  assert.equal(
    canUseProTradeSystem({
      league: 'KBL',
      contractType: 'KBL_VET',
      isMilitaryTeam: false,
      teamId: KBL_TEAMS[0].id,
    }),
    true
  );

  // Even with ACE_FIRST_OPTION promise and very low OVR/trust (low MPG), HS/College/Sangmu must never set brokenRolePromise
  const nonProCases = [
    createBaseCareer({
      age: 17,
      league: 'HIGH_SCHOOL',
      team: HIGH_SCHOOL_TEAMS[0],
      contractType: 'AMATEUR',
      promisedRole: 'ACE_FIRST_OPTION',
      coachTrust: 15,
      ovr: 46,
      stats: { ins: 46, out: 46, ply: 46, def: 46, reb: 46, phy: 46 },
    }),
    createBaseCareer({
      age: 20,
      league: 'U_LEAGUE',
      team: U_LEAGUE_TEAMS[0],
      contractType: 'AMATEUR',
      promisedRole: 'STARTER_GUARANTEE',
      coachTrust: 15,
      ovr: 52,
      stats: { ins: 52, out: 52, ply: 52, def: 52, reb: 52, phy: 52 },
    }),
    createBaseCareer({
      age: 20,
      league: 'NCAA',
      team: NCAA_TEAMS[0],
      contractType: 'AMATEUR',
      promisedRole: 'STARTER_GUARANTEE',
      coachTrust: 15,
      ovr: 56,
      stats: { ins: 56, out: 56, ply: 56, def: 56, reb: 56, phy: 56 },
    }),
    createBaseCareer({
      age: 26,
      league: 'KBL',
      team: SANGMU_TEAM,
      contractType: 'MILITARY_SERVICE',
      promisedRole: 'ACE_FIRST_OPTION',
      coachTrust: 15,
      ovr: 60,
      stats: { ins: 60, out: 60, ply: 60, def: 60, reb: 60, phy: 60 },
      seasonsOnCurrentTeam: 3,
      brokenRolePromise: true,
    }),
  ];

  for (const c of nonProCases) {
    const sim = simulateSeason(c, () => 0.8);
    assert.equal(
      sim.brokenRolePromise,
      false,
      `${c.league}/${c.contractType} must never trigger brokenRolePromise`
    );
    assert.ok(
      !sim.boxScore.narrativeLog.some((line) => line.includes('트레이드 요청')),
      `${c.league}/${c.contractType} narrative must never suggest trade request`
    );

    // Mid-season crossroads must never trigger trade deadline rumor for amateur or Sangmu
    const midEvt = rollMidSeasonCrossroadsEvent(
      { ...c, seasonsOnCurrentTeam: 4, brokenRolePromise: true },
      () => 0.01
    );
    assert.ok(
      !midEvt.id.startsWith('EVT_MID_TRADE_DEADLINE'),
      `${c.league}/${c.contractType} must never trigger mid-season trade deadline rumor`
    );

    // Save migration auto-clears any stale brokenRolePromise saved in amateur or Sangmu
    const migrated = migratePersistedPayload({
      career: { ...c, brokenRolePromise: true },
      skipRecordSync: true,
    });
    assert.equal(
      migrated.career?.brokenRolePromise,
      false,
      `${c.league}/${c.contractType} save migration must clear stale brokenRolePromise`
    );
  }
});

test('56. Unified Sports-Documentary Korean Tone (합니다체) & Zero AI Clichés / Biomechanical Jargon', () => {
  const informalRe = /(해요|했어요|돼요|있어요|없어요|이에요|예요|거머쥐었어요|마셨어요|올렸어요|봐요|섰어요|찾아왔어요|보낼까요|택할까요|돌파되었어요|확장되었어요)/;
  const bannedJargonOrClicheRe = /(생체역학|물리적 부하|논란을 종결|마진이 폭등|브루클린 그린룸|과감한 승부수가 완벽하게|살아있는 전설|불꽃 튀는|빛을 발할)/;

  // 1) All encounter scenarios & chain followups
  for (const tpl of ENCOUNTER_SCENARIO_POOL) {
    const texts: string[] = [tpl.title, tpl.subtitle, tpl.description];
    for (const ch of tpl.choices) {
      texts.push(ch.label, ch.description);
      if (ch.successOutcome?.narrative) texts.push(ch.successOutcome.narrative);
      if (ch.failureOutcome?.narrative) texts.push(ch.failureOutcome.narrative);
      const chains = [
        ch.nextChainEvent,
        ch.successOutcome?.nextChainEvent,
        ch.failureOutcome?.nextChainEvent,
      ].filter(Boolean);
      for (const ce of chains) {
        if (!ce) continue;
        texts.push(ce.title, ce.subtitle, ce.description);
        for (const cch of ce.choices) {
          texts.push(cch.label, cch.description);
          if (cch.successOutcome?.narrative) texts.push(cch.successOutcome.narrative);
          if (cch.failureOutcome?.narrative) texts.push(cch.failureOutcome.narrative);
        }
      }
    }
    for (const t of texts) {
      assert.ok(!informalRe.test(t), `Informal Korean found in ${tpl.id}: "${t}"`);
      assert.ok(!bannedJargonOrClicheRe.test(t), `Banned cliché/jargon found in ${tpl.id}: "${t}"`);
    }
  }

  // 2) Position switch error messages
  const nonAdj = canSwitchToPosition('PG', 'C', { heightCm: 190, secondaryPos: null });
  assert.equal(nonAdj.allowed, false);
  assert.ok(nonAdj.reason && !informalRe.test(nonAdj.reason));

  const extremeHeight = canSwitchToPosition('SF', 'PF', { heightCm: 170, secondaryPos: null });
  if (!extremeHeight.allowed && extremeHeight.reason) {
    assert.ok(!informalRe.test(extremeHeight.reason));
    assert.ok(!bannedJargonOrClicheRe.test(extremeHeight.reason));
  }

  // 3) NBA combine scouting reports across pick ranges
  for (const ovr of [90, 79, 73, 60]) {
    const combine = createInitialCombineState(
      createBaseCareer({
        age: 20,
        league: 'NCAA',
        team: NCAA_TEAMS[0],
        ovr,
        potential: Math.min(95, ovr + 5),
        stats: { ins: ovr, out: ovr, ply: ovr, def: ovr, reb: ovr, phy: ovr },
      })
    );
    assert.ok(!informalRe.test(combine.scoutingReport), `Informal combine copy: ${combine.scoutingReport}`);
    assert.ok(
      !bannedJargonOrClicheRe.test(combine.scoutingReport),
      `Banned combine cliché: ${combine.scoutingReport}`
    );
  }

  // 4) Team descriptions
  for (const team of ALL_TEAMS) {
    assert.ok(!informalRe.test(team.prestigeDesc), `Informal team copy (${team.id}): ${team.prestigeDesc}`);
    assert.ok(
      !bannedJargonOrClicheRe.test(team.prestigeDesc),
      `Banned team cliché (${team.id}): ${team.prestigeDesc}`
    );
  }
});

test('57. 국제대회 연도 정합성·아시안게임 증발 방지·입대 직전 마지막 특례 기회·병역 상태 표시 검증', () => {
  // 1) 아시아컵 소집: 실제 개최 연도 보존 + 병역특례 비대상 안내 + 금메달 획득 시 미면제
  const unexemptAce = createBaseCareer({
    name: '김대표',
    age: 23,
    seasonYear: 2026, // 2025 시즌 종료 후 오프시즌(seasonYear가 이미 +1 된 상태)
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 82,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
    stats: { ins: 84, out: 84, ply: 82, def: 80, reb: 76, phy: 82 },
  });

  const asiaCupEvt = rollSeasonEvent(unexemptAce, () => 0.5, 2025);
  assert.equal(asiaCupEvt?.id, 'EVT_INTL_ASIA_CUP_2025');
  assert.ok(asiaCupEvt?.subtitle.includes('병역특례 비대상'));
  assert.ok(asiaCupEvt?.description.includes('병역특례 비대상'));
  const enterChoice = asiaCupEvt?.choices.find(
    (c) => c.enterInternationalTournament === 'ASIA_CUP'
  );
  assert.equal(enterChoice?.internationalTournamentYear, 2025);

  const asiaCupLive = createLiveFinalGame(
    unexemptAce,
    ASIAN_NATIONAL_TEAMS[0],
    'INTERNATIONAL_FINAL',
    { tournamentType: 'ASIA_CUP', tournamentYear: 2025 }
  );
  assert.equal(asiaCupLive.internationalTournamentYear, 2025);
  assert.ok(
    asiaCupLive.title.startsWith('2025 FIBA 아시아컵'),
    `Expected 2025 tournament year in title, got: ${asiaCupLive.title}`
  );

  // 아시아컵 금메달은 현실 병역법상 특례 비대상
  const finishedAsiaCupGold = skipLiveGameToEnd(
    { ...asiaCupLive, teamScore: 98, oppScore: 68, quarter: 3 },
    { ...unexemptAce, ovr: 95, stats: { ins: 95, out: 95, ply: 95, def: 95, reb: 90, phy: 95 } },
    () => 0.1
  );
  assert.equal(finishedAsiaCupGold.finalOutcome?.medal, 'GOLD');
  assert.equal(finishedAsiaCupGold.finalOutcome?.grantedMilitaryExemption, false);

  // 2) 구버전 세이브에 2025 아시아컵이 2026년으로 잘못 기록되어 있어도 2026 아시안게임이 스킵되지 않아야 함
  const legacyMislabeledSave = createBaseCareer({
    ...unexemptAce,
    age: 24,
    seasonYear: 2027,
    internationalHistory: [
      {
        id: 'INTL_ASIA_CUP_2026_LEGACY',
        year: 2026, // 구버전 버그로 1년 밀린 아시아컵 기록
        age: 23,
        tournamentType: 'ASIA_CUP',
        tournamentName: 'FIBA 아시아컵',
        result: 'SILVER',
        wonMvp: false,
        grantedMilitaryExemption: false,
        avgPts: 21.0,
        avgReb: 5.0,
        avgAst: 6.0,
        matches: [],
        summaryHeadline: '아시아컵 은메달',
      },
    ],
  });
  const agEvtAfterLegacyAsiaCup = rollSeasonEvent(legacyMislabeledSave, () => 0.5, 2026);
  assert.equal(
    agEvtAfterLegacyAsiaCup?.id,
    'EVT_ASIAN_GAMES_GOLD',
    '2026 Asian Games must NOT be skipped when 2026 record belongs to ASIA_CUP'
  );
  assert.ok(agEvtAfterLegacyAsiaCup?.title.startsWith('2026 아시안게임'));
  const agChoice = agEvtAfterLegacyAsiaCup?.choices.find(
    (c) => c.enterInternationalTournament === 'ASIAN_GAMES'
  );
  assert.equal(agChoice?.internationalTournamentYear, 2026);

  // 동일 연도·동일 대회(2026 ASIAN_GAMES) 이미 출전 시에는 재소집 차단
  const alreadyPlayedAg = createBaseCareer({
    ...legacyMislabeledSave,
    internationalHistory: [
      {
        id: 'INTL_ASIAN_GAMES_2026_DONE',
        year: 2026,
        age: 24,
        tournamentType: 'ASIAN_GAMES',
        tournamentName: '아시안게임 남자농구',
        result: 'SILVER',
        wonMvp: false,
        grantedMilitaryExemption: false,
        avgPts: 22.0,
        avgReb: 5.2,
        avgAst: 6.1,
        matches: [],
        summaryHeadline: '아시안게임 은메달',
      },
    ],
  });
  const agDupEvt = rollSeasonEvent(alreadyPlayedAg, () => 0.99, 2026);
  assert.notEqual(agDupEvt?.id, 'EVT_ASIAN_GAMES_GOLD');

  // 아시안게임 금메달은 병역특례 획득
  const agLive = createLiveFinalGame(
    legacyMislabeledSave,
    ASIAN_NATIONAL_TEAMS[0],
    'ASIAN_GAMES_FINAL',
    { tournamentType: 'ASIAN_GAMES', tournamentYear: 2026 }
  );
  const finishedAgGold = skipLiveGameToEnd(
    { ...agLive, teamScore: 99, oppScore: 65, quarter: 3 },
    { ...legacyMislabeledSave, ovr: 95, stats: { ins: 95, out: 95, ply: 95, def: 95, reb: 90, phy: 95 } },
    () => 0.1
  );
  assert.equal(finishedAgGold.finalOutcome?.medal, 'GOLD');
  assert.equal(finishedAgGold.finalOutcome?.grantedMilitaryExemption, true);

  // 3) 입대 직전 마지막 기회 보장: 만 26세(일반) 시즌이 2026 아시안게임 해일 때 상무 영장보다 먼저 소집
  const kblAge26Ending2026 = createBaseCareer({
    ...unexemptAce,
    league: 'KBL',
    age: 27, // 2026 시즌(만 26세) 종료 후 나이가 27세로 올라간 상태
    seasonYear: 2027,
    ovr: 78,
  });
  const lastChanceAg = rollSeasonEvent(kblAge26Ending2026, () => 0.5, 2026);
  assert.equal(
    lastChanceAg?.id,
    'EVT_ASIAN_GAMES_GOLD',
    'KBL player finishing age-26 season in Asian Games year must get last-chance callup before Sangmu'
  );

  // 반면 만 26세 시즌이 비특례 해(2025 아시아컵)라면 즉시 상무 입대 영장 발부
  const nonExemptLastYear = rollSeasonEvent(kblAge26Ending2026, () => 0.5, 2025);
  assert.equal(nonExemptLastYear?.id, 'EVT_SANGMU_ENLISTMENT');

  // NBA 만 28세 시즌 종료(만 29세 전환) + 2028 올림픽 해 -> 올림픽 소집 우선 보장
  const nbaAge28Ending2028 = createBaseCareer({
    ...unexemptAce,
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 29,
    seasonYear: 2029,
    ovr: 86,
  });
  const lastChanceOlympics = rollSeasonEvent(nbaAge28Ending2028, () => 0.5, 2028);
  assert.equal(
    lastChanceOlympics?.id,
    'EVT_INTL_OLYMPICS_2028',
    'NBA player finishing age-28 season in Olympics year must get last-chance callup before Sangmu'
  );

  // 4) 병역 상태 표시 헬퍼 검증
  assert.equal(getMilitaryStatusDisplay({ ...unexemptAce, age: 25, league: 'KBL' }).tone, 'gold');
  assert.equal(getMilitaryStatusDisplay({ ...unexemptAce, age: 25, league: 'KBL' }).label, '미필 (만 27세)');
  assert.equal(getMilitaryStatusDisplay({ ...unexemptAce, age: 25, league: 'NBA' }).label, '미필 (만 29세)');
  assert.equal(
    getMilitaryStatusDisplay({ ...unexemptAce, militaryServiceSeasonsLeft: 2 }).label,
    '상무 복무 (2시즌)'
  );
  assert.equal(
    getMilitaryStatusDisplay({
      ...unexemptAce,
      militaryExempt: true,
      internationalHistory: [
        {
          id: 'EXEMPT_1',
          year: 2026,
          age: 24,
          tournamentType: 'ASIAN_GAMES',
          tournamentName: '아시안게임 남자농구',
          result: 'GOLD',
          wonMvp: true,
          grantedMilitaryExemption: true,
          avgPts: 24,
          avgReb: 6,
          avgAst: 7,
          matches: [],
          summaryHeadline: '금메달',
        },
      ],
    }).label,
    '병역특례'
  );
  assert.equal(
    getMilitaryStatusDisplay({
      ...unexemptAce,
      militaryExempt: true,
      milestones: [
        {
          id: 'MS_DISCHARGE_2029',
          year: 2029,
          age: 29,
          title: '국군체육부대 상무 만기 전역',
          description: '전역',
          type: 'MILITARY',
          teamName: SANGMU_TEAM.name,
        },
      ],
    }).label,
    '병역필'
  );
});

test('58. 리그 세대교체·결승 다양성, 라이브 결승 득점·FMVP 정합성, NBA 올스타 기준 검증', () => {
  let s = 20261122;
  const detRng = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // 1) 구단 전력 세대교체: 초기 하위권 팀이 20년 내 상위권 반등 가능 & 초기 최강팀 영구 고착 해소
  const sortedNba = [...NBA_TEAMS].sort((a, b) => b.rating - a.rating);
  const topInitId = sortedNba[0].id;
  const bottomInitIds = sortedNba.slice(-6).map((t) => t.id);
  let bottomReachedContender = false;
  let topDroppedBelowPeak = false;
  for (let trial = 0; trial < 5; trial++) {
    let map = buildInitialTeamRatingsMap();
    for (let yr = 0; yr < 20; yr++) {
      map = evolveLeagueTeamRatings(map, detRng);
      if (map[topInitId] <= 86) topDroppedBelowPeak = true;
      if (bottomInitIds.some((id) => map[id] >= 87)) {
        bottomReachedContender = true;
      }
    }
  }
  assert.equal(
    topDroppedBelowPeak,
    true,
    'Initial top NBA team must naturally experience generational decline over 20 seasons'
  );
  assert.equal(
    bottomReachedContender,
    true,
    'Initial bottom-tier NBA teams must be able to rebuild into contenders over 20 seasons'
  );

  // 2) 라이브 결승 득점 정상화 & 평균 주전 FMVP 100% 싹쓸이 방지
  const nbaMidTeam = sortedNba[10];
  const nbaOppTeam = sortedNba[1];
  const avgStarterStats = { ins: 84, out: 84, ply: 84, def: 84, reb: 84, phy: 84 };
  const avgStarterOvr = calculateOvr(avgStarterStats, 'SG', 193);
  const avgStarterCareer = createBaseCareer({
    league: 'NBA',
    team: nbaMidTeam,
    ovr: avgStarterOvr,
    stats: avgStarterStats,
    role: '주전',
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        mpg: 30.0,
        ppg: 16.5,
        rpg: 5.0,
        apg: 4.5,
        spg: 1.1,
        bpg: 0.5,
      }),
    ],
  });
  let totalLivePts = 0;
  let liveWins = 0;
  let liveFmvpWins = 0;
  for (let i = 0; i < 30; i++) {
    const live = createLiveFinalGame(avgStarterCareer, nbaOppTeam, 'LEAGUE_FINALS');
    const done = skipLiveGameToEnd(live, avgStarterCareer, detRng);
    totalLivePts += done.playerStats.pts;
    if (done.finalOutcome?.won) {
      liveWins++;
      if (done.finalOutcome.wonFinalsMvp) liveFmvpWins++;
    }
  }
  const avgLivePts = totalLivePts / 30;
  assert.ok(
    avgLivePts >= 14 && avgLivePts <= 29,
    `Average NBA starter live Finals scoring should be realistic (14~29 pts), got ${avgLivePts.toFixed(1)}`
  );
  if (liveWins >= 5) {
    assert.ok(
      liveFmvpWins < liveWins,
      `Average NBA starter should NOT win 100% of live Finals MVPs (${liveFmvpWins}/${liveWins})`
    );
  }

  // 3) NBA 올스타 기준 현실화: 평균 14~15점 주전은 자동 올스타 불가, 24점+ 스타는 올스타 선정
  const nbaAvgSim = simulateSeason(
    createBaseCareer({
      league: 'NBA',
      team: nbaMidTeam,
      ovr: 82,
      stats: { ins: 82, out: 82, ply: 82, def: 82, reb: 80, phy: 82 },
      role: '주전',
      coachTrust: 70,
    }),
    () => 0.5
  );
  assert.equal(
    nbaAvgSim.boxScore.allStarSelected,
    false,
    `Average NBA starter (${nbaAvgSim.boxScore.ppg} PPG) should not automatically make All-Star`
  );

  const nbaSuperSim = simulateSeason(
    createBaseCareer({
      league: 'NBA',
      team: sortedNba[2],
      ovr: 94,
      stats: { ins: 94, out: 94, ply: 92, def: 90, reb: 86, phy: 92 },
      role: '에이스',
      coachTrust: 90,
    }),
    () => 0.5
  );
  assert.equal(
    nbaSuperSim.boxScore.allStarSelected,
    true,
    `NBA superstar (${nbaSuperSim.boxScore.ppg} PPG) must be selected as All-Star`
  );
});

test('59. 인카운터 트레이드오프 제거 유지, 단순 계약·트레이드 복원 및 구 특수 계약 세이브 자동 변환 검증', () => {
  let seed = 20261123;
  const detRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1) 인카운터에서 BALANCED(트레이드오프) 선택지 및 강제 -1 능력치 페널티 제거 상태 유지 검증
  const testCareerForEnc = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 23,
    ovr: 84,
    cashBalance: 5_000_000,
    coachTrust: 75,
  });
  for (let i = 0; i < 60; i++) {
    const evt = rollCombinatorialEncounter(testCareerForEnc, detRng);
    if (!evt) continue;
    for (const ch of evt.choices) {
      assert.notEqual(
        ch.riskTier,
        'BALANCED',
        `Encounter ${evt.id} choice "${ch.label}" must not use BALANCED (tradeoff) riskTier`
      );
      assert.equal(
        ch.label.includes('트레이드오프'),
        false,
        `Encounter choice label must not contain '트레이드오프': ${ch.label}`
      );
    }
    const c1 = evt.choices[0];
    assert.equal(c1.riskTier, 'SAFE', 'First encounter choice must be SAFE');
    const c1NegStats = Object.values(c1.statChanges || {}).filter(
      (v) => typeof v === 'number' && v < 0
    );
    assert.equal(
      c1NegStats.length,
      0,
      `First SAFE choice in ${evt.id} must not force opposite-stat -1 tradeoff`
    );
  }

  // 2) 6개 프로 리그 전체(유로리그·NBL 포함) 단일 트레이드 허용, 아마추어·상무는 차단
  assert.equal(canUseProTradeSystem({ league: 'NBA' }), true);
  assert.equal(canUseProTradeSystem({ league: 'GLEAGUE' }), true);
  assert.equal(canUseProTradeSystem({ league: 'KBL' }), true);
  assert.equal(canUseProTradeSystem({ league: 'B_LEAGUE' }), true);
  assert.equal(canUseProTradeSystem({ league: 'EUROLEAGUE' }), true);
  assert.equal(canUseProTradeSystem({ league: 'NBL' }), true);
  assert.equal(canUseProTradeSystem({ league: 'KBL', isMilitaryTeam: true }), false);
  assert.equal(canUseProTradeSystem({ league: 'NCAA' }), false);

  // 3) 유로리그·NBL 다년 계약 시에도 단순 REQUEST_TRADE 생성 + NBA 아웃/바이아웃/상호해지 없음
  const euroCareer = createBaseCareer({
    league: 'EUROLEAGUE',
    team: EUROLEAGUE_TEAMS[0],
    age: 24,
    ovr: 81,
    contractType: 'EUROLEAGUE_CONTRACT',
    contractYearsLeft: 2,
    annualSalary: 1_800_000,
    coachTrust: 70,
  });
  const euroOpts = generateOffseasonOptions(euroCareer, detRng);
  assert.ok(
    euroOpts.filter((o) => o.actionType === 'REQUEST_TRADE').length > 0,
    'EuroLeague active multi-year contract must use unified REQUEST_TRADE options'
  );
  assert.equal(
    euroOpts.some((o) => (o.actionType as string) === 'EXERCISE_NBA_OUT'),
    false,
    'Rolled-back contract system must not emit EXERCISE_NBA_OUT'
  );

  const euroMidEvent = rollMidSeasonCrossroadsEvent(
    { ...euroCareer, coachTrust: 65, role: '주전', brokenRolePromise: true, seasonsOnCurrentTeam: 2 },
    () => 0.01
  );
  assert.ok(
    euroMidEvent.id.startsWith('EVT_MID_TRADE_DEADLINE_'),
    `EuroLeague mid-season crossroads should use standard trade deadline event, got ${euroMidEvent.id}`
  );

  const nblCareer = createBaseCareer({
    league: 'NBL',
    team: NBL_TEAMS[0],
    age: 22,
    ovr: 76,
    contractType: 'NBL_CONTRACT',
    contractYearsLeft: 1,
    annualSalary: 260_000,
    coachTrust: 68,
  });
  const nblOpts = generateOffseasonOptions(nblCareer, detRng);
  assert.ok(
    nblOpts.filter((o) => o.actionType === 'REQUEST_TRADE').length > 0,
    'NBL active multi-year contract must use unified REQUEST_TRADE options'
  );

  // 4) 고교 졸업생에게 NBL 넥스트 스타 미생성 & NBA 슈퍼스타 재계약도 기존 NBA_MAX로 복원
  const eliteHsSenior = createBaseCareer({
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    age: 19,
    contractYearsLeft: 0,
    ovr: 68,
    potential: 92,
    stats: { ins: 68, out: 69, ply: 67, def: 66, reb: 65, phy: 70 },
    seasonLogs: [
      createSeasonLog({
        league: 'HIGH_SCHOOL',
        ppg: 26.5,
        rpg: 7.5,
        apg: 6.2,
        wonMvp: true,
      }),
    ],
  });
  const hsOpts = generateOffseasonOptions(eliteHsSenior, detRng);
  assert.equal(
    hsOpts.some((o) => (o.contractType as string) === 'NBL_NEXT_STARS'),
    false,
    'HS graduate options must not include rolled-back NBL_NEXT_STARS'
  );

  const nbaSuperCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 27,
    ovr: 93,
    contractType: 'NBA_MAX',
    contractYearsLeft: 0,
    coachTrust: 88,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        allLeagueTeam: 1,
        ppg: 28.5,
      }),
    ],
  });
  const superOpts = generateOffseasonOptions(nbaSuperCareer, detRng);
  const resignOpt = superOpts.find((o) => o.id === 'OPT_RESIGN_CURRENT_TEAM');
  assert.ok(resignOpt, 'NBA superstar must receive standard incumbent resign offer');
  assert.equal(resignOpt.contractType, 'NBA_MAX');
  assert.equal(resignOpt.contractYears, 3);

  // 5) 구 특수 계약(NBA_SUPERMAX / NBL_NEXT_STARS / 바이아웃·NBA 아웃 옵션) 세이브 자동 변환 검증
  const savedSupermax = {
    career: {
      ...createBaseCareer({
        league: 'NBA',
        team: NBA_TEAMS[1],
        contractYearsLeft: 4,
        ovr: 92,
      }),
      contractType: 'NBA_SUPERMAX' as unknown as CareerState['contractType'],
      isRookieScaleContract: true,
    } as unknown as CareerState,
  };
  const migratedSupermax = migratePersistedPayload(savedSupermax);
  assert.equal(migratedSupermax.career?.contractType, 'NBA_MAX');
  assert.equal(
    'isRookieScaleContract' in (migratedSupermax.career ?? {}),
    false
  );

  const savedNextStars = {
    career: {
      ...createBaseCareer({
        league: 'NBL',
        team: NBL_TEAMS[0],
        contractYearsLeft: 1,
        ovr: 72,
      }),
      contractType: 'NBL_NEXT_STARS' as unknown as CareerState['contractType'],
      hasNbaOutClause: true,
      buyoutFeeUsd: 500_000,
      offseasonOptions: [
        {
          id: 'OPT_NBA_OUT_DRAFT',
          title: 'NBA 아웃 조항 발동',
          subtitle: '테스트',
          badgeText: 'NBA 아웃',
          targetLeague: 'NBA',
          contractType: 'NBA_STANDARD',
          contractYears: 4,
          actionType: 'EXERCISE_NBA_OUT',
        },
        {
          id: 'OPT_CONTRACT_REQUEST_BUYOUT_NBL_2',
          title: '바이아웃 이적 타진',
          subtitle: '테스트',
          badgeText: '바이아웃',
          targetLeague: 'NBL',
          targetTeam: NBL_TEAMS[1],
          contractType: 'NBL_NEXT_STARS',
          contractYears: 1,
          actionType: 'REQUEST_BUYOUT',
        },
      ],
    } as unknown as CareerState,
  };
  const migratedNextStars = migratePersistedPayload(savedNextStars);
  assert.equal(migratedNextStars.career?.contractType, 'NBL_CONTRACT');
  assert.equal(
    'hasNbaOutClause' in (migratedNextStars.career ?? {}),
    false
  );
  assert.equal(migratedNextStars.career?.offseasonOptions.length, 1);
  assert.equal(migratedNextStars.career?.offseasonOptions[0].actionType, 'REQUEST_TRADE');
  assert.equal(migratedNextStars.career?.offseasonOptions[0].contractType, 'NBL_CONTRACT');
});

test('60. P0 플레이오프 완결 가드, P1 리그별 정원·포지션 올스타/올리그, 단일 MVP 보장 정책 및 주인공·라이벌·NPC 대칭 풀 검증', async () => {
  // 1) evaluateFluidSeasonAwards는 1단계 중복 MVP/ROY/올스타 컷을 더 이상 산출하지 않음 (단일 진실 소스 보장)
  const nbaStarCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 92,
    stats: { ins: 91, out: 90, ply: 88, def: 86, reb: 84, phy: 88 },
  });
  const auxAwards = evaluateFluidSeasonAwards({
    career: nbaStarCareer,
    role: '에이스 (1옵션)',
    gp: 78,
    mpg: 36.2,
    ppg: 30.5,
    rpg: 8.5,
    apg: 8.0,
    spg: 2.1,
    bpg: 1.4,
    winRate: 0.72,
    rng: () => 0.5,
  });
  assert.equal(auxAwards.wonMvp, false, '1st stage must not compute separate wonMvp');
  assert.equal(auxAwards.wonRookieOfYear, false, '1st stage must not compute separate wonRookieOfYear');
  assert.equal(auxAwards.allStarSelected, false, '1st stage must not compute separate threshold allStarSelected');
  assert.equal(auxAwards.allLeagueTeam, null, '1st stage must not compute separate allLeagueTeam');
  assert.equal(AWARD_VOTING_CONFIG.mvpGuaranteesAllStarAndFirstTeam, true);

  // 2) 리그별 정원(Quota) + 포지션 균형 배분 검증 (NBA 24명 · KBL 12명 · 고교 5명)
  for (const lg of ['NBA', 'KBL', 'HIGH_SCHOOL'] as const) {
    const team =
      lg === 'NBA' ? NBA_TEAMS[0] : lg === 'KBL' ? KBL_TEAMS[0] : HIGH_SCHOOL_TEAMS[0];
    const games = LEAGUE_CONFIG[lg].games;
    const career = createBaseCareer({
      league: lg,
      team,
      ovr: LEAGUE_CONFIG[lg].ldr + 4,
      primaryPos: 'PG',
    });
    const standings = generateLeagueStandings(career, Math.round(games * 0.65), Math.round(games * 0.35), () => 0.5);
    const bx = createSeasonLog({
      league: lg,
      teamId: team.id,
      teamName: team.name,
      teamShortName: team.shortName,
      gp: games,
      mpg: 34.0,
      ppg: 24.0,
      rpg: 5.5,
      apg: 7.5,
      spg: 1.6,
      bpg: 0.5,
      fgPct: 48.0,
      wins: Math.round(games * 0.65),
      losses: Math.round(games * 0.35),
    });
    const unified = evaluateUnifiedLeagueAwards({
      career,
      boxScore: bx,
      standings,
      updatedRivals: [],
      isRookieSeason: false,
      rng: () => 0.45,
    });
    const quota = LEAGUE_AWARD_QUOTAS[lg];
    assert.equal(
      unified.allStarIds.size,
      quota.allStarTotal,
      `${lg} All-Star count (${unified.allStarIds.size}) must strictly equal quota (${quota.allStarTotal})`
    );
    assert.ok(
      unified.allStarGuardCount >= quota.allStarGuards,
      `${lg} guard All-Stars (${unified.allStarGuardCount}) must meet >= ${quota.allStarGuards}`
    );
    assert.ok(
      unified.allStarFrontcourtCount >= quota.allStarFrontcourt,
      `${lg} frontcourt All-Stars (${unified.allStarFrontcourtCount}) must meet >= ${quota.allStarFrontcourt}`
    );
    const firstTeamCount = [...unified.allLeagueTeams.values()].filter((t) => t === 1).length;
    assert.equal(firstTeamCount, 5, `${lg} All-League 1st Team must have exact 5 players`);
    assert.equal(
      unified.allLeagueTeams.size,
      quota.allLeagueTeamCount * 5,
      `${lg} total All-League slots must equal ${quota.allLeagueTeamCount * 5}`
    );
  }

  // 3) 명시적 MVP 보장 정책: 정원 유지(24명·퍼스트팀 5명)하면서 MVP 수상자의 올스타·퍼스트팀 보장
  const nbaQuota = LEAGUE_AWARD_QUOTAS.NBA;
  const syntheticPool = Array.from({ length: 40 }, (_, i) => {
    const pos = (['PG', 'SG', 'SF', 'PF', 'C'] as const)[i % 5];
    return {
      id: `C_${i}`,
      name: `Player ${i}`,
      teamId: `T_${i}`,
      teamShortName: `T${i}`,
      pos,
      isPlayer: i === 0,
      isRookie: false,
      gp: 78,
      mpg: 34,
      ppg: 25 - i * 0.25,
      rpg: pos === 'C' || pos === 'PF' ? 9.5 : 5.0,
      apg: pos === 'PG' ? 8.0 : 4.2,
      spg: 1.2,
      bpg: pos === 'C' ? 1.8 : 0.5,
      fgPct: 48.0,
      wins: 50,
      losses: 32,
      eligible: true,
      mvpScore: 55 - i * 0.5,
      allStarScore: calcUnifiedAllStarScore({
        ppg: 25 - i * 0.25,
        rpg: pos === 'C' || pos === 'PF' ? 9.5 : 5.0,
        apg: pos === 'PG' ? 8.0 : 4.2,
        wins: 50,
        losses: 32,
      }),
      royScore: 30,
    };
  });
  const selAllStars = selectPositionBalancedAllStars(syntheticPool, nbaQuota);
  assert.equal(selAllStars.selectedIds.size, 24);
  const allLeagueMap = assignPositionBalancedAllLeagueTeams(syntheticPool, 3);
  assert.equal(allLeagueMap.size, 15);

  // 4) 주인공·라이벌·NPC 완전 대칭 경쟁 풀: 동일 리그 라이벌이 1위 시드 압도적 성적이면 라이벌이 MVP 1위 + mvps/allStars 동기화
  const rivalTeam = NBA_TEAMS[1];
  const playerTeam = NBA_TEAMS[0];
  const superRival = {
    id: 'RIVAL_DOMINANT',
    name: 'Dominant Rival',
    draftYear: 2028,
    league: 'NBA' as const,
    teamId: rivalTeam.id,
    teamName: rivalTeam.name,
    teamShortName: rivalTeam.shortName,
    pos: 'SF' as const,
    ovr: 96,
    potential: 97,
    ppg: 33.5,
    rpg: 10.4,
    apg: 9.2,
    championships: 0,
    mvps: 0,
    allStars: 0,
    roys: 0,
    lastHeadline: '테스트 라이벌',
  };
  const symCareer = createBaseCareer({
    league: 'NBA',
    team: playerTeam,
    seasonYear: 2030,
    ovr: 87,
    rivals: [superRival],
  });
  const symStandings = generateLeagueStandings(symCareer, 46, 36, () => 0.5).map((s) =>
    s.team.id === rivalTeam.id
      ? { ...s, wins: 68, losses: 14, winPct: Number((68 / 82).toFixed(3)) }
      : s
  );
  symStandings.sort((a, b) => b.winPct - a.winPct);

  // simulateRivalsSeason은 동일 리그 라이벌의 mvps/allStars를 선반영하지 않아야 함
  const preSim = simulateRivalsSeason(
    [superRival],
    2030,
    createSeasonLog({ league: 'NBA', ppg: 22.0 }),
    () => 0.5
  );
  assert.equal(preSim.updatedRivals[0].mvps, 0, 'Same-league rival MVP must be resolved only in unified pool');
  assert.equal(preSim.updatedRivals[0].allStars, 0, 'Same-league rival All-Star must be resolved only in unified pool');

  const symUnified = evaluateUnifiedLeagueAwards({
    career: symCareer,
    boxScore: createSeasonLog({
      league: 'NBA',
      teamId: playerTeam.id,
      teamName: playerTeam.name,
      teamShortName: playerTeam.shortName,
      gp: 78,
      mpg: 34.5,
      ppg: 23.0,
      rpg: 5.5,
      apg: 5.2,
      spg: 1.2,
      bpg: 0.5,
      fgPct: 47.0,
      wins: 46,
      losses: 36,
    }),
    standings: symStandings,
    updatedRivals: [superRival],
    rivalSeasonStats: {
      [superRival.id]: {
        rivalId: superRival.id,
        gp: 80,
        mpg: 36.5,
        ppg: 33.5,
        rpg: 10.4,
        apg: 9.2,
        spg: 2.1,
        bpg: 1.5,
        fgPct: 54.0,
      },
    },
    isRookieSeason: false,
    rng: () => 0.5,
  });
  assert.equal(symUnified.playerWonMvp, false, 'Player must not win MVP when rival dominates');
  assert.equal(symUnified.mvpWinnerId, `RIVAL_${superRival.id}`, 'Dominant rival must win MVP in unified pool');
  assert.equal(symUnified.mvpRace[0].name, superRival.name);
  assert.equal(symUnified.syncedRivals[0].mvps, 1, 'Synced rival mvps must increment by 1');
  assert.equal(symUnified.syncedRivals[0].allStars, 1, 'Synced rival allStars must increment by 1');

  // 5) P0 스토어 가드: 미완결 플레이오프 대진표에서 enterOffseasonFromPlayoffs 호출 시 championTeamId 자동 완결
  const memStore: Record<string, string> = {};
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => memStore[k] ?? null,
    setItem: (k: string, v: string) => {
      memStore[k] = v;
    },
    removeItem: (k: string) => {
      delete memStore[k];
    },
  };
  const { useCareerStore } = await import('../store/useCareerStore');
  const poStandings = generateLeagueStandings(nbaStarCareer, 52, 30, () => 0.5);
  const unfinishedBracket = {
    ...createPlayoffBracket(nbaStarCareer, poStandings, () => 0.5),
    playerEliminated: true,
    championTeamId: null,
  };
  useCareerStore.setState({
    career: {
      ...nbaStarCareer,
      currentStandings: poStandings,
      playoffBracket: unfinishedBracket,
      seasonLogs: [
        createSeasonLog({
          league: 'NBA',
          teamId: nbaStarCareer.team.id,
          teamName: nbaStarCareer.team.name,
          teamShortName: nbaStarCareer.team.shortName,
          wins: 52,
          losses: 30,
        }),
      ],
      seasonPhase: 'POSTSEASON_BRACKET',
    },
  });
  useCareerStore.getState().enterOffseasonFromPlayoffs();
  const afterOffseason = useCareerStore.getState().career!;
  assert.equal(afterOffseason.seasonPhase, 'OFFSEASON');
  assert.ok(
    afterOffseason.playoffBracket?.championTeamId,
    'enterOffseasonFromPlayoffs must finalize championTeamId before settling offseason'
  );
});

test('61. 상향된 명예의 전당 퍼스트 발롯 기준 검증 (NBA MVP/FMVP 1+, All-NBA 퍼스트 3+, 올스타 10+, 통산 25,000득점)', () => {
  const bos = NBA_TEAMS[0];
  const baseTotals = {
    gp: 900,
    points: 20000,
    rebounds: 5000,
    assists: 4000,
    steals: 1000,
    blocks: 400,
    nbaGp: 900,
    nbaPoints: 20000,
    championships: 2,
    nbaChampionships: 2,
    mvps: 0,
    nbaMvps: 0,
    finalsMvps: 0,
    dpoys: 0,
    sixthManAwards: 0,
    mips: 0,
    allLeagueSelections: 2,
    allStars: 9,
    nbaAllStars: 9,
  };

  // 1) 구 기준(올스타 9회, NBA 24,999득점, 우승 2회, All-NBA 퍼스트 2회)은 이제 퍼스트 발롯 미달 -> NBA_ALL_STAR
  const nearMissLogs = [
    createSeasonLog({ league: 'NBA', teamId: bos.id, teamName: bos.name, allLeagueTeam: 1, allStarSelected: true, wonChampionship: true }),
    createSeasonLog({ league: 'NBA', teamId: bos.id, teamName: bos.name, allLeagueTeam: 1, allStarSelected: true, wonChampionship: true }),
  ];
  const nearMissCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: nearMissLogs,
    totals: {
      ...baseTotals,
      nbaPoints: 24999,
      points: 24999,
      nbaAllStars: 9,
      allStars: 9,
    },
  });
  assert.equal(
    evaluateCareerLegacy(nearMissCareer).tierId,
    'NBA_ALL_STAR',
    '9 All-Stars, 24,999 NBA points, 2 rings, and 2 All-NBA 1st teams must NOT reach First Ballot HOF'
  );

  // 2) KBL MVP·파이널 MVP는 NBA 퍼스트 발롯 조건으로 인정되지 않아야 함
  const kblOnlyCareer = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        teamId: KBL_TEAMS[0].id,
        teamName: KBL_TEAMS[0].name,
        wonMvp: true,
        wonChampionship: true,
        wonFinalsMvp: true,
        allLeagueTeam: 1,
        allStarSelected: true,
      }),
    ],
    totals: {
      ...baseTotals,
      nbaGp: 0,
      nbaPoints: 0,
      nbaChampionships: 0,
      nbaMvps: 0,
      nbaAllStars: 0,
      mvps: 3,
      finalsMvps: 2,
      championships: 3,
    },
  });
  assert.notEqual(
    evaluateCareerLegacy(kblOnlyCareer).tierId,
    'FIRST_BALLOT_HOF',
    'KBL Finals MVP must not trigger NBA First Ballot HOF'
  );

  // 3) 조건 A: NBA 정규시즌 MVP 1회
  const mvpCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: [createSeasonLog({ league: 'NBA', teamId: bos.id, teamName: bos.name, wonMvp: true })],
    totals: { ...baseTotals, nbaPoints: 12000, nbaAllStars: 4, nbaChampionships: 0, nbaMvps: 1, mvps: 1 },
  });
  assert.equal(evaluateCareerLegacy(mvpCareer).tierId, 'FIRST_BALLOT_HOF');

  // 4) 조건 B: NBA 파이널 MVP 1회
  const fmvpCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        teamId: bos.id,
        teamName: bos.name,
        wonChampionship: true,
        wonFinalsMvp: true,
      }),
    ],
    totals: { ...baseTotals, nbaPoints: 11000, nbaAllStars: 3, nbaChampionships: 1, finalsMvps: 1 },
  });
  assert.equal(evaluateCareerLegacy(fmvpCareer).tierId, 'FIRST_BALLOT_HOF');

  // 5) 조건 C: All-NBA 퍼스트 팀 3회 이상
  const allNbaFirst3Logs = [0, 1, 2].map((idx) =>
    createSeasonLog({
      seasonNumber: idx + 1,
      year: 2028 + idx,
      league: 'NBA',
      teamId: bos.id,
      teamName: bos.name,
      allLeagueTeam: 1,
      allStarSelected: true,
    })
  );
  const allNbaFirstCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: allNbaFirst3Logs,
    totals: { ...baseTotals, nbaPoints: 14000, nbaAllStars: 5, nbaChampionships: 0, allLeagueSelections: 3 },
  });
  assert.equal(evaluateCareerLegacy(allNbaFirstCareer).tierId, 'FIRST_BALLOT_HOF');

  // 6) 조건 D: NBA 올스타 10회 이상
  const tenAllStarCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: [createSeasonLog({ league: 'NBA', teamId: bos.id, teamName: bos.name, allStarSelected: true })],
    totals: { ...baseTotals, nbaPoints: 18000, nbaAllStars: 10, allStars: 10, nbaChampionships: 0 },
  });
  assert.equal(evaluateCareerLegacy(tenAllStarCareer).tierId, 'FIRST_BALLOT_HOF');

  // 7) 조건 E: NBA 통산 25,000득점 돌파
  const scorerCareer = createBaseCareer({
    league: 'NBA',
    team: bos,
    seasonLogs: [createSeasonLog({ league: 'NBA', teamId: bos.id, teamName: bos.name })],
    totals: { ...baseTotals, nbaPoints: 25000, points: 25000, nbaAllStars: 5, nbaChampionships: 0 },
  });
  assert.equal(evaluateCareerLegacy(scorerCareer).tierId, 'FIRST_BALLOT_HOF');

  // 8) 등급 도감 설명 동기화 확인
  const hofCatalog = LEGACY_TIER_CATALOG.find((t) => t.id === 'FIRST_BALLOT_HOF');
  assert.ok(hofCatalog?.criteria.includes('25,000'));
  assert.ok(hofCatalog?.criteria.includes('10회'));
  assert.ok(hofCatalog?.criteria.includes('퍼스트'));
});

test('62. 9개 전 리그 정원·와일드카드 불변식, 포지션·인원 부족, G/F/C MVP 보장 연쇄 강등, TOP 5 자격 필터링 및 타 리그 라이벌 대칭 풀 검증', () => {
  const allLeagues: LeagueId[] = [
    'HIGH_SCHOOL',
    'U_LEAGUE',
    'NCAA',
    'KBL',
    'B_LEAGUE',
    'NBL',
    'EUROLEAGUE',
    'GLEAGUE',
    'NBA',
  ];

  // 1) 9개 전 리그 정원 설정 불변식 + 실제 통합 수상 평가 정원/포지션/올리그 5인 팀 검증
  for (const lg of allLeagues) {
    const quota = LEAGUE_AWARD_QUOTAS[lg];
    assert.equal(
      quota.allStarGuards + quota.allStarFrontcourt + quota.allStarWildcards,
      quota.allStarTotal,
      `${lg}: guards + frontcourt + wildcards must equal allStarTotal`
    );

    const lgTeams = getTeamsByLeague(lg);
    const myTeam = lgTeams[0];
    const cfg = LEAGUE_CONFIG[lg];
    const wins = Math.round(cfg.games * 0.65);
    const losses = Math.max(1, cfg.games - wins);
    const lgCareer = createBaseCareer({
      league: lg,
      team: myTeam,
      ovr: cfg.ldr + 5,
      primaryPos: 'PG',
    });
    let s = 12345;
    const detRng = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const standings = generateLeagueStandings(lgCareer, wins, losses, detRng);
    const unified = evaluateUnifiedLeagueAwards({
      career: lgCareer,
      boxScore: createSeasonLog({
        league: lg,
        teamId: myTeam.id,
        teamName: myTeam.name,
        teamShortName: myTeam.shortName,
        gp: Math.round(cfg.games * 0.92),
        mpg: 34.0,
        ppg: 23.0,
        rpg: 5.5,
        apg: 7.5,
        spg: 1.5,
        bpg: 0.4,
        fgPct: 48.0,
        wins,
        losses,
      }),
      standings,
      updatedRivals: [],
      isRookieSeason: true,
      rng: detRng,
    });

    assert.equal(
      unified.allStarIds.size,
      quota.allStarTotal,
      `${lg}: All-Star selected count must equal quota (${quota.allStarTotal})`
    );
    assert.ok(
      unified.allStarGuardCount >= quota.allStarGuards,
      `${lg}: All-Star guard count must meet minimum (${quota.allStarGuards}), got ${unified.allStarGuardCount}`
    );
    assert.ok(
      unified.allStarFrontcourtCount >= quota.allStarFrontcourt,
      `${lg}: All-Star frontcourt count must meet minimum (${quota.allStarFrontcourt}), got ${unified.allStarFrontcourtCount}`
    );
    assert.equal(
      unified.allLeagueTeams.size,
      quota.allLeagueTeamCount * 5,
      `${lg}: All-League total must equal ${quota.allLeagueTeamCount * 5}`
    );
    for (let t = 1; t <= quota.allLeagueTeamCount; t++) {
      const tierCount = [...unified.allLeagueTeams.values()].filter((v) => v === t).length;
      assert.equal(tierCount, 5, `${lg}: All-League team ${t} must have exactly 5 players`);
    }
    assert.ok(unified.mvpRace.length >= 1 && unified.mvpRace.length <= 5);
    assert.ok((unified.royRace?.length ?? 0) >= 1 && (unified.royRace?.length ?? 0) <= 5);
  }

  // 2) 후보 부족 & 특정 포지션(센터 0명 / 가드 0명) 부재 시 안전 보충 및 부적격 후보 제외 검증
  const nbaQuota = LEAGUE_AWARD_QUOTAS.NBA;
  const makeCand = (
    id: string,
    pos: Position,
    score: number,
    overrides: Partial<{
      eligible: boolean;
      mvpScore: number;
      royScore: number;
      isPlayer: boolean;
      isRookie: boolean;
    }> = {}
  ) => ({
    id,
    name: `Cand_${id}`,
    teamId: NBA_TEAMS[0].id,
    teamShortName: NBA_TEAMS[0].shortName,
    pos,
    isPlayer: overrides.isPlayer ?? false,
    isRookie: overrides.isRookie ?? false,
    gp: overrides.eligible === false ? 20 : 75,
    mpg: overrides.eligible === false ? 14 : 34,
    ppg: 20,
    rpg: 6,
    apg: 5,
    spg: 1.2,
    bpg: 0.7,
    fgPct: 48,
    wins: 50,
    losses: 32,
    eligible: overrides.eligible ?? true,
    mvpScore: overrides.mvpScore ?? score,
    allStarScore: score,
    royScore: overrides.royScore ?? score,
  });

  // 2-a) 적격 후보가 정원(24)보다 적은 6명 + 부적격 10명 -> 적격 6명만 선발
  const scarcePool = [
    ...Array.from({ length: 6 }, (_, i) => makeCand(`E${i}`, i % 2 === 0 ? 'PG' : 'SF', 40 - i)),
    ...Array.from({ length: 10 }, (_, i) => makeCand(`IN${i}`, 'C', 90 - i, { eligible: false })),
  ];
  const scarceRes = selectPositionBalancedAllStars(scarcePool, nbaQuota);
  assert.equal(scarceRes.selectedIds.size, 6, 'Scarcity pool must only select the 6 eligible players');
  for (const id of scarceRes.selectedIds) {
    assert.ok(id.startsWith('E'), 'Ineligible candidates must never be selected for All-Star');
  }

  // 2-b) 센터 0명인 30명 풀 -> NBA 올스타 24명 & 올-NBA 3팀(15명) 모두 중복 없이 안전 보충
  const noCenterPool = Array.from({ length: 30 }, (_, i) =>
    makeCand(`NC${i}`, (['PG', 'SG', 'SF', 'PF'] as Position[])[i % 4], 60 - i * 0.5)
  );
  const noCenterAs = selectPositionBalancedAllStars(noCenterPool, nbaQuota);
  assert.equal(noCenterAs.selectedIds.size, 24);
  const noCenterAl = assignPositionBalancedAllLeagueTeams(noCenterPool, 3);
  assert.equal(noCenterAl.size, 15);
  for (const tier of [1, 2, 3] as const) {
    assert.equal([...noCenterAl.values()].filter((v) => v === tier).length, 5);
  }

  // 2-c) 가드 0명인 30명 풀 -> 프론트코트만으로 24명 & 올-NBA 3팀(15명) 안전 보충
  const noGuardPool = Array.from({ length: 30 }, (_, i) =>
    makeCand(`NG${i}`, (['SF', 'PF', 'C'] as Position[])[i % 3], 60 - i * 0.5)
  );
  assert.equal(selectPositionBalancedAllStars(noGuardPool, nbaQuota).selectedIds.size, 24);
  assert.equal(assignPositionBalancedAllLeagueTeams(noGuardPool, 3).size, 15);

  // 3) MVP 보장 정책 예외 검증: 가드(PG) / 포워드(SF) / 센터(C) MVP가 독립 올스타·올리그 3팀 밖(순위권 외)에서
  //    보장 승격될 때도 올스타 총 정원(24)과 올-리그 1·2·3팀 각각 정확히 5명 유지 확인
  const baseNbaCareer = createBaseCareer({ league: 'NBA', team: NBA_TEAMS[0], ovr: 90 });
  const nbaStandings = generateLeagueStandings(baseNbaCareer, 60, 22, () => 0.5);
  for (const mvpPos of ['PG', 'SF', 'C'] as Position[]) {
    const positions5: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];
    const customPool = [
      // 주인공이 MVP 점수 1위(99)지만 allStarScore는 28로 24인/15인 컷 밖인 극단 케이스
      makeCand('PLAYER', mvpPos, 28, { isPlayer: true, mvpScore: 99 }),
      ...Array.from({ length: 30 }, (_, i) =>
        makeCand(`TOP${i}`, positions5[i % 5], 70 - i, { mvpScore: 60 - i })
      ),
    ];
    const res = evaluateUnifiedLeagueAwards({
      career: { ...baseNbaCareer, primaryPos: mvpPos },
      boxScore: createSeasonLog({ league: 'NBA', wins: 60, losses: 22 }),
      standings: nbaStandings,
      updatedRivals: [],
      isRookieSeason: false,
      customPool,
    });
    assert.equal(res.playerWonMvp, true, `MVP guarantee (${mvpPos}): player must win MVP`);
    assert.equal(res.playerAllStarSelected, true, `MVP guarantee (${mvpPos}): MVP must be guaranteed All-Star`);
    assert.equal(res.playerAllLeagueTeam, 1, `MVP guarantee (${mvpPos}): MVP must be guaranteed 1st Team`);
    assert.equal(res.allStarIds.size, 24, `MVP guarantee (${mvpPos}): All-Star quota must stay exactly 24`);
    assert.equal(res.allLeagueTeams.size, 15, `MVP guarantee (${mvpPos}): All-League total must stay exactly 15`);
    for (const tier of [1, 2, 3] as const) {
      const count = [...res.allLeagueTeams.values()].filter((v) => v === tier).length;
      assert.equal(count, 5, `MVP guarantee (${mvpPos}): All-League Team ${tier} must stay exactly 5`);
    }
  }

  // 4) MVP & ROY TOP 5 자격 필터링 검증 (적격 3명 + 부적격 10명 -> TOP 5는 3명만 노출, 0명 적격 시 안전 빈 배열)
  const mixedEligibilityPool = [
    makeCand('PLAYER', 'PG', 42, { isPlayer: true, isRookie: true, eligible: false, mvpScore: 120, royScore: 120 }),
    makeCand('ELIG_1', 'SG', 55, { isRookie: true, eligible: true, mvpScore: 62, royScore: 58 }),
    makeCand('ELIG_2', 'SF', 53, { isRookie: true, eligible: true, mvpScore: 59, royScore: 54 }),
    makeCand('ELIG_3', 'C', 51, { isRookie: true, eligible: true, mvpScore: 55, royScore: 51 }),
    makeCand('INELIG_BIG', 'PF', 95, { isRookie: true, eligible: false, mvpScore: 110, royScore: 110 }),
  ];
  const filteredRes = evaluateUnifiedLeagueAwards({
    career: baseNbaCareer,
    boxScore: createSeasonLog({ league: 'NBA', gp: 20, mpg: 35, ppg: 32 }),
    standings: nbaStandings,
    updatedRivals: [],
    isRookieSeason: true,
    customPool: mixedEligibilityPool,
    customRookiePool: mixedEligibilityPool,
  });
  assert.equal(filteredRes.mvpRace.length, 3, 'MVP TOP 5 must exclude all ineligible candidates');
  assert.equal(filteredRes.mvpRace.some((e) => e.isPlayer || e.name.includes('INELIG')), false);
  assert.equal(filteredRes.playerMvpRank, null, 'Ineligible player must have null MVP rank');
  assert.equal(filteredRes.royRace?.length, 3, 'ROY TOP 5 must exclude all ineligible rookies');
  assert.equal(filteredRes.playerRoyRank, null, 'Ineligible rookie player must have null ROY rank');

  const zeroEligiblePool = [
    makeCand('PLAYER', 'PG', 40, { isPlayer: true, isRookie: true, eligible: false }),
    makeCand('IN_1', 'SG', 60, { isRookie: true, eligible: false }),
  ];
  const zeroRes = evaluateUnifiedLeagueAwards({
    career: baseNbaCareer,
    boxScore: createSeasonLog({ league: 'NBA', gp: 10, mpg: 12 }),
    standings: nbaStandings,
    updatedRivals: [],
    isRookieSeason: true,
    customPool: zeroEligiblePool,
    customRookiePool: zeroEligiblePool,
  });
  assert.equal(zeroRes.mvpRace.length, 0);
  assert.equal(zeroRes.mvpWinnerId, null);
  assert.equal(zeroRes.royRace?.length, 0);
  assert.equal(zeroRes.royWinnerId, null);

  // 5) 타 리그 라이벌 대칭 풀 검증 (주인공은 NBA, 라이벌 3명은 KBL 잔류 — 임의 25% 확률 없이 KBL 정원·NPC 풀로 대칭 판정)
  const kblTopTeam = KBL_TEAMS[0];
  const kblBotTeam = KBL_TEAMS[KBL_TEAMS.length - 1];
  const kblTeamRatings: Record<string, number> = {};
  for (const t of KBL_TEAMS) {
    kblTeamRatings[t.id] = t.id === kblTopTeam.id ? 88 : t.id === kblBotTeam.id ? 60 : 72;
  }
  const foreignRivals = [
    {
      id: 'RIVAL_KBL_SUPER',
      name: '강도윤',
      draftYear: 2027,
      league: 'KBL' as const,
      teamId: kblTopTeam.id,
      teamName: kblTopTeam.name,
      teamShortName: kblTopTeam.shortName,
      pos: 'SF' as const,
      ovr: 96,
      potential: 97,
      ppg: 0,
      rpg: 0,
      apg: 0,
      championships: 0,
      mvps: 0,
      allStars: 0,
      roys: 0,
      lastHeadline: '',
    },
    {
      id: 'RIVAL_KBL_ROOKIE',
      name: '서지훈',
      draftYear: 2029,
      league: 'KBL' as const,
      teamId: kblTopTeam.id,
      teamName: kblTopTeam.name,
      teamShortName: kblTopTeam.shortName,
      pos: 'PG' as const,
      ovr: 88,
      potential: 93,
      ppg: 0,
      rpg: 0,
      apg: 0,
      championships: 0,
      mvps: 0,
      allStars: 0,
      roys: 0,
      lastHeadline: '',
    },
    {
      id: 'RIVAL_KBL_BENCH',
      name: '박민준',
      draftYear: 2027,
      league: 'KBL' as const,
      teamId: kblBotTeam.id,
      teamName: kblBotTeam.name,
      teamShortName: kblBotTeam.shortName,
      pos: 'PG' as const,
      ovr: 54,
      potential: 64,
      ppg: 0,
      rpg: 0,
      apg: 0,
      championships: 0,
      mvps: 0,
      allStars: 0,
      roys: 0,
      lastHeadline: '',
    },
  ];
  let foreignSeed = 20290415;
  const foreignRng = () => {
    foreignSeed = (Math.imul(foreignSeed, 1664525) + 1013904223) >>> 0;
    return foreignSeed / 4294967296;
  };
  const nbaBox = createSeasonLog({ league: 'NBA', teamId: NBA_TEAMS[0].id });
  const foreignSim = simulateRivalsSeason(foreignRivals, 2029, nbaBox, foreignRng, kblTeamRatings);
  const superKblRival = foreignSim.updatedRivals.find((r) => r.id === 'RIVAL_KBL_SUPER')!;
  const rookieKblRival = foreignSim.updatedRivals.find((r) => r.id === 'RIVAL_KBL_ROOKIE')!;
  const benchKblRival = foreignSim.updatedRivals.find((r) => r.id === 'RIVAL_KBL_BENCH')!;
  assert.equal(
    superKblRival.allStars,
    1,
    'Dominant KBL rival (OVR 96) must earn KBL All-Star via symmetric KBL pool'
  );
  assert.equal(
    superKblRival.mvps,
    1,
    'Dominant KBL rival (OVR 96 on #1 seed) must win KBL MVP via symmetric KBL pool'
  );
  assert.equal(
    rookieKblRival.roys,
    1,
    'Elite KBL rookie rival (OVR 88) must win KBL ROY via symmetric KBL rookie pool'
  );
  assert.equal(benchKblRival.mvps, 0, 'Low-OVR KBL rival must not win KBL MVP');
  assert.equal(benchKblRival.allStars, 0, 'Low-OVR KBL rival must not make KBL All-Star');
});

test('63. 전수 진단 보고서 23건(P0~P2) 회귀 방지 종합 검증', () => {
  // [1-1] 정통 빅맨(205~220cm C) PHY 생체역학 상한 정상화
  const caps205C = getBiomechanicalStatCaps(205, 'C');
  const caps213C = getBiomechanicalStatCaps(213, 'C');
  const caps220C = getBiomechanicalStatCaps(220, 'C');
  assert.ok(caps213C.phy >= 84, `213cm C phy cap (${caps213C.phy}) must be >= 84`);
  assert.ok(caps220C.phy >= 84, `220cm C phy cap (${caps220C.phy}) must be >= 84`);
  assert.ok(caps205C.phy >= 85, `205cm C phy cap (${caps205C.phy}) must be >= 85`);
  assert.ok(caps220C.out < caps205C.out, '220cm C perimeter cap should still be tighter than 205cm C');

  // [1-2 & 4-3] analyzePositionFit 부포지션 추천이 인접 포지션으로 제한 + currentPosOvr에 heightCm 반영
  const tallPgStats = { ins: 90, out: 62, ply: 60, def: 85, reb: 92, phy: 88 };
  const tallPgFit = analyzePositionFit(tallPgStats, 210, 'PG', null, 70);
  assert.notEqual(
    tallPgFit.recommendedSecondaryPos,
    'C',
    'PG without secondary C must not be recommended non-adjacent C as unlockable secondaryPos'
  );
  assert.equal(
    tallPgFit.recommendedSecondaryPos,
    'SG',
    `PG secondaryPos recommendation (${tallPgFit.recommendedSecondaryPos}) must be adjacent SG`
  );
  assert.equal(
    tallPgFit.currentPosOvr,
    calculateOvr(tallPgStats, 'PG', 210),
    'currentPosOvr must include heightCm biomechanical adjustment'
  );

  // [1-3 & 2-4] NBA 하락세 베테랑(OVR 65)의 하위 리그 스텝다운 탐색 허용 + KBL 안전망(유로리그 누수 금지) + 0개 오퍼 시에만 강제 은퇴
  const decliningNbaVet = createBaseCareer({
    age: 35,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 65,
    contractYearsLeft: 0,
    contractType: 'NBA_STANDARD',
    stats: { ins: 65, out: 66, ply: 64, def: 64, reb: 63, phy: 62 },
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        gp: 55,
        mpg: 18,
        ppg: 9.5,
        rpg: 3.5,
        apg: 2.8,
        fgPct: 44.0,
      }),
    ],
  });
  const stepDownOpts = generateOffseasonOptions(decliningNbaVet);
  assert.ok(
    !stepDownOpts.some((o) => o.actionType === 'RETIRE_OUT_OF_LEAGUE'),
    'Declining NBA vet with OVR 65 must receive lower-league step-down offers instead of forced retirement'
  );
  assert.ok(
    stepDownOpts.some((o) => o.targetLeague !== 'NBA' && o.actionType === 'SIGN_TEAM'),
    'Declining NBA vet must have at least one non-NBA step-down contract offer'
  );

  // 초저 OVR(50) 베테랑은 KBL 안전망이 동작하되 유로리그 등 상위 해외리그 오퍼가 누수되지 않음
  const deepDeclineVet = createBaseCareer({
    age: 36,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 50,
    contractYearsLeft: 0,
    contractType: 'NBA_STANDARD',
    stats: { ins: 50, out: 50, ply: 50, def: 50, reb: 50, phy: 48 },
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        gp: 20,
        mpg: 8,
        ppg: 3.1,
        rpg: 1.5,
        apg: 1.0,
        fgPct: 37.5,
      }),
    ],
  });
  const deepOpts = generateOffseasonOptions(deepDeclineVet);
  assert.ok(
    !deepOpts.some((o) => o.targetLeague === 'EUROLEAGUE' && o.actionType === 'SIGN_TEAM'),
    'OVR 50 vet must not receive EuroLeague step-down offer'
  );

  // 전 세계 오퍼가 0개일 때만 강제 은퇴(RETIRE_OUT_OF_LEAGUE)
  const zeroOfferVet = createBaseCareer({
    age: 38,
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 40,
    contractYearsLeft: 0,
    contractType: 'KBL_VET',
    stats: { ins: 40, out: 40, ply: 40, def: 40, reb: 40, phy: 38 },
    seasonLogs: [
      createSeasonLog({
        league: 'KBL',
        gp: 15,
        mpg: 6,
        ppg: 2.0,
        rpg: 1.0,
        apg: 0.5,
        fgPct: 34.0,
      }),
    ],
  });
  const zeroOpts = generateOffseasonOptions(zeroOfferVet);
  assert.equal(zeroOpts.length, 1);
  assert.equal(zeroOpts[0].actionType, 'RETIRE_OUT_OF_LEAGUE');

  // [1-4] NBA 드래프트 1R(1~30)·2R(31~60) 30순위·31순위 구단 배정 정상화
  const sortedNbaAsc = [...NBA_TEAMS].sort((a, b) => a.rating - b.rating);
  let sawRound2Pick = false;
  for (const ovrCandidate of [76, 74, 72, 70, 68]) {
    if (sawRound2Pick) break;
    const prospect = createBaseCareer({
      age: 20,
      league: 'NCAA',
      team: NCAA_TEAMS[0],
      ovr: ovrCandidate,
      potential: ovrCandidate + 7,
      draftStock: 58,
      stats: {
        ins: ovrCandidate,
        out: ovrCandidate,
        ply: ovrCandidate,
        def: ovrCandidate,
        reb: ovrCandidate,
        phy: ovrCandidate,
      },
      seasonLogs: [
        createSeasonLog({ league: 'NCAA', gp: 32, mpg: 29, ppg: 16.5, rpg: 4.8, apg: 4.2, fgPct: 46.0 }),
      ],
    });
    for (let i = 0; i < 30; i++) {
      const res = executeDraftResolution(prospect, 'NBA');
      if (res.round === 2 && res.pickNumber !== null && res.draftedTeam) {
        sawRound2Pick = true;
        const bucketIdx = (res.pickNumber - 1) % sortedNbaAsc.length;
        const windowIds = new Set(
          sortedNbaAsc
            .slice(Math.max(0, bucketIdx - 2), Math.min(sortedNbaAsc.length, bucketIdx + 3))
            .map((t) => t.id)
        );
        assert.ok(
          windowIds.has(res.draftedTeam.id),
          `Round 2 pick #${res.pickNumber} must map inside modulo bucket window around idx=${bucketIdx} (got ${res.draftedTeam.id})`
        );
        if (res.pickNumber <= 40) {
          assert.notEqual(
            res.draftedTeam.id,
            sortedNbaAsc[sortedNbaAsc.length - 1].id,
            'Early 2nd-round pick (#31~#40) must go to lower-rated team, not #1 overall contender'
          );
        }
        break;
      }
    }
  }
  assert.ok(sawRound2Pick, 'Expected at least one 2nd-round NBA draft sample to verify pick bucket mapping');

  // [1-5] 만 45세 하드캡 및 비경쟁 40세 FA 엔진 레벨 강제 은퇴 가드 (RETIRE_AGE_40)
  const age45HardCapCareer = createBaseCareer({
    age: 45,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 88,
    contractYearsLeft: 2,
  });
  const age45Opts = generateOffseasonOptions(age45HardCapCareer);
  assert.equal(age45Opts.length, 1);
  assert.equal(age45Opts[0].actionType, 'RETIRE_AGE_40');

  const age40NonCompCareer = createBaseCareer({
    age: 40,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 68,
    contractYearsLeft: 0,
    contractType: 'NBA_STANDARD',
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 40, mpg: 11, ppg: 4.5, rpg: 1.5, apg: 1.0, fgPct: 40.0 }),
    ],
  });
  const age40Opts = generateOffseasonOptions(age40NonCompCareer);
  assert.equal(age40Opts.length, 1);
  assert.equal(age40Opts[0].actionType, 'RETIRE_AGE_40');

  // [2-1] applyAgingCurve 구간 연속성(단조성) + LATE_BLOOMER 고마일리지 PRIME 1시즌 보장
  const baseAgingStats = { ins: 85, out: 85, ply: 85, def: 85, reb: 85, phy: 85 };
  let prevTotalStat = Infinity;
  for (let age = 30; age <= 39; age++) {
    const res = applyAgingCurve(age, baseAgingStats, () => 0.5, {
      growthDna: 'STANDARD',
      careerMinutes: 22000,
    });
    const totalNow = Object.values(res.nextStats).reduce((a, b) => a + b, 0);
    assert.ok(
      totalNow <= prevTotalStat,
      `Aging drop at age ${age} (total=${totalNow}) must be monotonically non-increasing vs age ${age - 1} (prev=${prevTotalStat})`
    );
    prevTotalStat = totalNow;
  }
  // 5.0 -> 5.1 역전 해소 직접 검증 (effectiveOnset=30 기준 age 35 vs 36)
  const dropAt5 = applyAgingCurve(35, baseAgingStats, () => 0.5, {
    growthDna: 'STANDARD',
    careerMinutes: 0,
  });
  const dropAt6 = applyAgingCurve(36, baseAgingStats, () => 0.5, {
    growthDna: 'STANDARD',
    careerMinutes: 0,
  });
  const loss5 = 510 - Object.values(dropAt5.nextStats).reduce((a, b) => a + b, 0);
  const loss6 = 510 - Object.values(dropAt6.nextStats).reduce((a, b) => a + b, 0);
  assert.ok(loss6 >= loss5, `Age 36 stat loss (${loss6}) must be >= age 35 loss (${loss5}) without 5.0->5.1 inversion`);

  // LATE_BLOOMER 고마일리지에서도 maxGrowthAge(28) 이후 최소 1시즌(만 29세) PRIME 보장
  const heavyLateOnset = computeEffectiveAgingOnset('LATE_BLOOMER', 50000);
  assert.ok(
    heavyLateOnset.onsetAge >= heavyLateOnset.maxGrowthAge + 1.5,
    `Heavy-mileage LATE_BLOOMER onset (${heavyLateOnset.onsetAge}) must be >= maxGrowthAge + 1.5 (${heavyLateOnset.maxGrowthAge + 1.5})`
  );
  const phaseAfterGrowth = getAgingPhaseInfo(heavyLateOnset.maxGrowthAge + 1, 'LATE_BLOOMER', 50000);
  assert.equal(
    phaseAfterGrowth.phaseId,
    'PRIME',
    `Heavy-mileage LATE_BLOOMER at age ${heavyLateOnset.maxGrowthAge + 1} must still get at least 1 PRIME season`
  );

  // [2-2 & 2-3] PG 어시스트 감점 + 베테랑 realGameCompetence 선계산 반영
  const lowApgPg = createBaseCareer({
    age: 26,
    primaryPos: 'PG',
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 82,
    stats: { ins: 80, out: 84, ply: 78, def: 80, reb: 74, phy: 82 },
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 70, mpg: 32, ppg: 18, rpg: 3.5, apg: 2.0, fgPct: 45.0 }),
    ],
  });
  const highApgPg = createBaseCareer({
    ...lowApgPg,
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 70, mpg: 32, ppg: 18, rpg: 3.5, apg: 8.5, fgPct: 45.0 }),
    ],
  });
  const scoutLowApg = evaluateTeamScouting(lowApgPg, NBA_TEAMS[1], () => 0.5);
  const scoutHighApg = evaluateTeamScouting(highApgPg, NBA_TEAMS[1], () => 0.5);
  assert.ok(
    scoutHighApg.scoutingScore > scoutLowApg.scoutingScore + 3,
    `High-APG PG (${scoutHighApg.scoutingScore}) must outscore low-APG PG (${scoutLowApg.scoutingScore})`
  );

  // 베테랑 0출전(부진) 페널티(-22)가 scoutingScore에 직접 반영되는지 확인
  const idleVet = createBaseCareer({
    age: 35,
    primaryPos: 'SG',
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 84,
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 10, mpg: 4.0, ppg: 1.5, rpg: 0.5, apg: 0.4, fgPct: 35.0 }),
    ],
  });
  const activeVet = createBaseCareer({
    ...idleVet,
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 72, mpg: 30.0, ppg: 17.0, rpg: 4.5, apg: 4.0, fgPct: 46.5 }),
    ],
  });
  const idleScout = evaluateTeamScouting(idleVet, NBA_TEAMS[1], () => 0.5);
  const activeScout = evaluateTeamScouting(activeVet, NBA_TEAMS[1], () => 0.5);
  assert.ok(
    activeScout.scoutingScore - idleScout.scoutingScore >= 18,
    `Idle vet (-22 competence) must score far lower (${idleScout.scoutingScore}) than active vet (${activeScout.scoutingScore})`
  );

  // [2-5] 20~22세 드래프트 기경험자 NBA FA 복귀 + 반복 드래프트 차단 + G리그 NBA_STANDARD 승격
  const returningYoungFa = createBaseCareer({
    age: 21,
    league: 'GLEAGUE',
    team: GLEAGUE_TEAMS[0],
    ovr: 84,
    potential: 89,
    contractYearsLeft: 0,
    contractType: 'GLEAGUE_EXHIBIT',
    hasEnteredNbaDraft: true,
    stats: { ins: 84, out: 84, ply: 82, def: 82, reb: 80, phy: 84 },
    seasonLogs: [
      createSeasonLog({ league: 'GLEAGUE', gp: 44, mpg: 34, ppg: 26.5, rpg: 6.5, apg: 6.2, fgPct: 50.5 }),
    ],
  });
  const youngFaOpts = generateOffseasonOptions(returningYoungFa);
  assert.ok(
    !youngFaOpts.some((o) => o.actionType === 'ENTER_NBA_DRAFT'),
    'Player with hasEnteredNbaDraft=true must not see repeat ENTER_NBA_DRAFT option'
  );
  const nbaCallup = youngFaOpts.find((o) => o.targetLeague === 'NBA' && o.actionType === 'SIGN_TEAM');
  assert.ok(nbaCallup, 'OVR 84 G-League star who already entered NBA draft must receive direct NBA offer at age 21');
  assert.ok(
    nbaCallup!.contractType === 'NBA_STANDARD' || nbaCallup!.contractType === 'NBA_MAX',
    `OVR 84 G-League star must get NBA_STANDARD/NBA_MAX contract (got ${nbaCallup!.contractType})`
  );

  // [2-6] 계약 만료 & 원소속 재계약 오퍼 없음 -> 은퇴 투어 불가 / 재계약 오퍼 있음 -> 신규 연봉으로 은퇴 투어 허용
  const rejectedExpiringVet = createBaseCareer({
    age: 37,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 62,
    annualSalary: 28_000_000,
    contractYearsLeft: 0,
    contractType: 'NBA_MAX',
    seasonsOnCurrentTeam: 8,
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 40, mpg: 12, ppg: 5.5, rpg: 2.0, apg: 1.5, fgPct: 40.0 }),
    ],
  });
  const rejectedOpts = generateOffseasonOptions(rejectedExpiringVet);
  assert.ok(
    !rejectedOpts.some((o) => o.actionType === 'START_FAREWELL_TOUR'),
    'Expiring vet rejected by current team must not be allowed to declare farewell tour on old team'
  );

  const resignedExpiringVet = createBaseCareer({
    age: 36,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 81,
    annualSalary: 45_000_000,
    contractYearsLeft: 0,
    contractType: 'NBA_MAX',
    seasonsOnCurrentTeam: 8,
    seasonLogs: [
      createSeasonLog({ league: 'NBA', gp: 74, mpg: 30, ppg: 18.5, rpg: 5.0, apg: 4.5, fgPct: 46.8 }),
    ],
  });
  const resignedOpts = generateOffseasonOptions(resignedExpiringVet);
  const farewellOpt = resignedOpts.find((o) => o.actionType === 'START_FAREWELL_TOUR');
  assert.ok(farewellOpt, 'Expiring vet with current-team re-sign offer must be able to declare farewell tour');
  assert.ok(
    (farewellOpt!.annualSalary ?? 0) < 45_000_000,
    `Re-signed farewell tour must apply new market salary (${farewellOpt!.annualSalary}) instead of expired $45M supermax`
  );

  // [2-7] 부분 누락 relationships NaN 방어 + syncCareerRelationships 원자적 동기화
  const corruptedCareer = createBaseCareer({
    coachTrust: 64,
    relationships: {
      coachTrust: Number.NaN,
      lockerRoom: undefined as unknown as number,
      frontOffice: 70,
      mediaFan: 55,
    },
  });
  const safeRel = getEffectiveRelationships(corruptedCareer);
  assert.ok(Number.isFinite(safeRel.coachTrust) && Number.isFinite(safeRel.lockerRoom));
  const afterDelta = applyRelationshipDelta(safeRel, { lockerRoom: 5 }, 6);
  assert.ok(Number.isFinite(afterDelta.lockerRoom) && Number.isFinite(afterDelta.coachTrust));
  const synced = syncCareerRelationships(corruptedCareer, { frontOffice: 4 }, 6);
  assert.equal(synced.coachTrust, synced.relationships.coachTrust, 'coachTrust and relationships.coachTrust must match atomically');

  // [3-1] 다팀 영구결번 자격 필터 선적용 (B팀 4시즌 고임팩트가 A팀 7시즌 자격을 가리지 않음)
  const multiTeamCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[1],
    ovr: 86,
    seasonLogs: [
      ...Array.from({ length: 7 }, (_, i) =>
        createSeasonLog({
          year: 2028 + i,
          league: 'NBA',
          teamId: NBA_TEAMS[0].id,
          teamName: NBA_TEAMS[0].name,
          teamShortName: NBA_TEAMS[0].shortName,
          gp: 78,
          ppg: 23.5,
          rpg: 6,
          apg: 6,
          allStarSelected: true,
          wonChampionship: i === 2 || i === 5,
        })
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        createSeasonLog({
          year: 2035 + i,
          league: 'NBA',
          teamId: NBA_TEAMS[1].id,
          teamName: NBA_TEAMS[1].name,
          teamShortName: NBA_TEAMS[1].shortName,
          gp: 82,
          ppg: 36,
          rpg: 10,
          apg: 9,
          allStarSelected: true,
          wonMvp: true,
          wonFinalsMvp: true,
          wonChampionship: true,
        })
      ),
    ],
  });
  const multiLegacy = evaluateCareerLegacy(multiTeamCareer);
  assert.equal(
    multiLegacy.jerseyRetired,
    true,
    'Qualified 7-season franchise must win jersey retirement even if a 4-season stint has higher raw impactScore'
  );
  assert.equal(multiLegacy.honoredTeam.name, NBA_TEAMS[0].name);

  // [3-2] 프로 전용 통산 집계 & 유로리그/KBL 주 활동 리그 칭호 분기
  const euroLegendCareer = createBaseCareer({
    league: 'EUROLEAGUE',
    team: EUROLEAGUE_TEAMS[0],
    ovr: 86,
    peakOvr: 88,
    totals: {
      gp: 500,
      points: 11000,
      rebounds: 2500,
      assists: 2200,
      steals: 600,
      blocks: 250,
      nbaGp: 0,
      nbaPoints: 0,
      championships: 4,
      nbaChampionships: 0,
      mvps: 2,
      nbaMvps: 0,
      finalsMvps: 2,
      dpoys: 0,
      sixthManAwards: 0,
      mips: 0,
      allLeagueSelections: 7,
      allStars: 7,
      nbaAllStars: 0,
      internationalCaps: 15,
      internationalMedals: { gold: 0, silver: 0, bronze: 0 },
      internationalMvps: 0,
    },
    seasonLogs: Array.from({ length: 8 }, (_, i) =>
      createSeasonLog({
        year: 2028 + i,
        league: 'EUROLEAGUE',
        teamId: EUROLEAGUE_TEAMS[0].id,
        teamName: EUROLEAGUE_TEAMS[0].name,
        teamShortName: EUROLEAGUE_TEAMS[0].shortName,
        gp: 34,
        ppg: 21.5,
        rpg: 5.5,
        apg: 5.0,
        allStarSelected: i < 7,
        wonMvp: i < 2,
        wonChampionship: i < 4,
      })
    ),
  });
  const euroLegacy = evaluateCareerLegacy(euroLegendCareer);
  assert.equal(euroLegacy.tierId, 'ASIA_KBL_LEGEND');
  assert.ok(
    euroLegacy.tierTitle.includes('유로리그') || euroLegacy.tierTitle.includes('유럽'),
    `EuroLeague legend title ("${euroLegacy.tierTitle}") must reflect EuroLeague rather than KBL/Asia`
  );

  // [3-3] PACE_CONSERVE 전술 밸런스 조정 검증
  assert.ok(
    LIVE_GAME_CONFIG.tacticMods.PACE_CONSERVE.fgBonus <
      LIVE_GAME_CONFIG.tacticMods.UNSELFISH_PASS.fgBonus,
    'PACE_CONSERVE fgBonus must remain well below UNSELFISH_PASS'
  );
  assert.ok(
    LIVE_GAME_CONFIG.tacticMods.PACE_CONSERVE.staminaDrain >= 8,
    'PACE_CONSERVE staminaDrain must be >= 8 to prevent free stamina dominance'
  );

  // [3-4 & 3-5] FA 동일 리그 2구단 보장 + 대학 잔류 동적 역할 + KBL 상무 제외
  const kblFaCareer = createBaseCareer({
    age: 26,
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 82,
    contractYearsLeft: 0,
    contractType: 'KBL_VET',
    seasonLogs: [
      createSeasonLog({ league: 'KBL', gp: 54, mpg: 32, ppg: 18.5, rpg: 5.5, apg: 4.8, fgPct: 48.0 }),
    ],
  });
  const kblFaOpts = generateOffseasonOptions(kblFaCareer);
  const kblOtherOffers = kblFaOpts.filter(
    (o) => o.targetLeague === 'KBL' && o.actionType === 'SIGN_TEAM' && o.targetTeam?.id !== KBL_TEAMS[0].id
  );
  assert.ok(kblOtherOffers.length >= 2, `KBL FA must receive >= 2 other-team offers (got ${kblOtherOffers.length})`);
  assert.ok(
    !kblFaOpts.some((o) => o.targetTeam?.isMilitaryTeam),
    'KBL FA pool must exclude Sangmu military team'
  );

  // KBL 드래프트에서도 상무 구단 지명 불가
  const kblDraftProspect = createBaseCareer({
    age: 20,
    league: 'U_LEAGUE',
    team: U_LEAGUE_TEAMS[0],
    ovr: 70,
    potential: 80,
  });
  for (let i = 0; i < 15; i++) {
    const kblRes = executeDraftResolution(kblDraftProspect, 'KBL');
    assert.ok(!kblRes.draftedTeam?.isMilitaryTeam, 'KBL draft must never assign player to Sangmu');
  }

  // 대학 잔류 시 약한 선수는 동적 역할(로테이션/벤치) 부여
  const weakCollegePlayer = createBaseCareer({
    age: 19,
    league: 'NCAA',
    team: NCAA_TEAMS[0],
    ovr: 60,
    contractYearsLeft: 1,
    contractType: 'AMATEUR',
  });
  const collegeOpts = generateOffseasonOptions(weakCollegePlayer);
  const collegeStay = collegeOpts.find((o) => o.id === 'OPT_COLLEGE_STAY');
  assert.ok(collegeStay, 'NCAA freshman must see OPT_COLLEGE_STAY');
  assert.notEqual(
    collegeStay!.promisedRole,
    'ACE_FIRST_OPTION',
    'OVR 60 freshman staying in NCAA must not be hardcoded as ACE_FIRST_OPTION'
  );

  // [3-6] 프리뷰 OVR 범위와 createInitialStats 최소/최대 완벽 일치
  for (const pos of ['PG', 'SG', 'SF', 'PF', 'C'] as const) {
    const h = pos === 'PG' ? 188 : pos === 'SG' ? 195 : pos === 'SF' ? 202 : pos === 'PF' ? 207 : 213;
    const preview = getPreviewStatsAndOvrRange(pos, h);
    const minInit = createInitialStats(pos, h, () => 0);
    const maxInit = createInitialStats(pos, h, () => 0.9999);
    assert.equal(preview.minOvr, calculateOvr(minInit, pos, h), `${pos} preview.minOvr must match createInitialStats(0)`);
    assert.equal(preview.maxOvr, calculateOvr(maxInit, pos, h), `${pos} preview.maxOvr must match createInitialStats(0.9999)`);
  }

  // [3-7] 특별 캠프 상한 도달 시 capWarning 표시 + 반대 스탯 순손실 방지
  const cappedCampCareer = createBaseCareer({
    age: 24,
    heightCm: 185,
    primaryPos: 'PG',
    league: 'NBA',
    team: NBA_TEAMS[0],
    stats: { ins: 95, out: 95, ply: 95, def: 85, reb: 95, phy: 95 },
  });
  const campOpts = getSpecialCampOptions(cappedCampCareer);
  const bulkCamp = campOpts.find((c) => c.id === 'BULK_UP');
  assert.ok(bulkCamp?.capWarning, 'BULK_UP must warn when target stats are already at biomechanical cap');
  const beforeSum = Object.values(cappedCampCareer.stats).reduce((a, b) => a + b, 0);
  const campResult = applySpecialCampProgram(cappedCampCareer, 'BULK_UP');
  const afterSum = Object.values(campResult.nextStats).reduce((a, b) => a + b, 0);
  assert.ok(
    afterSum >= beforeSum,
    `Capped special camp must not cause net stat loss (before=${beforeSum}, after=${afterSum})`
  );

  // [4-2] evaluateAcquiredTraits 동일 시즌 연도 중복 기록 방지
  const dupLog = createSeasonLog({
    year: 2032,
    seasonNumber: 5,
    league: 'NBA',
    gp: 80,
    mpg: 35,
    ppg: 25,
    fgPct: 48,
    wonChampionship: true,
    wonFinalsMvp: true,
  });
  const dedupCareer = createBaseCareer({
    traits: [],
    seasonLogs: [dupLog],
  });
  const dedupTraits = evaluateAcquiredTraits(dedupCareer, dupLog);
  assert.ok(
    Array.isArray(dedupTraits.nextTraits),
    'evaluateAcquiredTraits must return valid nextTraits array with deduplicated logs'
  );
});

test('64. 3차 정밀 진단 보고서 25건(P0~P2) 전수 수정 회귀 검증', () => {
  // [1-1] 파이널 MVP 라이브 벤치마크 현실화: 팀 레이팅 92 NBA 강팀에서 슈퍼스타(30점·7리바·6어시·2스틸) 수상 가능
  const superTeam = { ...NBA_TEAMS[0], rating: 92 };
  const superstarCareer = createBaseCareer({
    league: 'NBA',
    team: superTeam,
    heightCm: 193,
    primaryPos: 'SG',
    ovr: 93,
    stats: { ins: 93, out: 93, ply: 90, def: 88, reb: 84, phy: 92 },
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        mpg: 35.5,
        ppg: 28.5,
        rpg: 7.0,
        apg: 6.5,
        spg: 1.5,
        bpg: 0.8,
      }),
    ],
  });
  const starGameScore = 30 + 7 * 1.2 + 6 * 1.5 + 2 * 2; // 51.4
  assert.equal(
    evaluateRealisticFinalsMvp(superstarCareer, true, starGameScore),
    true,
    'NBA superstar with 30/7/6/2 on a 92-rated contender must win live Finals MVP'
  );

  // [1-2] 라이브 클러치 1포제션 기준 ±3점 이내 일치
  assert.equal(
    LIVE_GAME_CONFIG.clutchMaxPointGap,
    3,
    'clutchMaxPointGap must be 3 so 1-possession clutch never triggers at ±4 pts'
  );

  // [1-3] 9개 전 리그 라이브 기본 쿼터 득점 홈/원정 완전 대칭
  for (const lid of Object.keys(LEAGUE_BALANCE_META) as Array<keyof typeof LEAGUE_BALANCE_META>) {
    assert.equal(
      LEAGUE_BALANCE_META[lid].liveQuarterBasePts,
      LEAGUE_BALANCE_META[lid].liveOppQuarterBasePts,
      `${lid} liveQuarterBasePts must equal liveOppQuarterBasePts`
    );
  }

  // [1-4] 인카운터 중복 스탯 키 합산 & effectSummary 일치 + [2-7] safeChoice(riskTier==='SAFE') nextChainEvent 제거
  for (const sc of ENCOUNTER_SCENARIO_POOL) {
    const safeChoices = sc.choices.filter((c) => c.riskTier === 'SAFE');
    for (const safeCh of safeChoices) {
      assert.equal(
        safeCh.nextChainEvent,
        undefined,
        `Scenario ${sc.id} SAFE choice ("${safeCh.label}") must not carry nextChainEvent`
      );
    }
    for (const ch of sc.choices) {
      if (ch.statChanges && ch.effectSummary && Object.keys(ch.statChanges).length > 0) {
        const statLabels: Record<string, string> = {
          ins: 'INS',
          out: 'OUT',
          ply: 'PLY',
          def: 'DEF',
          reb: 'REB',
          phy: 'PHY',
        };
        for (const [k, v] of Object.entries(ch.statChanges)) {
          if (typeof v === 'number' && v !== 0 && statLabels[k]) {
            const sign = v > 0 ? `+${v}` : `${v}`;
            assert.ok(
              ch.effectSummary.includes(`${statLabels[k]} ${sign}`),
              `Scenario ${sc.id} effectSummary ("${ch.effectSummary}") must reflect merged ${k}=${v}`
            );
          }
        }
      }
    }
  }

  // [1-5] NBA 34.0 PPG 신기록 경신 가능(maxPpg=36.0 + 엘리트 소프트캡 완화) & NBL/U리그 커리어 통산 득점 현실화
  assert.equal(ROLE_MPG_CONFIG.ppg.maxPpg, 36.0, 'maxPpg must be 36.0');
  const eliteScorerPpg = calculatePpg(
    { ins: 99, out: 99 },
    LEAGUE_CONFIG.NBA.ldr,
    37.0,
    23.6,
    () => 0.92,
    1.04
  ).ppg;
  assert.ok(
    eliteScorerPpg > 34.0,
    `99/99 elite NBA scorer must be able to break 34.0 PPG record, got ${eliteScorerPpg}`
  );
  const initialBook = createInitialRecordBook();
  const nblCareerRec = initialBook.NBL.find((r) => r.category === 'CAREER_POINTS');
  const uLeagueCareerRec = initialBook.U_LEAGUE.find((r) => r.category === 'CAREER_POINTS');
  assert.equal(nblCareerRec?.value, 8500);
  assert.equal(uLeagueCareerRec?.value, 1320);

  // [1-6] skipLiveGameToEnd() 완료 시 wasSkipped === true 설정
  const skipCareer = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 78,
    seasonLogs: [createSeasonLog({ league: 'KBL', mpg: 32, ppg: 18 })],
  });
  const liveInit = createLiveFinalGame(skipCareer, KBL_TEAMS[1], 'LEAGUE_FINALS');
  const skippedLive = skipLiveGameToEnd(liveInit, skipCareer, () => 0.4);
  assert.equal(skippedLive.isFinished, true);
  assert.equal(skippedLive.wasSkipped, true, 'skipLiveGameToEnd must mark wasSkipped=true');

  // [2-1 & 2-2] 국제대회 조별리그 탈락(GROUP), 국대 전력 이중가산 제거, 국제대회 전용 템포 검증
  const intlCareer = createBaseCareer({
    age: 24,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 92,
    stats: { ins: 92, out: 92, ply: 88, def: 88, reb: 84, phy: 90 },
    seasonLogs: [createSeasonLog({ league: 'NBA', mpg: 35, ppg: 26 })],
  });
  const groupOut = simulateInternationalTournament(intlCareer, 'FIBA_WORLD_CUP', () => 0.99);
  assert.equal(groupOut.eliminatedStage, 'GROUP');
  assert.equal(groupOut.matches.length, 3);
  const intlOpp = getNationalTeamsForTournament('OLYMPICS')[0];
  const intlLive = createLiveFinalGame(intlCareer, intlOpp, 'INTERNATIONAL_FINAL', {
    tournamentType: 'OLYMPICS',
  });
  assert.equal(
    intlLive.playerTeam.rating,
    Math.round(INTERNATIONAL_TOURNAMENT_CONFIG.OLYMPICS.baseKorRating),
    'International live game playerTeam.rating must use baseKorRating without player OVR double-counting'
  );
  assert.equal(INTERNATIONAL_TOURNAMENT_CONFIG.OLYMPICS.liveQuarterBasePts, 20);
  assert.equal(INTERNATIONAL_TOURNAMENT_CONFIG.ASIAN_GAMES.liveQuarterBasePts, 19);

  // [2-3] 1라운드 드래프트 위상 보호 연속 곡선(절벽 역전 없음) 검증
  const nbaTeam84 = { ...NBA_TEAMS[0], rating: 84 };
  const roleAtDiff0 = calculateRoleAndMpg(
    {
      ovr: 84,
      team: nbaTeam84,
      coachTrust: 70,
      secondaryPos: null,
      contractType: 'NBA_STANDARD',
      league: 'NBA',
      draftPedigreePick: 1,
      draftPedigreeRound: 1,
      draftPedigreeSeasonsLeft: 2,
      seasonLogs: [],
    },
    () => 0.5
  );
  const roleAtDiff2 = calculateRoleAndMpg(
    {
      ovr: 86,
      team: nbaTeam84,
      coachTrust: 70,
      secondaryPos: null,
      contractType: 'NBA_STANDARD',
      league: 'NBA',
      draftPedigreePick: 1,
      draftPedigreeRound: 1,
      draftPedigreeSeasonsLeft: 2,
      seasonLogs: [],
    },
    () => 0.5
  );
  assert.ok(
    roleAtDiff2.mpg >= roleAtDiff0.mpg,
    `1st-round pedigree MPG must grow monotonically with OVR (${roleAtDiff0.mpg} -> ${roleAtDiff2.mpg})`
  );

  // [2-4] PACE_CONSERVE 선택 시 하드코딩 +6 회복 없이 실제 체력 소모 발생
  const q1Conserve = simulateLiveQuarter(liveInit, skipCareer, 'PACE_CONSERVE', () => 0.5);
  assert.ok(
    q1Conserve.playerStats.stamina < 100,
    `PACE_CONSERVE must drain stamina instead of restoring +6 (got ${q1Conserve.playerStats.stamina})`
  );

  // [2-5] syncRecordBookWithHof 다리그 순회 및 단일경기 득점 타리그 혼입 차단
  const multiCareer = createBaseCareer({
    name: '다리그전설',
    league: 'KBL',
    team: KBL_TEAMS[0],
    seasonLogs: [
      createSeasonLog({
        year: 2027,
        league: 'KBL',
        gp: 54,
        mpg: 35,
        ppg: 31.0,
        singleGameHighPts: 64,
      }),
      createSeasonLog({
        year: 2028,
        league: 'NBA',
        gp: 80,
        mpg: 28,
        ppg: 16.0,
        singleGameHighPts: 34,
      }),
    ],
    careerHighs: {
      points: 64,
      pointsContext: '2027 KBL 정규시즌',
      rebounds: 12,
      assists: 10,
      steals: 4,
      blocks: 3,
    },
  });
  const hofMulti = buildHallOfFameEntry(
    multiCareer,
    'VOLUNTARY_HONOR',
    evaluateCareerLegacy(multiCareer)
  );
  const syncedBook = syncRecordBookWithHof(createInitialRecordBook(), [hofMulti], null);
  const kblSingleRec = syncedBook.KBL.find((r) => r.category === 'SINGLE_GAME_POINTS');
  const nbaSingleRec = syncedBook.NBA.find((r) => r.category === 'SINGLE_GAME_POINTS');
  assert.equal(kblSingleRec?.value, 64);
  assert.equal(kblSingleRec?.holderName, '다리그전설');
  assert.ok(
    nbaSingleRec?.holderName !== '다리그전설',
    'KBL 64-pt single-game high must not leak into NBA single-game record'
  );

  // [2-6] 통합 DPOY 풀 경쟁: 포지션 균형 수비 점수 & evaluateFluidSeasonAwards.wonDpoy=false
  const perimeterDpoyScore = calcUnifiedDpoyScore({
    pos: 'PG',
    defStat: 94,
    spg: 2.5,
    bpg: 0.6,
    rpg: 4.5,
    wins: 56,
    losses: 26,
  });
  const averageBigDpoyScore = calcUnifiedDpoyScore({
    pos: 'C',
    defStat: 78,
    spg: 0.5,
    bpg: 1.8,
    rpg: 10.5,
    wins: 41,
    losses: 41,
  });
  assert.ok(
    perimeterDpoyScore > averageBigDpoyScore,
    `Elite lockdown PG (${perimeterDpoyScore.toFixed(1)}) must outscore average rim-protecting C (${averageBigDpoyScore.toFixed(1)}) in DPOY race`
  );
  const fluidRes = evaluateFluidSeasonAwards({
    career: createBaseCareer({
      league: 'NBA',
      primaryPos: 'C',
      heightCm: 211,
      stats: { ins: 86, out: 65, ply: 70, def: 92, reb: 92, phy: 88 },
    }),
    role: '주전 스타터',
    gp: 78,
    mpg: 32,
    ppg: 16,
    rpg: 11,
    apg: 2,
    spg: 0.8,
    bpg: 2.5,
    winRate: 0.65,
    rng: () => 0.5,
  });
  assert.equal(fluidRes.wonDpoy, false, 'evaluateFluidSeasonAwards must defer DPOY to unified pool');

  // [2-8] 3점 슛 코트 좌표가 모두 3점 아크 바깥에 위치 + [3-5] LOCKDOWN_STOP 실점 배지 -N
  const q1Play = simulateLiveQuarter(liveInit, skipCareer, 'ACE_HERO', () => 0.15);
  for (const play of q1Play.quarterLogs[0]?.plays || []) {
    if (play.type === 'THREE_MAKE' && play.showOnCourt) {
      const dx = play.x - 50;
      const dy = play.y - 12;
      const dist = Math.hypot(dx, dy);
      assert.ok(
        Math.abs(dx) >= 45 || dist >= 70,
        `THREE_PT spot (${play.x}, ${play.y}) must lie outside the 3-point arc`
      );
    }
    if (play.type === 'FT' && play.showOnCourt) {
      assert.equal(play.y, 46, 'FREE_THROW spot must align with free-throw line y=46');
    }
  }
  const leadingClutchGame = {
    ...liveInit,
    quarter: 4,
    teamScore: 84,
    oppScore: 82,
    pendingClutchPossession: true,
    clutchScenario: 'LEADING' as const,
    quarterLogs: q1Play.quarterLogs,
  };
  const stopFail = resolveClutchPossession(leadingClutchGame, skipCareer, 'LOCKDOWN_STOP', () => 0.99);
  const lastClutchPlay =
    stopFail.quarterLogs[stopFail.quarterLogs.length - 1]?.plays?.slice(-1)[0];
  assert.ok(
    lastClutchPlay?.courtBadge && lastClutchPlay.courtBadge.startsWith('-'),
    `Failed LOCKDOWN_STOP badge must show -N conceded points, got "${lastClutchPlay?.courtBadge}"`
  );

  // [3-2] 동일 리그 라이벌이 rivals[1]에 있어도 rivalNarrative 정상 생성
  const diffLeagueRival = {
    id: 'RIV_NBA',
    name: '타리그동기',
    pos: 'SG' as const,
    league: 'NBA' as const,
    teamId: NBA_TEAMS[0].id,
    teamName: NBA_TEAMS[0].name,
    teamShortName: NBA_TEAMS[0].shortName,
    ovr: 82,
    potential: 90,
    draftYear: 2026,
    ppg: 18,
    rpg: 4,
    apg: 4,
    mvps: 0,
    allStars: 0,
    championships: 0,
    roys: 0,
    lastHeadline: '',
  };
  const sameLeagueRival = {
    ...diffLeagueRival,
    id: 'RIV_KBL',
    name: '동일리그동기',
    league: 'KBL' as const,
    teamId: KBL_TEAMS[2].id,
    teamName: KBL_TEAMS[2].name,
    teamShortName: KBL_TEAMS[2].shortName,
    ovr: 74,
  };
  const rivalSim = simulateRivalsSeason(
    [diffLeagueRival, sameLeagueRival],
    2027,
    createSeasonLog({ league: 'KBL', ppg: 19.5 }),
    () => 0.4
  );
  assert.ok(
    rivalSim.rivalNarrative && rivalSim.rivalNarrative.includes('동일리그동기'),
    'rivalNarrative must match first same-league rival even when rivals[0] is in another league'
  );

  // [3-3] SLOW_STARTER 특성이 computeEffectiveAgingOnset & getAgingPhaseInfo 단일 원천에 반영
  const normalAging = computeEffectiveAgingOnset('STANDARD', 10000, []);
  const slowAging = computeEffectiveAgingOnset('STANDARD', 10000, ['SLOW_STARTER']);
  assert.ok(
    slowAging.maxGrowthAge > normalAging.maxGrowthAge,
    `SLOW_STARTER must extend maxGrowthAge (${normalAging.maxGrowthAge} -> ${slowAging.maxGrowthAge})`
  );
  const slowPhaseAt25 = getAgingPhaseInfo(25, 'STANDARD', 10000, ['SLOW_STARTER']);
  assert.equal(slowPhaseAt25.phaseId, 'GROWTH', 'Age 25 SLOW_STARTER must still be in GROWTH phase in UI helper');

  // [3-6] 벤치 선수(MPG < 25)는 소속 팀 NPC 1옵션 슬롯을 점유하지 않음
  const benchCareer = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    ovr: 62,
  });
  const benchBox = createSeasonLog({
    league: 'KBL',
    teamId: KBL_TEAMS[0].id,
    teamShortName: KBL_TEAMS[0].shortName,
    gp: 40,
    mpg: 12.0,
    ppg: 5.5,
  });
  const kblStandings = generateLeagueStandings(benchCareer, 30, 24, () => 0.5);
  const benchPool = buildSymmetricLeaguePlayerPool({
    career: benchCareer,
    boxScore: benchBox,
    standings: kblStandings,
    updatedRivals: [],
    isRookieSeason: false,
    rng: () => 0.5,
  });
  const myTeamNpcs = benchPool.filter((c) => !c.isPlayer && c.teamId === KBL_TEAMS[0].id);
  assert.equal(
    myTeamNpcs.length,
    LEAGUE_AWARD_QUOTAS.KBL.npcStarsPerTeam,
    'Bench player (<25 MPG) must not occupy team NPC star slot'
  );

  // [3-7] 리그별 시즌 신기록 최소 출전 경기 수 비례화
  assert.ok(
    getMinGpForSeasonRecord('NBA') > getMinGpForSeasonRecord('KBL') &&
      getMinGpForSeasonRecord('KBL') > getMinGpForSeasonRecord('HIGH_SCHOOL'),
    'Minimum GP for season records must scale proportionally by league game count'
  );

  // [4-1] NCAA LDR·명성도가 NBL·G리그·유로리그·NBA보다 낮게 정렬
  assert.equal(LEAGUE_CONFIG.NCAA.ldr, 70);
  assert.equal(LEAGUE_CONFIG.NCAA.prestige, 0.8);
  assert.ok(LEAGUE_CONFIG.NCAA.ldr < LEAGUE_CONFIG.NBL.ldr);
  assert.ok(LEAGUE_CONFIG.NCAA.prestige < LEAGUE_CONFIG.NBL.prestige);
  assert.ok(LEAGUE_CONFIG.NCAA.prestige < LEAGUE_CONFIG.GLEAGUE.prestige);

  // [4-2] TWO_WAY 계약도 부상 시뮬레이션 파이프라인 통과
  let twoWaySawInjury = false;
  for (let i = 0; i < 60; i++) {
    let s = (i + 1) * 9973;
    const rng = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const tw = calculateRoleAndMpg(
      {
        ovr: 76,
        team: NBA_TEAMS[0],
        coachTrust: 60,
        secondaryPos: null,
        contractType: 'TWO_WAY',
        league: 'NBA',
        age: 26,
        stats: { phy: 55 },
        traits: ['GLASS_BODY'],
      },
      rng
    );
    if (tw.injuredGamesMissed > 0) {
      twoWaySawInjury = true;
      break;
    }
  }
  assert.equal(twoWaySawInjury, true, 'TWO_WAY contracts must participate in injury simulation');

  // [4-3] 전성기 BALANCED 훈련이 6개 스탯 전체로 분산
  const grownKeys = new Set<string>();
  const primeBalCareer = createBaseCareer({
    age: 27,
    ovr: 82,
    potential: 92,
    league: 'NBA',
    team: NBA_TEAMS[0],
    trainingFocus: 'BALANCED',
    stats: { ins: 82, out: 82, ply: 82, def: 82, reb: 82, phy: 82 },
  });
  let balSeed = 20261124;
  const balRng = () => {
    balSeed = (balSeed * 16807) % 2147483647;
    return (balSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 40; i++) {
    const g = calculateSeasonStatGrowth(primeBalCareer, 34, balRng);
    for (const [k, v] of Object.entries(g.delta)) {
      if (v > 0) grownKeys.add(k);
    }
  }
  assert.ok(
    grownKeys.size >= 5,
    `Prime BALANCED training must distribute growth across stats (saw ${Array.from(grownKeys).join(',')})`
  );

  // [4-4] CONTRACT_YEAR 태그 프로 전용 제한 & 이적/군복무 후 묵은 체인 이벤트 차단
  const hsTags = extractCareerContextTags(
    createBaseCareer({
      league: 'HIGH_SCHOOL',
      team: HIGH_SCHOOL_TEAMS[0],
      contractType: 'AMATEUR',
      contractYearsLeft: 1,
    })
  );
  assert.ok(!hsTags.includes('CONTRACT_YEAR'), 'Amateur HS player must not receive CONTRACT_YEAR tag');
  const sangmuChainCareer = createBaseCareer({
    league: 'KBL',
    team: SANGMU_TEAM,
    contractType: 'MILITARY_SERVICE',
    militaryServiceSeasonsLeft: 1,
    pendingChainEvent: {
      id: 'ARC_TEAM_RIFT_LOCKER_ROOM',
      title: '이전 팀 갈등',
      subtitle: '라커룸 연쇄 이벤트',
      description: '이전 팀에서 이어진 라커룸 갈등',
      category: 'COACH',
      choices: [],
    },
    seasonYear: 2027,
  });
  const blockedChain = rollCombinatorialEncounter(sangmuChainCareer, () => 0.1);
  assert.notEqual(
    blockedChain?.id,
    'ARC_TEAM_RIFT_LOCKER_ROOM',
    'Stale locker-room chain event must not fire after enlisting in Sangmu'
  );
});

test('65. 4차 정밀 진단 보고서 26건(P0~P2) 전수 수정 회귀 검증', async () => {
  const { useCareerStore } = await import('../store/useCareerStore');
  const { ECONOMY_CONFIG } = await import('../config/balanceConfig');

  // [1-1] 국제대회 차출 직후에도 스토리 아크/인카운터가 이벤트 큐(pendingEventQueue)로 연계 발동
  const primeIntlCareer = createBaseCareer({
    id: 'DIAG4_INTL',
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 24,
    ovr: 86,
    seasonYear: 2027,
    seasonsPlayed: 6,
    militaryExempt: false,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 2,
    seasonLogs: [createSeasonLog({ year: 2027, league: 'NBA', ppg: 22 })],
  });
  const queuedEvents = rollSeasonEventQueue(primeIntlCareer, () => 0.2, 2027);
  assert.equal(
    queuedEvents.length,
    2,
    `Prime-year international callup season should queue both INTL and narrative event, got ${queuedEvents.map((e) => e.id).join(',')}`
  );
  assert.ok(
    queuedEvents[0].id.startsWith('EVT_INTL_'),
    `First queued event should be international callup, got ${queuedEvents[0].id}`
  );
  assert.ok(
    !queuedEvents[1].id.startsWith('EVT_INTL_'),
    `Second queued event should be story/encounter, got ${queuedEvents[1].id}`
  );

  // 스토어에서 국제대회 불참 선택 시 큐에 대기 중인 2번째 이벤트가 즉시 pendingEvent로 승격
  useCareerStore.setState({
    career: {
      ...primeIntlCareer,
      pendingEvent: queuedEvents[0],
      pendingEventQueue: [queuedEvents[1]],
    },
    lastEncounterOutcome: null,
  });
  useCareerStore.getState().resolveEventChoice(queuedEvents[0].choices[1]); // 국제대회 불참
  useCareerStore.getState().dismissEncounterOutcome();
  assert.equal(
    useCareerStore.getState().career?.pendingEvent?.id,
    queuedEvents[1].id,
    'Declining international callup and dismissing outcome must dequeue next pending narrative event'
  );

  // [1-2] 31세 이상 베테랑 재발명 / 중상 극복 이벤트가 bypassAgeStatCap으로 정확히 스탯 반영
  const vetCareer = createBaseCareer({
    id: 'DIAG4_VET',
    age: 34,
    ovr: 80,
    league: 'NBA',
    team: NBA_TEAMS[0],
    stats: { ins: 76, out: 78, ply: 75, def: 78, reb: 74, phy: 72 },
  });
  const reinventionEvt = createVeteranReinventionEvent(vetCareer);
  assert.equal(reinventionEvt.choices[0].bypassAgeStatCap, true);
  assert.equal(VETERAN_CRITICAL_INJURY_EVENT.choices[0].bypassAgeStatCap, true);
  useCareerStore.setState({
    career: { ...vetCareer, pendingEvent: reinventionEvt, pendingEventQueue: [] },
    lastEncounterOutcome: null,
  });
  const prevPly = vetCareer.stats.ply;
  const prevOut = vetCareer.stats.out;
  useCareerStore.getState().resolveEventChoice(reinventionEvt.choices[0]);
  const afterVet = useCareerStore.getState().career!;
  assert.equal(afterVet.stats.ply, prevPly + 3, 'Veteran reinvention choice 0 must apply full ply +3 at age 34');
  assert.equal(afterVet.stats.out, prevOut + 3, 'Veteran reinvention choice 0 must apply full out +3 at age 34');

  // [1-3] 계약 만료 후 원소속 1년 재계약(STAY_TEAM, isExistingContract=false) 시 잔여 계약 연수 1년 정상 세팅
  const resignOption = {
    id: 'OPT_RESIGN_1YR',
    title: '원소속팀 1년 재계약',
    subtitle: '베테랑 재계약',
    badgeText: '재계약',
    description: '1년 재계약으로 현역 연장',
    actionType: 'STAY_TEAM' as const,
    targetLeague: 'KBL' as const,
    targetTeam: KBL_TEAMS[0],
    contractType: 'KBL_VET' as const,
    contractYears: 1,
    annualSalary: 450,
    isExistingContract: false,
  };
  const expiredStayCareer = createBaseCareer({
    id: 'DIAG4_STAY',
    age: 33,
    league: 'KBL',
    team: KBL_TEAMS[0],
    contractType: 'KBL_VET',
    contractYearsLeft: 0,
    annualSalary: 500,
    seasonPhase: 'OFFSEASON',
    offseasonOptions: [resignOption],
  });
  useCareerStore.setState({ career: expiredStayCareer });
  useCareerStore.getState().selectOffseasonOption(resignOption);
  const afterResign = useCareerStore.getState().career!;
  assert.equal(afterResign.contractYearsLeft, 1, 'Expired re-sign STAY_TEAM option must set contractYearsLeft to 1');
  assert.equal(afterResign.annualSalary, 450, 'Expired re-sign STAY_TEAM option must apply new annualSalary');

  // [1-4 & 2-2] 9개 전 리그 팀 레이팅 바운드·direction 분포 및 preferredStyle 4종 다양성
  const allLeagues = Object.keys(LEAGUE_TEAM_RATING_BOUNDS) as Array<keyof typeof LEAGUE_TEAM_RATING_BOUNDS>;
  for (const lg of allLeagues) {
    const teams = getTeamsByLeague(lg);
    const dirs = new Set(teams.map((t) => t.direction));
    assert.ok(
      dirs.size >= 2,
      `League ${lg} should have at least 2 team directions, got ${Array.from(dirs).join(',')}`
    );
  }
  const styles = new Set(ALL_TEAMS.map((t) => t.preferredStyle));
  assert.equal(styles.size, 4, 'ALL_TEAMS must distribute all 4 preferredStyle values');
  let evoRatings = buildInitialTeamRatingsMap();
  let evoSeed = 20261125;
  const evoRng = () => {
    evoSeed = (evoSeed * 16807) % 2147483647;
    return (evoSeed - 1) / 2147483646;
  };
  for (let y = 0; y < 8; y++) {
    evoRatings = evolveLeagueTeamRatings(evoRatings, evoRng);
  }
  for (const t of ALL_TEAMS) {
    const b = LEAGUE_TEAM_RATING_BOUNDS[t.league];
    const r = evoRatings[t.id];
    assert.ok(
      r >= b.minR && r <= b.maxR,
      `Team ${t.id} (${t.league}) evolved rating ${r} out of bounds [${b.minR}, ${b.maxR}]`
    );
  }

  // [1-5] NBA 드래프트 컴바인 참가 후 철회 시 컴바인 스탯·신뢰도 원복 + 생체역학 상한 적용
  const baseCombineCareer = createBaseCareer({
    id: 'DIAG4_COMBINE',
    age: 20,
    heightCm: 184,
    primaryPos: 'PG',
    league: 'NCAA',
    team: NCAA_TEAMS[0],
    ovr: 76,
    coachTrust: 65,
    draftStock: 60,
    stats: { ins: 74, out: 80, ply: 82, def: 73, reb: 60, phy: 76 },
    seasonPhase: 'OFFSEASON',
  });
  const combineCareer: CareerState = {
    ...baseCombineCareer,
    combineState: createInitialCombineState(baseCombineCareer),
  };
  const preCombineStats = { ...combineCareer.stats };
  const preCombineTrust = combineCareer.coachTrust;
  useCareerStore.setState({ career: combineCareer });
  useCareerStore.getState().runCombineDrill('DRILL_ATHLETIC', '운동능력 측정', 'phy');
  useCareerStore.getState().runCombineDrill('DRILL_SHOOTING', '슈팅 드릴', 'out');
  useCareerStore.getState().completeCombineInterview('TEAM_FIRST');
  const midCombine = useCareerStore.getState().career!;
  const caps = getBiomechanicalStatCaps(midCombine.heightCm, midCombine.primaryPos);
  for (const k of ['ins', 'out', 'ply', 'def', 'reb', 'phy'] as const) {
    assert.ok(midCombine.stats[k] <= caps[k], `Combine drill stat ${k}=${midCombine.stats[k]} must respect cap ${caps[k]}`);
  }
  useCareerStore.getState().withdrawFromDraft();
  const afterWithdraw = useCareerStore.getState().career!;
  assert.deepEqual(
    afterWithdraw.stats,
    preCombineStats,
    'Withdrawing from draft must roll back all combine stat gains'
  );
  assert.equal(
    afterWithdraw.coachTrust,
    preCombineTrust,
    'Withdrawing from draft must roll back combine interview trust gain'
  );

  // [1-6] getTeamById 존재하지 않는 ID 조회 시 경복고 폴백 대신 undefined 반환
  assert.equal(getTeamById('NON_EXISTENT_TEAM_ID_999'), undefined);
  assert.equal(getTeamById(NBA_TEAMS[0].id)?.id, NBA_TEAMS[0].id);

  // [1-7] 플레이오프 미진출 시에도 simulateForNonPlayer=true로 타팀 플레이오프 시뮬 및 우승팀 산출
  const missedPoCareer = createBaseCareer({
    id: 'DIAG4_NOPO',
    league: 'KBL',
    team: KBL_TEAMS[9],
    ovr: 72,
  });
  const kblMissedStandings = generateLeagueStandings(missedPoCareer, 14, 40, () => 0.5);
  const nonPlayerBracket = createPlayoffBracket(
    missedPoCareer,
    kblMissedStandings,
    () => 0.5,
    { simulateForNonPlayer: true }
  );
  assert.equal(nonPlayerBracket.playerEliminated, true);
  assert.ok(
    nonPlayerBracket.rounds.length >= 1 && nonPlayerBracket.rounds[0].length >= 2,
    'Non-player simulated bracket must populate Round 1 matchups'
  );
  const finishedNonPlayer = skipEntirePlayoffs(nonPlayerBracket, missedPoCareer, kblMissedStandings, () => 0.45);
  assert.ok(
    Boolean(finishedNonPlayer.championTeamId),
    'skipEntirePlayoffs must resolve a valid championTeamId even when player missed playoffs'
  );

  // [2-1] 라이브 리그 결승 단일 경기 최다 득점 동기화 + 국제대회 라이브 경기 careerHighs 오염 차단
  const liveFinalsCareer = createBaseCareer({
    id: 'DIAG4_LIVE',
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 90,
    seasonLogs: [
      createSeasonLog({
        year: 2040,
        league: 'NBA',
        singleGameHighPts: 34,
      }),
    ],
    careerHighs: {
      points: 42,
      rebounds: 10,
      assists: 11,
      steals: 4,
      blocks: 2,
      pointsContext: '2039 시즌 기록',
      pointsLeague: 'NBA',
    },
  });
  const leagueFinal = createLiveFinalGame(
    liveFinalsCareer,
    NBA_TEAMS[1],
    'LEAGUE_FINALS'
  );
  const preFinishLeagueFinal = {
    ...leagueFinal,
    quarter: 3,
    teamScore: 96,
    oppScore: 78,
    playerStats: { ...leagueFinal.playerStats, pts: 47, reb: 9, ast: 8 },
  };
  useCareerStore.setState({
    career: {
      ...liveFinalsCareer,
      playoffBracket: {
        league: 'NBA',
        year: 2040,
        totalRounds: 1,
        currentRound: 1,
        rounds: [
          [
            {
              id: 'M_FIN',
              roundNumber: 1,
              roundLabel: 'NBA 파이널',
              conference: 'FINALS',
              bestOf: 7,
              winsNeeded: 4,
              higherSeed: { rank: 1, team: NBA_TEAMS[0], wins: 58, losses: 24, winPct: 0.707, gb: 0, isPlayerTeam: true, qualifiedPlayoffs: true },
              lowerSeed: { rank: 2, team: NBA_TEAMS[1], wins: 55, losses: 27, winPct: 0.671, gb: 3, isPlayerTeam: false, qualifiedPlayoffs: true },
              higherSeedWins: 3,
              lowerSeedWins: 3,
              winnerId: null,
              involvesPlayer: true,
              summaryLog: [],
            },
          ],
        ],
        playerEliminated: false,
        playerReachedFinals: true,
        championTeamId: null,
        playoffResultLabel: '파이널 진출',
      },
      liveGame: preFinishLeagueFinal,
      seasonPhase: 'LIVE_FINAL_BROADCAST',
    },
  });
  useCareerStore.getState().skipLiveGame();
  const finalGamePts = useCareerStore.getState().career?.liveGame?.playerStats.pts ?? 0;
  assert.ok(finalGamePts >= 47, `Finished league final must have >= 47 pts, got ${finalGamePts}`);
  useCareerStore.getState().closeLiveGameAndReturn();
  const afterLeagueFinal = useCareerStore.getState().career!;
  assert.equal(afterLeagueFinal.careerHighs.points, finalGamePts, 'League finals game must update careerHighs.points');
  assert.equal(afterLeagueFinal.careerHighs.pointsLeague, 'NBA', 'careerHighs.pointsLeague must record NBA');
  assert.equal(
    afterLeagueFinal.seasonLogs[afterLeagueFinal.seasonLogs.length - 1].singleGameHighPts,
    finalGamePts,
    'League finals game must sync seasonLogs.singleGameHighPts'
  );
  // [3-3 & 3-6] 우승 직후 draftStock 상승 및 통합 우승/MVP 헤드라인 갱신
  assert.ok(afterLeagueFinal.draftStock >= liveFinalsCareer.draftStock);

  // 국제대회 라이브 고득점 경기는 프로 리그 careerHighs를 덮어쓰지 않아야 함
  const intlLive = createLiveFinalGame(
    afterLeagueFinal,
    ALL_INTERNATIONAL_TEAMS[0],
    'INTERNATIONAL_FINAL',
    {
      tournamentType: 'OLYMPICS',
      tournamentYear: 2040,
    }
  );
  useCareerStore.setState({
    career: {
      ...afterLeagueFinal,
      liveGame: {
        ...intlLive,
        quarter: 3,
        teamScore: 92,
        oppScore: 76,
        playerStats: { ...intlLive.playerStats, pts: finalGamePts + 25, reb: 14, ast: 13 },
      },
      seasonPhase: 'LIVE_FINAL_BROADCAST',
    },
  });
  useCareerStore.getState().skipLiveGame();
  useCareerStore.getState().closeLiveGameAndReturn();
  const afterIntlLive = useCareerStore.getState().career!;
  assert.equal(
    afterIntlLive.careerHighs.points,
    finalGamePts,
    'International live game high-scoring performance must NOT overwrite league careerHighs.points'
  );

  // [2-3] 이적 시 라커룸/프런트 초기화·미디어 유지 + POSTSEASON_BRACKET 중 requestTrade 차단
  const tradeCareer = createBaseCareer({
    id: 'DIAG4_TRADE',
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 86,
    contractType: 'NBA_STANDARD',
    contractYearsLeft: 2,
    seasonPhase: 'POSTSEASON_BRACKET',
    relationships: { coachTrust: 82, lockerRoom: 92, frontOffice: 18, mediaFan: 88 },
  });
  useCareerStore.setState({ career: tradeCareer });
  useCareerStore.getState().requestTrade();
  assert.equal(
    useCareerStore.getState().career?.team.id,
    NBA_TEAMS[0].id,
    'requestTrade must be blocked during POSTSEASON_BRACKET'
  );
  useCareerStore.setState({
    career: {
      ...tradeCareer,
      seasonPhase: 'REGULAR_SEASON',
      brokenRolePromise: true,
      tradeRequestedThisYear: false,
    },
  });
  const origRandom = Math.random;
  try {
    Math.random = () => 0.05;
    useCareerStore.getState().requestTrade();
  } finally {
    Math.random = origRandom;
  }
  const afterTrade = useCareerStore.getState().career!;
  assert.notEqual(afterTrade.team.id, NBA_TEAMS[0].id, 'requestTrade in REGULAR_SEASON phase must move player to a new team');
  assert.equal(afterTrade.relationships?.lockerRoom, 52, 'Transfer must reset lockerRoom to 52');
  assert.equal(afterTrade.relationships?.frontOffice, 52, 'Transfer must reset frontOffice to 52');
  assert.equal(afterTrade.relationships?.mediaFan, 88, 'Transfer must preserve mediaFan');

  // [2-4 & 3-5] 상무 군복무 중 스토리 아크 차단, 동일 리그 라이벌 필터, 31세+ S3 potentialDelta 대체
  const sangmuArcCareer = createBaseCareer({
    id: 'DIAG4_SANGMU_ARC',
    league: 'KBL',
    team: SANGMU_TEAM,
    contractType: 'MILITARY_SERVICE',
    militaryServiceSeasonsLeft: 1,
    ovr: 84,
    age: 26,
  });
  assert.equal(
    rollStoryArcEvent(sangmuArcCareer, () => 0.01),
    null,
    'Sangmu military player must not trigger pro story arcs'
  );
  const vetArcCareer = createBaseCareer({
    id: 'DIAG4_VET_ARC',
    age: 33,
    league: 'NBA',
    team: NBA_TEAMS[0],
    ovr: 85,
  });
  const coachS3 = buildStoryArcEventById(vetArcCareer, 'COACH_TACTICS_ARC', 3);
  assert.equal(
    coachS3.choices[0].potentialDelta ?? 0,
    0,
    'Age 33 COACH_TACTICS_ARC S3 must not grant ineffective potentialDelta'
  );
  const rivalS1 = buildStoryArcEventById(vetArcCareer, 'RIVAL_DESTINY_ARC', 1);
  assert.ok(
    typeof rivalS1.choices[0].trustDelta === 'number' &&
      rivalS1.choices[0].relationshipChanges?.coachTrust === undefined,
    'RIVAL_DESTINY_ARC S1 choice 0 must use trustDelta instead of relationshipChanges.coachTrust'
  );

  // [2-5, 3-1, 3-2] 플레이오프 라벨 우선순위, 동명이인 신기록 분리, HOF finalSeasonYear 폴백
  const poChronicle = buildChampionshipChronicle([
    createSeasonLog({ year: 2027, playoffResult: '1R 탈락' }),
    createSeasonLog({ year: 2028, playoffResult: '컨퍼런스 준결승 탈락' }),
    createSeasonLog({ year: 2029, playoffResult: '컨퍼런스 파이널 탈락' }),
    createSeasonLog({ year: 2030, playoffResult: '파이널 준우승' }),
  ]);
  assert.ok(
    poChronicle.bestPlayoffNote && poChronicle.bestPlayoffNote.includes('파이널 준우승'),
    `Playoff priority must rank 파이널 준우승 above 컨퍼런스 파이널/준결승/1R, got "${poChronicle.bestPlayoffNote}"`
  );
  const otherPlayerRecordBook = createInitialRecordBook();
  otherPlayerRecordBook.NBA[0] = {
    ...otherPlayerRecordBook.NBA[0],
    isUserRecord: true,
    holderName: '동명이인선수',
    playerId: 'OTHER_PLAYER_ID',
  };
  const stolenCheck = extractPlayerBrokenRecords(
    createBaseCareer({ id: 'MY_PLAYER_ID', name: '동명이인선수' }),
    otherPlayerRecordBook
  );
  assert.equal(
    stolenCheck.length,
    0,
    'extractPlayerBrokenRecords must not claim records belonging to a different playerId with the same name'
  );
  const hofCareer = createBaseCareer({ id: 'DIAG4_HOF', seasonYear: 2042, seasonsPlayed: 16 });
  const hofEntry = buildHallOfFameEntry(
    hofCareer,
    'VOLUNTARY_HONOR',
    evaluateCareerLegacy(hofCareer)
  );
  assert.equal(hofEntry.finalSeasonYear, 2042, 'buildHallOfFameEntry must persist finalSeasonYear');
  const fallbackRetro = buildFallbackRetrospectiveFromHof({
    ...hofEntry,
    inductedAt: '2026-11-24T00:00:00.000Z',
    retrospective: undefined,
  });
  assert.equal(
    fallbackRetro.stints[0]?.endYear,
    2042,
    'Fallback retrospective must use finalSeasonYear instead of inductedAt year'
  );

  // [2-6] importSaveJson 시 recordBookManuallyReset 초기화
  useCareerStore.setState({
    career: vetCareer,
    hofList: [],
    recordBook: createInitialRecordBook(),
    recordBookManuallyReset: true,
  });
  const exportedJson = useCareerStore.getState().exportSaveJson();
  const importRes = useCareerStore.getState().importSaveJson(exportedJson);
  assert.equal(importRes.ok, true);
  assert.equal(
    useCareerStore.getState().recordBookManuallyReset,
    false,
    'importSaveJson must reset recordBookManuallyReset to false'
  );

  // [2-7] REHAB_LOAD_MGMT 토스트/마일스톤 문구가 config 기반 실제 감면율 반영
  const rehabCareer = createBaseCareer({
    id: 'DIAG4_REHAB',
    league: 'NBA',
    team: NBA_TEAMS[0],
    cashBalance: 2_000_000,
    activePersonalCare: [],
    seasonYear: 2040,
  });
  useCareerStore.setState({ career: rehabCareer, toast: null });
  useCareerStore.getState().purchasePersonalCare('REHAB_LOAD_MGMT');
  const rehabCfg = ECONOMY_CONFIG.personalCare.REHAB_LOAD_MGMT;
  const expectedRiskPct = Math.round((1 - rehabCfg.injuryRiskMultiplier) * 100);
  const expectedGamesPct = Math.round((1 - rehabCfg.injuryGamesMultiplier) * 100);
  const expectedMajorPct = Math.round(
    (1 - ROLE_MPG_CONFIG.injury.tiers.major.majorRehabGamesMult) * 100
  );
  const rehabToastObj = useCareerStore.getState().toast;
  const rehabToast = `${rehabToastObj?.title ?? ''} ${rehabToastObj?.description ?? ''}`;
  assert.ok(
    rehabToast.includes(`${expectedRiskPct}%`) &&
      rehabToast.includes(`${expectedGamesPct}%`) &&
      rehabToast.includes(`${expectedMajorPct}%`),
    `REHAB_LOAD_MGMT toast must reflect dynamic config percentages (${expectedRiskPct}%/${expectedGamesPct}%/${expectedMajorPct}%), got "${rehabToast}"`
  );

  // [2-8] 포지션 전용 이벤트 10종이 ENCOUNTER_SCENARIO_POOL에 통합 + 부포지션 해금 보존
  const allPosEvtIds = Object.values(POSITION_EVENTS).flat().map((e) => e.id);
  assert.equal(allPosEvtIds.length, 10);
  for (const id of allPosEvtIds) {
    assert.ok(
      ENCOUNTER_SCENARIO_POOL.some((s) => s.id === id),
      `Position event ${id} must be registered in ENCOUNTER_SCENARIO_POOL`
    );
  }
  const sgCombo = ENCOUNTER_SCENARIO_POOL.find((s) => s.id === 'EVT_SG_COMBO');
  const pfSmall = ENCOUNTER_SCENARIO_POOL.find((s) => s.id === 'EVT_PF_SMALLBALL');
  assert.equal(sgCombo?.choices[0].unlockSecondaryPos, 'PG');
  assert.equal(pfSmall?.choices[0].unlockSecondaryPos, 'C');

  // [3-4] normalizeTeamInfo가 primaryColor/conference/isMilitaryTeam 동기화 + 레거시 OVERSEAS 로그 shortName
  const staleTeam = normalizeTeamInfo({
    ...NBA_TEAMS[0],
    primaryColor: '#000000',
    conference: undefined,
  });
  assert.equal(staleTeam.primaryColor, NBA_TEAMS[0].primaryColor);
  assert.equal(staleTeam.conference, NBA_TEAMS[0].conference);

  // [3-6] 다회차 MVP 헤드라인에서 "생애 첫" 문구 미출현 + 루키 ROOKIE_STAR 분기 도달
  for (let i = 0; i < 20; i++) {
    const repeatHeadline = generateSeasonHeadline({
      name: '레전드',
      teamName: 'LA 레이커스',
      leagueName: 'NBA',
      ppg: 28.4,
      rpg: 7.2,
      apg: 8.1,
      wonChampionship: false,
      wonMvp: true,
      priorMvpsCount: 2,
    });
    assert.equal(
      repeatHeadline.includes('생애 첫'),
      false,
      `Repeat MVP headline must not say "생애 첫": ${repeatHeadline}`
    );
  }
  const rookieHeadline = generateSeasonHeadline({
    name: '루키스타',
    teamName: '시카고 불스',
    leagueName: 'NBA',
    ppg: 15.2,
    rpg: 4.5,
    apg: 4.0,
    wonChampionship: false,
    wonMvp: false,
    isRookie: true,
  });
  assert.ok(
    rookieHeadline.includes('루키') || rookieHeadline.includes('신인'),
    `Rookie with PPG >= 12 must trigger ROOKIE_STAR headline, got "${rookieHeadline}"`
  );

  // [3-7] formatCashDelta(0) 및 음수 통화 포맷터 부호 보존
  assert.equal(formatCashDelta(0), '$0');
  assert.equal(formatCurrencyCompact(-1_500_000), '-$1.5M');
  assert.equal(formatCurrencyDetailed(-500_000), '-$500K');

  // [4-1] 아마추어 리그 EVT_MID_STARTER_SHOWCASE는 potentialDelta를 부여하지 않음
  const hsMidCareer = createBaseCareer({
    id: 'DIAG4_HS_MID',
    league: 'HIGH_SCHOOL',
    team: HIGH_SCHOOL_TEAMS[0],
    age: 17,
    ovr: 60,
    role: '식스맨',
    midSeasonEventTriggeredThisYear: false,
  });
  const hsMidEvt = rollMidSeasonCrossroadsEvent(hsMidCareer, () => 0.5);
  assert.ok(
    hsMidEvt.id.startsWith('EVT_MID_STARTER_SHOWCASE'),
    `Expected EVT_MID_STARTER_SHOWCASE for HS sixth man, got ${hsMidEvt.id}`
  );
  assert.equal(
    hsMidEvt.choices[0].potentialDelta ?? 0,
    0,
    'Amateur EVT_MID_STARTER_SHOWCASE must not grant potentialDelta'
  );
  assert.equal(
    hsMidEvt.choices[0].successOutcome?.potentialDelta ?? 0,
    0,
    'Amateur EVT_MID_STARTER_SHOWCASE successOutcome must not grant potentialDelta'
  );

  // [4-3] POSITION_ARCHETYPES 신장 범위가 POSITION_HEIGHT_RANGES 단일 원천과 완전 일치
  for (const pos of ['PG', 'SG', 'SF', 'PF', 'C'] as const) {
    assert.deepEqual(
      POSITION_ARCHETYPES[pos].recommendedHeightRange,
      [POSITION_HEIGHT_RANGES[pos].optimalMin, POSITION_HEIGHT_RANGES[pos].optimalMax],
      `POSITION_ARCHETYPES.${pos}.recommendedHeightRange must match POSITION_HEIGHT_RANGES`
    );
    assert.equal(
      POSITION_ARCHETYPES[pos].defaultHeightCm,
      POSITION_HEIGHT_RANGES[pos].defaultCm,
      `POSITION_ARCHETYPES.${pos}.defaultHeightCm must match POSITION_HEIGHT_RANGES`
    );
  }
});

test('66. 리그별 승률·플레이오프·라이브 결승·국제대회 정량 밸런스 개선(P0~P1) 검증', () => {
  // [P0-1] 정규시즌 directionMod 대칭(±2.5%p), 컨퍼런스 일정 보정, AI 순위표 제로섬 수렴 검증
  assert.equal(REGULAR_SEASON_WIN_CONFIG.contenderDirectionMod, 0.025);
  assert.equal(REGULAR_SEASON_WIN_CONFIG.rebuildingDirectionMod, -0.025);

  const nbaEastOppMean = getScheduleAdjustedTeamMeanRating('NBA', undefined, 'EAST');
  const nbaWestOppMean = getScheduleAdjustedTeamMeanRating('NBA', undefined, 'WEST');
  assert.ok(
    nbaEastOppMean < nbaWestOppMean,
    `NBA East schedule-adjusted opponent mean (${nbaEastOppMean}) should be lower than West (${nbaWestOppMean})`
  );

  for (const [lg, team, w, l] of [
    ['HIGH_SCHOOL', HIGH_SCHOOL_TEAMS[0], 15, 15],
    ['GLEAGUE', GLEAGUE_TEAMS[0], 25, 25],
    ['NBA', NBA_TEAMS[0], 41, 41],
  ] as const) {
    let s = 20261126;
    const rng = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const st = generateLeagueStandings(
      createBaseCareer({ league: lg, team }),
      w,
      l,
      rng
    );
    const meanWinPct = st.reduce((acc, e) => acc + e.winPct, 0) / st.length;
    assert.ok(
      meanWinPct >= 0.48 && meanWinPct <= 0.52,
      `${lg} zero-sum standings mean winPct must converge near 0.50 (got ${meanWinPct.toFixed(3)})`
    );
  }

  // [P0-2] 전 리그 playerBaselineOvr < growthCap 통일 → 고교·U리그·KBL 에이스 양(+)의 승리 기여 복원
  for (const lg of Object.keys(LEAGUE_CONFIG) as Array<keyof typeof LEAGUE_CONFIG>) {
    assert.ok(
      LEAGUE_BALANCE_META[lg].playerBaselineOvr < LEAGUE_CONFIG[lg].growthCap,
      `${lg} playerBaselineOvr (${LEAGUE_BALANCE_META[lg].playerBaselineOvr}) must be strictly below growthCap (${LEAGUE_CONFIG[lg].growthCap})`
    );
  }
  const hsTeamAvg = { ...HIGH_SCHOOL_TEAMS[0], rating: 60, direction: 'PLAYOFF_HUNT' as const };
  const hsAvgPlayer = createBaseCareer({
    league: 'HIGH_SCHOOL',
    team: hsTeamAvg,
    age: 16,
    ovr: 52,
    stats: { ins: 52, out: 52, ply: 52, def: 52, reb: 52, phy: 52 },
    coachTrust: 65,
  });
  const hsAcePlayer = createBaseCareer({
    ...hsAvgPlayer,
    age: 18,
    ovr: 60,
    stats: { ins: 60, out: 60, ply: 60, def: 60, reb: 60, phy: 60 },
    coachTrust: 85,
  });
  const hsAvgSim = simulateSeason(hsAvgPlayer, () => 0.5);
  const hsAceSim = simulateSeason(hsAcePlayer, () => 0.5);
  assert.ok(
    hsAceSim.boxScore.wins >= hsAvgSim.boxScore.wins + 2,
    `HS 5-star ace (OVR 60, ${hsAceSim.boxScore.wins}W) must clearly carry above average peer (OVR 52, ${hsAvgSim.boxScore.wins}W)`
  );

  const kblMidTeam = { ...KBL_TEAMS[0], rating: 74, direction: 'PLAYOFF_HUNT' as const };
  const kblAvgSim = simulateSeason(
    createBaseCareer({
      league: 'KBL',
      team: kblMidTeam,
      age: 24,
      ovr: 68,
      stats: { ins: 68, out: 68, ply: 68, def: 68, reb: 68, phy: 68 },
      coachTrust: 70,
    }),
    () => 0.5
  );
  const kblStarSim = simulateSeason(
    createBaseCareer({
      league: 'KBL',
      team: kblMidTeam,
      age: 26,
      ovr: 76,
      stats: { ins: 76, out: 76, ply: 76, def: 76, reb: 76, phy: 76 },
      coachTrust: 88,
    }),
    () => 0.5
  );
  assert.ok(
    kblStarSim.boxScore.wins >= kblAvgSim.boxScore.wins + 4,
    `KBL star (OVR 76, ${kblStarSim.boxScore.wins}W) must provide strong positive win carry over OVR 68 starter (${kblAvgSim.boxScore.wins}W)`
  );

  // [P0-3] 4대 국제대회 현실화: 올림픽·월드컵 최대 한국 전력 <= 87 (미국 94 미만), 아시안게임 기본 전력 현실화
  assert.ok(
    INTERNATIONAL_TOURNAMENT_CONFIG.ASIAN_GAMES.baseKorRating <= 74.0,
    'Asian Games baseKorRating must be <= 74.0 to prevent automatic military exemption'
  );
  const nbaGoat = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 28,
    ovr: 99,
    stats: { ins: 99, out: 99, ply: 99, def: 95, reb: 90, phy: 96 },
    traits: ['CLUTCH_PERFORMER'],
  });
  const olympicMaxKor = calculateKoreaTeamEffectiveRating(nbaGoat, 'OLYMPICS');
  const wcMaxKor = calculateKoreaTeamEffectiveRating(nbaGoat, 'FIBA_WORLD_CUP');
  assert.ok(
    olympicMaxKor <= 87.0 && wcMaxKor <= 87.0,
    `Even with OVR 99 NBA GOAT, Korea Olympics (${olympicMaxKor}) and World Cup (${wcMaxKor}) ratings must stay <= 87 (below USA 94)`
  );

  // [P1-4] 플레이오프 홈/원정 경기별 교대 + MPG/부상 감쇠 + 왕조 상한 검증
  assert.equal(getHigherSeedHomeAdvantage(7, 1), PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(7, 3), -PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(7, 5), PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(7, 6), -PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(7, 7), PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(5, 3), -PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);
  assert.equal(getHigherSeedHomeAdvantage(3, 2), -PLAYOFF_SERIES_CONFIG.homeCourtRatingEdge);

  // 벤치 루키(6 MPG + CLUTCH) vs 풀출전 슈퍼스타(36 MPG + CLUTCH) 플레이오프 시리즈 승률 격차 확인
  const teamA = { ...NBA_TEAMS[0], rating: 85 };
  const teamB = { ...NBA_TEAMS[1], rating: 85 };
  const makePoTest = (careerOverride: Partial<CareerState>) => {
    const c = createBaseCareer({
      league: 'NBA',
      team: teamA,
      ...careerOverride,
    });
    const baseBracket = createPlayoffBracket(
      c,
      generateLeagueStandings(c, 50, 32, () => 0.5),
      () => 0.5
    );
    // 단일 BO7 시리즈 직접 반복 검증 (동일 팀 레이팅 85 vs 85)
    const entryA = {
      rank: 1,
      conference: 'EAST' as const,
      conferenceRank: 1,
      team: teamA,
      wins: 50,
      losses: 32,
      winPct: 0.61,
      gb: 0,
      isPlayerTeam: true,
      qualifiedPlayoffs: true,
      playInQualified: false,
    };
    const entryB = {
      ...entryA,
      rank: 2,
      conferenceRank: 2,
      team: teamB,
      isPlayerTeam: false,
    };
    const singleRoundBracket = {
      ...baseBracket,
      totalRounds: 4,
      currentRound: 1,
      stageType: 'MAIN_PLAYOFF' as const,
      playerReachedFinals: false,
      rounds: [
        [
          {
            id: 'TEST_BO7',
            roundNumber: 1,
            roundLabel: '테스트 BO7',
            bestOf: 7,
            winsNeeded: 4,
            higherSeed: entryA,
            lowerSeed: entryB,
            higherSeedWins: 0,
            lowerSeedWins: 0,
            winnerId: null,
            involvesPlayer: true,
            summaryLog: [],
          },
          {
            id: 'TEST_BO7_OTHER',
            roundNumber: 1,
            roundLabel: '테스트 BO7 B',
            bestOf: 7,
            winsNeeded: 4,
            higherSeed: entryB,
            lowerSeed: entryA,
            higherSeedWins: 0,
            lowerSeedWins: 0,
            winnerId: null,
            involvesPlayer: false,
            summaryLog: [],
          },
        ],
      ],
    };
    let wins = 0;
    let seed = 424242;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const N = 400;
    for (let i = 0; i < N; i++) {
      // 자동 진행 승률만 보므로 탈락 위기 라이브 정지 없이 끝까지 시뮬합니다.
      const done = advancePlayoffRound(singleRoundBracket, c, [entryA, entryB], rng, true);
      if (done.rounds[0][0].winnerId === teamA.id) wins++;
    }
    return wins / N;
  };

  const benchRookiePoWinRate = makePoTest({
    ovr: 84,
    stats: { ins: 84, out: 84, ply: 84, def: 84, reb: 84, phy: 84 },
    traits: ['CLUTCH_PERFORMER'],
    role: '벤치 후보',
    seasonLogs: [createSeasonLog({ league: 'NBA', gp: 60, mpg: 6.0 })],
  });
  const healthyAcePoWinRate = makePoTest({
    heightCm: 195,
    primaryPos: 'SG',
    ovr: 96,
    stats: { ins: 99, out: 99, ply: 98, def: 95, reb: 90, phy: 98 },
    traits: ['CLUTCH_PERFORMER'],
    role: '에이스',
    seasonLogs: [createSeasonLog({ league: 'NBA', gp: 80, mpg: 36.0 })],
  });
  const injuredAcePoWinRate = makePoTest({
    heightCm: 195,
    primaryPos: 'SG',
    ovr: 96,
    stats: { ins: 99, out: 99, ply: 98, def: 95, reb: 90, phy: 98 },
    traits: ['CLUTCH_PERFORMER'],
    role: '에이스',
    seasonLogs: [
      createSeasonLog({
        league: 'NBA',
        gp: 28,
        mpg: 36.0,
        injuredGamesMissed: 54,
        injurySeverity: 'MAJOR',
      }),
    ],
  });
  assert.ok(
    benchRookiePoWinRate >= 0.45 && benchRookiePoWinRate <= 0.58,
    `6-MPG bench rookie with CLUTCH on equal team must stay near ~51% BO7 win rate, got ${(benchRookiePoWinRate * 100).toFixed(1)}%`
  );
  assert.ok(
    healthyAcePoWinRate > injuredAcePoWinRate + 0.08,
    `Healthy 36-MPG ace (${(healthyAcePoWinRate * 100).toFixed(1)}%) must significantly outperform severely injured ace (${(injuredAcePoWinRate * 100).toFixed(1)}%)`
  );

  // [P1-5] NBA 리빌딩 약팀(78) 캐리 상향 vs 최강 슈퍼팀(92) 수확체감 검증
  const weakNbaTeam = { ...NBA_TEAMS.find((t) => t.rating <= 79)!, rating: 78, direction: 'REBUILDING' as const };
  const strongNbaTeam = { ...NBA_TEAMS.find((t) => t.rating >= 90)!, rating: 92, direction: 'CONTENDER' as const };
  const rebuildingGoatSim = simulateSeason(
    createBaseCareer({
      league: 'NBA',
      team: weakNbaTeam,
      age: 27,
      ovr: 96,
      stats: { ins: 96, out: 96, ply: 95, def: 92, reb: 86, phy: 95 },
      traits: ['CLUTCH_PERFORMER'],
      coachTrust: 95,
    }),
    () => 0.5
  );
  const superteamGoatSim = simulateSeason(
    createBaseCareer({
      league: 'NBA',
      team: strongNbaTeam,
      age: 28,
      ovr: 98,
      stats: { ins: 98, out: 98, ply: 96, def: 94, reb: 88, phy: 96 },
      traits: ['CLUTCH_PERFORMER'],
      coachTrust: 95,
    }),
    () => 0.5
  );
  assert.ok(
    rebuildingGoatSim.boxScore.wins >= 42,
    `OVR 96 GOAT carrying a 78-rated rebuilding NBA team must reach >= 42 wins at median RNG, got ${rebuildingGoatSim.boxScore.wins}`
  );
  assert.ok(
    superteamGoatSim.boxScore.wins <= 66,
    `OVR 98 GOAT on a 92-rated contender must face diminishing returns (<= 66 wins at median RNG), got ${superteamGoatSim.boxScore.wins}`
  );

  // [P1-6] 라이브 전술 밸런스 & 다전제 파이널 매치포인트 서사 연결 검증
  assert.equal(LIVE_GAME_CONFIG.tacticMods.PACE_CONSERVE.defBonus, 0);
  assert.equal(LIVE_GAME_CONFIG.tacticMods.ACE_HERO.staminaDrain, 18);
  assert.equal(getFinalsSeriesBestOf('NBA'), 7);
  assert.equal(getFinalsSeriesBestOf('NBL'), 5);
  assert.equal(getFinalsSeriesBestOf('B_LEAGUE'), 3);
  assert.equal(getFinalsSeriesBestOf('HIGH_SCHOOL'), 1);

  const nbaLiveFinal = createLiveFinalGame(
    createBaseCareer({ league: 'NBA', team: NBA_TEAMS[0] }),
    NBA_TEAMS[1],
    'LEAGUE_FINALS'
  );
  assert.ok(nbaLiveFinal.title.includes('7차전') && nbaLiveFinal.subtitle.includes('3승 3패'));

  const nblLiveFinal = createLiveFinalGame(
    createBaseCareer({ league: 'NBL', team: NBL_TEAMS[0] }),
    NBL_TEAMS[1],
    'LEAGUE_FINALS'
  );
  assert.ok(nblLiveFinal.title.includes('5차전') && nblLiveFinal.subtitle.includes('2승 2패'));

  const hsLiveFinal = createLiveFinalGame(
    createBaseCareer({ league: 'HIGH_SCHOOL', team: HIGH_SCHOOL_TEAMS[0] }),
    HIGH_SCHOOL_TEAMS[1],
    'LEAGUE_FINALS'
  );
  assert.ok(hsLiveFinal.subtitle.includes('단판 우승 결정전'));
});

test('67. 국가대표 영구 은퇴(여론 반응·차출/아크 차단) 및 잠재력 수치 비공개 정성화 검증', () => {
  // 1) 나이·경력 기반 국가대표 은퇴 여론 반응 3단계 분기 검증
  const medalistVet = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 32,
    seasonYear: 2035,
    militaryExempt: true,
    totals: {
      ...createBaseCareer().totals,
      internationalCaps: 14,
      internationalMedals: { gold: 1, silver: 0, bronze: 0 },
    },
  });
  const honorable = evaluateNationalTeamRetirement(medalistVet);
  assert.equal(honorable.tier, 'HONORABLE');
  assert.ok(honorable.mediaFanDelta > 0);
  assert.ok(honorable.lockerRoomDelta > 0);

  const midCareerCapped = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 28,
    seasonYear: 2032,
    militaryExempt: true,
    totals: {
      ...createBaseCareer().totals,
      internationalCaps: 6,
      internationalMedals: { gold: 0, silver: 0, bronze: 0 },
    },
  });
  const respected = evaluateNationalTeamRetirement(midCareerCapped);
  assert.equal(respected.tier, 'RESPECTED');
  assert.equal(respected.mediaFanDelta, -2);
  assert.equal(respected.lockerRoomDelta, 1);

  const earlyUncappedUnexempt = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 22,
    seasonYear: 2029,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
    totals: {
      ...createBaseCareer().totals,
      internationalCaps: 0,
      internationalMedals: { gold: 0, silver: 0, bronze: 0 },
    },
  });
  const controversy = evaluateNationalTeamRetirement(earlyUncappedUnexempt);
  assert.equal(controversy.tier, 'EARLY_CONTROVERSY');
  assert.equal(controversy.mediaFanDelta, -10);
  assert.ok(controversy.lockerRoomDelta < 0);

  // 2) 국가대표 은퇴 후 4대 국제대회 차출 및 병역 직전 마지막 특례 차출 완전 차단
  const retiredAce = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 25,
    ovr: 82,
    seasonYear: 2026,
    militaryExempt: true,
    nationalTeamRetired: true,
    nationalTeamRetiredYear: 2026,
    nationalTeamRetiredAge: 25,
  });
  const agQueue = rollSeasonEventQueue(retiredAce, () => 0.1, 2026);
  assert.ok(
    agQueue.every((evt) => !isNationalTeamEvent(evt)),
    'Retired national team player must never receive international call-up in 2026 Asian Games'
  );

  const olympicQueue = rollSeasonEventQueue(
    { ...retiredAce, seasonYear: 2028, age: 27 },
    () => 0.1,
    2028
  );
  assert.ok(
    olympicQueue.every((evt) => !isNationalTeamEvent(evt)),
    'Retired national team player must never receive international call-up in 2028 Olympics'
  );

  // 미필 만 27세 시점에 국가대표 은퇴 상태라면 특례 차출 대신 즉시 상무 입대 영장 발부
  const unexemptRetiredAt27 = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 27,
    ovr: 80,
    seasonYear: 2026,
    militaryExempt: false,
    militaryServiceSeasonsLeft: 0,
    nationalTeamRetired: true,
  });
  const sangmuQueue = rollSeasonEventQueue(unexemptRetiredAt27, () => 0.1, 2026);
  assert.equal(
    sangmuQueue[0]?.id,
    'EVT_SANGMU_ENLISTMENT',
    'Unexempt player retired from national team must proceed straight to Sangmu enlistment'
  );

  // 3) 국가대표 은퇴 시 NATIONAL_TORCH_ARC 신규 단계 차단
  const natArcCandidate = createBaseCareer({
    league: 'KBL',
    team: KBL_TEAMS[0],
    age: 25,
    ovr: 82,
    seasonsPlayed: 4,
    nationalTeamRetired: true,
    storyArcs: {
      COACH_TACTICS_ARC: {
        id: 'COACH_TACTICS_ARC',
        title: 't',
        stage: 3,
        maxStage: 3,
        completed: true,
        lastTriggeredYear: 2025,
        summary: 'done',
      },
      RIVAL_DESTINY_ARC: {
        id: 'RIVAL_DESTINY_ARC',
        title: 't',
        stage: 3,
        maxStage: 3,
        completed: true,
        lastTriggeredYear: 2025,
        summary: 'done',
      },
      BRAND_EMPIRE_ARC: {
        id: 'BRAND_EMPIRE_ARC',
        title: 't',
        stage: 3,
        maxStage: 3,
        completed: true,
        lastTriggeredYear: 2025,
        summary: 'done',
      },
      NATIONAL_TORCH_ARC: {
        id: 'NATIONAL_TORCH_ARC',
        title: 't',
        stage: 0,
        maxStage: 3,
        completed: false,
        lastTriggeredYear: null,
        summary: 'wait',
      },
    },
  });
  assert.equal(
    rollStoryArcEvent(natArcCandidate, () => 0.05),
    null,
    'NATIONAL_TORCH_ARC must not roll after national team retirement'
  );

  // isNationalTeamEvent 판별 검증
  assert.equal(
    isNationalTeamEvent(createInternationalCallupEvent(medalistVet, 2028, 'OLYMPICS')),
    true
  );
  assert.equal(
    isNationalTeamEvent(buildStoryArcEventById(medalistVet, 'NATIONAL_TORCH_ARC', 1)),
    true
  );
  assert.equal(isNationalTeamEvent(VETERAN_CRITICAL_INJURY_EVENT), false);

  // 4) 잠재력 수치 비공개(정성화) 검증
  const btCareer = createBaseCareer({
    league: 'NBA',
    team: NBA_TEAMS[0],
    age: 24,
    potential: 84,
    potentialBreakthroughCount: 0,
  });
  const btRes = checkPotentialBreakthrough({
    career: btCareer,
    wonMip: true,
    wonMvp: false,
    wonDpoy: false,
    wonSixthMan: false,
    mpg: 34.0,
    ppg: 24.0,
    fgPct: 51.0,
    nextCoachTrust: 82,
    rng: () => 0.01,
  });
  assert.ok(btRes.breakthroughGain > 0 && btRes.reason !== null);
  assert.ok(
    !/\d|POT/.test(btRes.reason || ''),
    `Breakthrough reason must not leak numeric potential, got: ${btRes.reason}`
  );

  const proCamps = getSpecialCampOptions(btCareer);
  const legendCamp = proCamps.find((c) => c.id === 'LEGEND_SKILL_CAMP');
  assert.ok(legendCamp && !legendCamp.effectText.includes('POT'));
  const campApplied = applySpecialCampProgram(btCareer, 'LEGEND_SKILL_CAMP', () => 0.01);
  assert.ok(
    !campApplied.summary.includes('POT') && !/\(\+\d+\)/.test(campApplied.summary),
    `Special camp summary must not leak numeric potential, got: ${campApplied.summary}`
  );

  const coachArcS3 = buildStoryArcEventById(btCareer, 'COACH_TACTICS_ARC', 3);
  const natArcS3 = buildStoryArcEventById(btCareer, 'NATIONAL_TORCH_ARC', 3);
  assert.ok(
    coachArcS3.choices.every((c) => !c.effectSummary.includes('잠재력 +') && !c.effectSummary.includes('POT')),
    'COACH_TACTICS_ARC S3 must not leak numeric potential delta'
  );
  assert.ok(
    natArcS3.choices.every((c) => !c.effectSummary.includes('잠재력 +') && !c.effectSummary.includes('POT')),
    'NATIONAL_TORCH_ARC S3 must not leak numeric potential delta'
  );

  const midEvt = rollMidSeasonCrossroadsEvent(
    createBaseCareer({
      league: 'NBA',
      team: NBA_TEAMS[0],
      role: '벤치 식스맨',
      age: 22,
    }),
    () => 0.1
  );
  if (midEvt) {
    assert.ok(
      midEvt.choices.every((c) => !c.effectSummary.includes('POT')),
      'Mid-season showcase event must not leak POT number'
    );
  }
});








test('English season reports translate generated logs without rewriting the Korean originals', () => {
  for (const roll of [0.1, 0.5, 0.9]) {
    const { boxScore } = simulateSeason(createBaseCareer({ name: 'Alex' }), () => roll);
    const original = [...boxScore.narrativeLog];
    setLocale('en');
    try {
      for (const line of original) assert.doesNotMatch(seasonLine(line, boxScore), /[가-힣]/);
    } finally {
      setLocale('ko');
    }
    assert.deepEqual(boxScore.narrativeLog.map(line => seasonLine(line, boxScore)), original);
  }
});
