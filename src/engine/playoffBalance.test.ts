import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAGUE_BALANCE_META, PLAYOFF_SERIES_CONFIG } from '../config/balanceConfig';
import { LEAGUE_CONFIG } from '../data/leagues';
import type { CareerState, LeagueId, PlayerStats } from '../types/game';
import { calculateOvr } from './statCalculator';
import type {
  PlayoffBracketState,
  PlayoffSeriesMatchup,
  SeasonBoxScore,
  StandingEntry,
  TeamInfo,
} from '../types/game';
import { HIGH_SCHOOL_TEAMS, NBA_TEAMS } from '../data/teams';
import { createLiveFinalGame, skipLiveGameToEnd } from './liveGameEngine';
import {
  advancePlayoffRound,
  batchAdvanceEarlyPlayoffRounds,
  resolveConfFinalsGame7InBracket,
  resolveEarlyRoundLiveGameInBracket,
} from './playoffEngine';
import {
  getDecisiveGameContext,
  resolveFinalsLiveGameInBracket,
  simulateFinalsToDecisiveGame,
} from './finalsSeries';
import { mulberry32 } from '../../scripts/seededRandom';
import {
  calculatePlayoffPlayerBonus,
  countExtraSeriesGames,
  getPlayoffSeed,
  getSeriesSeedModifiers,
} from './playoffStrength';

function careerOf(league: LeagueId, stat: number, mpg: number): CareerState {
  const stats: PlayerStats = { ins: stat, out: stat, ply: stat, def: stat, reb: stat, phy: stat };
  return {
    league,
    primaryPos: 'SG',
    heightCm: 192,
    stats,
    traits: [],
    seasonLogs: [{ league, mpg, gp: LEAGUE_CONFIG[league].games, injuredGamesMissed: 0 }],
  } as unknown as CareerState;
}

const ovrOf = (c: CareerState) => calculateOvr(c.stats, c.primaryPos, c.heightCm);

test('PO 선수 보너스: 정규시즌 기여 수준', () => {
  const nba = careerOf('NBA', 98, 34.5);
  assert.equal(ovrOf(nba), 93);
  // 경기당 승률 환산(보너스 × 기울기)으로 비교해 기울기와 무관하게 정규시즌 기여 수준을 유지
  const slope = PLAYOFF_SERIES_CONFIG.gameWinProbSlope;
  const nbaBonus = calculatePlayoffPlayerBonus(nba) * slope;
  assert.ok(nbaBonus >= 0.108 && nbaBonus <= 0.14, `NBA ${nbaBonus}`);

  const kbl = careerOf('KBL', 80, 32.5);
  assert.equal(ovrOf(kbl), 80);
  const kblBonus = calculatePlayoffPlayerBonus(kbl) * slope;
  assert.ok(kblBonus >= 0.108 && kblBonus <= 0.16, `KBL ${kblBonus}`);

  // 기준선 OVR이면 보너스는 사실상 0
  const base = careerOf('NBA', 84, 34.5);
  assert.equal(ovrOf(base), LEAGUE_BALANCE_META.NBA.playerBaselineOvr);
  assert.ok(Math.abs(calculatePlayoffPlayerBonus(base)) <= 0.5);

  const max = calculatePlayoffPlayerBonus(careerOf('NBA', 99, 38));
  assert.ok(max <= PLAYOFF_SERIES_CONFIG.maxPositivePlayerBonus);

  assert.ok(
    calculatePlayoffPlayerBonus(careerOf('NBA', 98, 34)) >
      calculatePlayoffPlayerBonus(careerOf('NBA', 98, 10))
  );
});

function entryOf(id: string, rank: number, conferenceRank?: number): StandingEntry {
  return { rank, conferenceRank, team: { id } } as unknown as StandingEntry;
}

function seriesOf(
  roundNumber: number,
  hi: StandingEntry,
  lo: StandingEntry,
  hiWins = 0,
  loWins = 0,
  winsNeeded = 4
): PlayoffSeriesMatchup {
  return {
    roundNumber,
    winsNeeded,
    higherSeed: hi,
    lowerSeed: lo,
    higherSeedWins: hiWins,
    lowerSeedWins: loWins,
  } as unknown as PlayoffSeriesMatchup;
}

function bracketOf(league: LeagueId, ...rounds: PlayoffSeriesMatchup[][]): PlayoffBracketState {
  return { league, rounds } as unknown as PlayoffBracketState;
}

test('시드 판정', () => {
  assert.equal(getPlayoffSeed(entryOf('a', 9, 3), 'NBA'), 3);
  assert.equal(getPlayoffSeed(entryOf('a', 7), 'EUROLEAGUE'), 7);
  assert.equal(getPlayoffSeed(entryOf('a', 12, 10), 'NBA'), 10);
});

test('누적 체력', () => {
  const a = entryOf('A', 1, 1);
  const b = entryOf('B', 2, 2);
  const bracket = bracketOf(
    'NBA',
    [seriesOf(1, a, entryOf('X', 8, 8), 4, 3), seriesOf(1, b, entryOf('Y', 7, 7), 4, 0)],
    [seriesOf(2, a, b)]
  );
  assert.equal(countExtraSeriesGames(bracket, 'A', 2), 3);
  assert.equal(countExtraSeriesGames(bracket, 'B', 2), 0);
  const mods = getSeriesSeedModifiers(bracket, bracket.rounds[1][0]);
  assert.ok(Math.abs(mods.hi - -1.05) < 1e-9, `hi ${mods.hi}`);
  assert.equal(mods.lo, 0);
});

test('체력 상한', () => {
  const a = entryOf('A', 1, 1);
  const bracket = bracketOf('NBA', [seriesOf(1, a, entryOf('X', 8, 8), 4, 10)], [seriesOf(2, a, entryOf('B', 2, 2))]);
  // 4-10은 비현실적이지만 추가 경기 10(14 - 4)을 만들기 위한 값
  assert.equal(countExtraSeriesGames(bracket, 'A', 2), 10);
  assert.equal(getSeriesSeedModifiers(bracket, bracket.rounds[1][0]).hi, -2.5);
});

test('하위 시드 뎁스', () => {
  const top = entryOf('T', 1, 1);
  const six = entryOf('S6', 11, 6);
  const nba = (round: number, hi: StandingEntry, lo: StandingEntry) => {
    const s = seriesOf(round, hi, lo);
    return getSeriesSeedModifiers(bracketOf('NBA', [s]), s);
  };
  assert.equal(nba(2, top, six).lo, -0.9);
  assert.equal(nba(3, top, six).lo, -1.8);
  assert.equal(nba(1, entryOf('S5', 9, 5), six).lo, 0);
  assert.equal(nba(1, entryOf('S5', 9, 5), six).hi, 0);
  const ncaa = seriesOf(2, entryOf('N2', 2), entryOf('N7', 7));
  assert.equal(getSeriesSeedModifiers(bracketOf('NCAA', [ncaa]), ncaa).lo, 0);
});

test('보정은 AI에도 똑같이', () => {
  const s = seriesOf(2, entryOf('AI1', 1, 1), entryOf('AI2', 11, 6));
  const bracket = bracketOf('NBA', [s]);
  assert.deepEqual(getSeriesSeedModifiers(bracket, s), { hi: 0, lo: -0.9 });
});

test('컨퍼런스 파이널 7차전 해결 시 AI 시리즈에도 보정 적용', () => {
  const team = (id: string) => ({ id, name: id, shortName: id, rating: 80 });
  const ent = (id: string, seed: number) =>
    ({ rank: seed, conferenceRank: seed, team: team(id) }) as unknown as StandingEntry;
  const a = ent('A', 1);
  const round1 = seriesOf(1, a, ent('X', 8), 4, 14); // A 추가 경기 14 -> -2.5
  const ai = { ...seriesOf(2, a, ent('B', 2)), involvesPlayer: false, winnerId: null, summaryLog: [] };
  const player = {
    ...seriesOf(2, ent('P', 3), ent('Q', 4), 3, 3),
    involvesPlayer: true,
    winnerId: null,
    summaryLog: [],
  };
  const bracket = {
    ...bracketOf('NBA', [round1], [ai, player]),
    currentRound: 2,
    totalRounds: 3,
  } as unknown as PlayoffBracketState;
  const career = { ...careerOf('NBA', 84, 30), team: team('P') } as unknown as CareerState;
  // 동률 레이팅, rng 0.5: 홈 1차전 상위 시드 확률 0.54(무보정) vs 0.49(보정) -> 보정 시 하위 시드가 1차전 승리
  const out = resolveConfFinalsGame7InBracket(bracket, career, [], true, '', () => 0.5);
  assert.match(out.rounds[1][0].summaryLog[0], /^1차전: B 승리/);
});

const finalsTeam = (id: string) => ({ id, name: id, shortName: id, rating: 80 });
const finalsEntry = (id: string, seed: number) =>
  ({ rank: seed, conferenceRank: seed, team: finalsTeam(id) }) as unknown as StandingEntry;

function finalsOf(league: LeagueId, hiWins: number, loWins: number, bestOf = 7) {
  const series = {
    ...seriesOf(1, finalsEntry('P', 1), finalsEntry('Q', 2), hiWins, loWins, (bestOf + 1) / 2),
    bestOf,
    involvesPlayer: true,
    winnerId: null,
    summaryLog: [],
  } as unknown as PlayoffSeriesMatchup;
  const bracket = {
    ...bracketOf(league, [series]),
    currentRound: 1,
    totalRounds: 1,
    championTeamId: null,
  } as unknown as PlayoffBracketState;
  const career = { ...careerOf(league, 84, 30), team: finalsTeam('P') } as unknown as CareerState;
  return { series, bracket, career };
}

test('결정전 판정', () => {
  const ctx = (hi: number, lo: number, bestOf = 7) =>
    getDecisiveGameContext(finalsOf('NBA', hi, lo, bestOf).series, 'P');
  assert.deepEqual(ctx(3, 2), { gameNo: 6, playerWins: 3, oppWins: 2, kind: 'CLINCH' });
  assert.equal(ctx(2, 3)?.kind, 'ELIMINATION');
  assert.deepEqual(ctx(3, 3), { gameNo: 7, playerWins: 3, oppWins: 3, kind: 'WINNER_TAKES_ALL' });
  assert.equal(ctx(2, 2), null);
  assert.deepEqual(ctx(0, 0, 1), { gameNo: 1, playerWins: 0, oppWins: 0, kind: 'WINNER_TAKES_ALL' });
});

test('결정전까지 시뮬', () => {
  const rng = mulberry32(20261126);
  for (let i = 0; i < 50; i++) {
    const { bracket, career } = finalsOf('NBA', 0, 0);
    const out = simulateFinalsToDecisiveGame(bracket, career, rng);
    const s = out.rounds[0][0];
    assert.equal(out.pendingFinalsLiveGame, true);
    assert.equal(out.championTeamId, null);
    assert.ok(getDecisiveGameContext(s, 'P'));
    assert.ok(s.higherSeedWins < 4 && s.lowerSeedWins < 4);
  }
});

test('라이브 승리 후 시리즈 계속', () => {
  const { bracket, career } = finalsOf('NBA', 2, 3);
  const out = resolveFinalsLiveGameInBracket({ ...bracket, pendingFinalsLiveGame: true }, career, [], true, '100-90');
  const s = out.bracket.rounds[0][0];
  assert.equal(out.seriesFinished, false);
  assert.equal(out.bracket.pendingFinalsLiveGame, true);
  assert.equal(s.higherSeedWins, 3);
  assert.equal(s.lowerSeedWins, 3);
  assert.equal(getDecisiveGameContext(s, 'P')?.gameNo, 7);
});

test('라이브로 우승 확정', () => {
  const { bracket, career } = finalsOf('NBA', 3, 2);
  const out = resolveFinalsLiveGameInBracket({ ...bracket, pendingFinalsLiveGame: true }, career, [], true, '100-90');
  assert.equal(out.seriesFinished, true);
  assert.equal(out.bracket.championTeamId, career.team.id);
  assert.equal(out.bracket.playoffResultLabel, '리그 우승');
  assert.equal(out.bracket.pendingFinalsLiveGame, false);
  assert.match(out.bracket.rounds[0][0].summaryLog.at(-1)!, /^6차전 실시간 중계: /);
});

test('끝난 시리즈는 다시 반영하지 않음', () => {
  const { bracket, career } = finalsOf('NBA', 3, 2);
  const done = resolveFinalsLiveGameInBracket({ ...bracket, pendingFinalsLiveGame: true }, career, [], true, '100-90');
  const again = resolveFinalsLiveGameInBracket(done.bracket, career, [], false, '90-100');
  assert.equal(again.seriesFinished, false);
  assert.equal(again.bracket, done.bracket);
});

test('라이브 패배로 탈락', () => {
  const { bracket, career } = finalsOf('NBA', 2, 3);
  const out = resolveFinalsLiveGameInBracket({ ...bracket, pendingFinalsLiveGame: true }, career, [], false, '90-100');
  assert.equal(out.seriesFinished, true);
  assert.equal(out.bracket.championTeamId, 'Q');
  assert.equal(out.bracket.playerEliminated, true);
  assert.equal(out.bracket.playoffResultLabel, '파이널 준우승');
});

test('legacy 단판 결정', () => {
  const { bracket, career } = finalsOf('NBA', 0, 0);
  const out = resolveFinalsLiveGameInBracket(bracket, career, [], true, '100-90');
  const s = out.bracket.rounds[0][0];
  assert.equal(out.seriesFinished, true);
  assert.equal(out.bracket.championTeamId, 'P');
  assert.equal(s.higherSeedWins, 4);
  assert.equal(s.lowerSeedWins, 3);
});

test('단판 결승', () => {
  const { bracket, career } = finalsOf('EUROLEAGUE', 0, 0, 1);
  const out = simulateFinalsToDecisiveGame(bracket, career, () => 0.5);
  const s = out.rounds[0][0];
  assert.equal(out.pendingFinalsLiveGame, true);
  assert.equal(s.higherSeedWins, 0);
  assert.equal(s.lowerSeedWins, 0);
  assert.equal(s.winnerId, null);
});

test('createLiveFinalGame 결정전 제목', () => {
  const { career } = finalsOf('NBA', 3, 2);
  const live = createLiveFinalGame(career, finalsTeam('Q') as unknown as TeamInfo, 'LEAGUE_FINALS', {
    finalsContext: { gameNo: 6, playerWins: 3, oppWins: 2, kind: 'CLINCH' },
  });
  assert.ok(live.title.includes('파이널 6차전'), live.title);
  assert.ok(live.title.includes('우승 매치포인트'), live.title);
  assert.ok(live.subtitle.includes('시리즈 3승 2패'), live.subtitle);
});

/** 결정전 문맥으로 끝까지 돌려 패배한 경기의 헤드라인을 구합니다. */
function lossHeadline(gameNo: number, playerWins: number, oppWins: number, kind: 'CLINCH' | 'ELIMINATION') {
  const { career } = finalsOf('NBA', playerWins, oppWins);
  for (let seed = 1; seed < 300; seed++) {
    const rng = mulberry32(seed);
    const live = createLiveFinalGame(career, finalsTeam('Q') as unknown as TeamInfo, 'LEAGUE_FINALS', {
      finalsContext: { gameNo, playerWins, oppWins, kind },
    });
    const out = skipLiveGameToEnd(live, career, rng).finalOutcome!;
    if (!out.won) return out.headline;
  }
  throw new Error('패배 시드를 찾지 못했습니다');
}

test('결정전 패배 헤드라인', () => {
  assert.match(lossHeadline(5, 3, 1, 'CLINCH'), /시리즈 3승 2패, 다음 결정전으로/);
  assert.match(lossHeadline(6, 3, 2, 'CLINCH'), /시리즈 3승 3패, 최종전으로/);
  const runnerUp = lossHeadline(5, 1, 3, 'ELIMINATION');
  assert.match(runnerUp, /^파이널 준우승/);
  assert.doesNotMatch(runnerUp, /최종전/);
});

async function loadStore() {
  if (!(globalThis as Record<string, unknown>).localStorage) {
    const mem: Record<string, string> = {};
    (globalThis as Record<string, unknown>).localStorage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => {
        mem[k] = v;
      },
      removeItem: (k: string) => {
        delete mem[k];
      },
    };
  }
  return (await import('../store/useCareerStore')).useCareerStore;
}

/** 결승(7전 4선승, 0-0)에 오른 NBA 커리어를 스토어에 넣습니다. */
async function storeAtFinals() {
  const useCareerStore = await loadStore();
  const S = () => useCareerStore.getState();
  S().resetAllGameData();
  S().startNewCareer({ name: '결승테스트', jerseyNumber: '7', heightCm: 198, primaryPos: 'SF', highSchoolTeamId: HIGH_SCHOOL_TEAMS[0].id });
  const base = S().career!;
  const [me, opp] = NBA_TEAMS;
  const entry = (team: TeamInfo, rank: number, isPlayerTeam: boolean) =>
    ({ rank, conferenceRank: 1, team, wins: 58, losses: 24, winPct: 0.7, gb: 0, isPlayerTeam, qualifiedPlayoffs: true }) as StandingEntry;
  const finals: PlayoffSeriesMatchup = {
    id: 'R4_S1',
    roundNumber: 4,
    roundLabel: 'NBA 파이널',
    conference: 'FINALS',
    bestOf: 7,
    winsNeeded: 4,
    higherSeed: entry(me, 1, true),
    lowerSeed: entry(opp, 2, false),
    higherSeedWins: 0,
    lowerSeedWins: 0,
    winnerId: null,
    involvesPlayer: true,
    summaryLog: [],
  };
  const seasonLog = {
    seasonNumber: 1, year: base.seasonYear, age: 25, league: 'NBA', leagueName: 'NBA',
    teamId: me.id, teamName: me.name, teamShortName: me.shortName, contractType: 'NBA_STANDARD',
    role: '주전', ovr: 88, gp: 80, injuredGamesMissed: 2, mpg: 34, ppg: 25, rpg: 6, apg: 5,
    spg: 1, bpg: 0.5, fgPct: 48, tpPct: 37, wins: 58, losses: 24, teamRank: 1, totalLeagueTeams: 30,
    playoffResult: '파이널 진출', wonChampionship: false, wonMvp: false, wonFinalsMvp: false,
    wonDpoy: false, wonSixthMan: false, wonMip: false, wonRookieOfYear: false, allStarSelected: true,
    allLeagueTeam: null, singleGameHighPts: 30, salaryEarned: 10000, headline: '테스트', narrativeLog: [],
  } as unknown as SeasonBoxScore;
  useCareerStore.setState({
    career: {
      ...base,
      league: 'NBA',
      team: me,
      contractType: 'NBA_STANDARD',
      contractYearsLeft: 2,
      seasonLogs: [seasonLog],
      currentStandings: [finals.higherSeed, finals.lowerSeed],
      seasonPhase: 'POSTSEASON_BRACKET',
      playoffBracket: {
        league: 'NBA',
        year: base.seasonYear,
        totalRounds: 4,
        currentRound: 4,
        rounds: [[], [], [], [finals]],
        playerEliminated: false,
        playerReachedFinals: true,
        championTeamId: null,
        playoffResultLabel: '파이널 진출',
      },
    },
  });
  return S;
}

test('스토어: 결승 시리즈 흐름', async () => {
  const S = await storeAtFinals();
  const startChamps = S().career!.totals.championships;
  S().advanceFinalsToDecisiveGame();
  assert.equal(S().career!.playoffBracket!.pendingFinalsLiveGame, true);

  for (let i = 0; i < 4 && !S().career!.playoffBracket?.championTeamId; i++) {
    S().startFinalsLiveBroadcast();
    assert.equal(S().career!.seasonPhase, 'LIVE_FINAL_BROADCAST');
    S().skipLiveGame();
    // 끝난 경기에 쿼터 진행을 다시 눌러도 결과가 두 번 반영되면 안 됩니다.
    const afterSkip = S().career!.playoffBracket;
    S().playNextLiveQuarter();
    assert.deepEqual(S().career!.playoffBracket, afterSkip);
    // 시리즈가 이어지면 우승/준우승이 아닌 시리즈 상황 헤드라인이 기사에도 남습니다.
    const headline = S().career!.liveGame!.finalOutcome!.headline;
    assert.equal(S().career!.seasonLogs.at(-1)!.narrativeLog[0], headline);
    if (afterSkip?.championTeamId) assert.match(headline, /^(챔피언십 우승|파이널 준우승)/);
    else assert.match(headline, /^파이널 \d차전 (승리 — .*결정전이 이어집니다|패배 — .*(다음 결정전|최종전)으로)/);
    S().closeLiveGameAndReturn();
    if (!S().career!.playoffBracket?.championTeamId) {
      assert.equal(S().career!.seasonPhase, 'POSTSEASON_BRACKET');
      assert.equal(S().career!.playoffBracket!.pendingFinalsLiveGame, true);
    }
  }

  const career = S().career!;
  const won = career.seasonLogs.at(-1)!.wonChampionship;
  assert.notEqual(career.seasonPhase, 'POSTSEASON_BRACKET');
  assert.equal(career.totals.championships, startChamps + (won ? 1 : 0));
});

test('스토어: 결정전 대기 중 끝까지 시뮬', async () => {
  const S = await storeAtFinals();
  const startChamps = S().career!.totals.championships;
  S().advanceFinalsToDecisiveGame();
  assert.equal(S().career!.playoffBracket!.pendingFinalsLiveGame, true);
  S().skipPlayoffsToEnd();
  // 시즌 정산 후에도 대진표는 남아 있습니다.
  const bracket = S().career!.playoffBracket!;
  assert.ok(bracket.championTeamId);
  assert.equal(bracket.pendingFinalsLiveGame, false);
  const career = S().career!;
  const won = bracket.championTeamId === career.team.id;
  assert.equal(career.seasonLogs.at(-1)!.wonChampionship, won);
  assert.equal(career.totals.championships, startChamps + (won ? 1 : 0));
});

test('PO 선수 보너스: 약팀 캐리일수록 크고 강팀도 예전보다 작아지지 않음', () => {
  const sorted = [...NBA_TEAMS].sort((a, b) => a.rating - b.rating);
  const withTeam = (team: TeamInfo) =>
    ({ ...careerOf('NBA', 98, 34.5), team }) as unknown as CareerState;
  const noTeam = calculatePlayoffPlayerBonus(careerOf('NBA', 98, 34.5));
  const weak = calculatePlayoffPlayerBonus(withTeam(sorted[0]));
  const strong = calculatePlayoffPlayerBonus(withTeam(sorted[sorted.length - 1]));
  assert.ok(weak > strong, `weak ${weak} strong ${strong}`);
  assert.ok(strong >= noTeam - 1e-9, `strong ${strong} base ${noTeam}`);
  assert.ok(weak <= PLAYOFF_SERIES_CONFIG.maxPositivePlayerBonus);
  // 기준선 선수는 팀과 관계없이 보너스가 사실상 0
  const base = { ...careerOf('NBA', 84, 34.5), team: sorted[0] } as unknown as CareerState;
  assert.ok(Math.abs(calculatePlayoffPlayerBonus(base)) <= 0.5);
});

/** NBA 2라운드짜리 대진: 1라운드에 내 시리즈(P vs Q)와 AI 시리즈(A vs B) */
function earlyRoundOf(pWins: number, qWins: number) {
  const mk = (id: string, seed: number) => finalsEntry(id, seed);
  const series = (id: string, hi: StandingEntry, lo: StandingEntry, hw: number, lw: number, mine: boolean) =>
    ({
      ...seriesOf(1, hi, lo, hw, lw),
      id,
      roundLabel: '컨퍼런스 1라운드 (8강)',
      bestOf: 7,
      involvesPlayer: mine,
      winnerId: null,
      summaryLog: [],
    }) as unknown as PlayoffSeriesMatchup;
  const P = mk('P', 1), Q = mk('Q', 8), A = mk('A', 2), B = mk('B', 7);
  const bracket = {
    ...bracketOf('NBA', [series('R1_S1', P, Q, pWins, qWins, true), series('R1_S2', A, B, 0, 0, false)]),
    year: 2030,
    currentRound: 1,
    totalRounds: 2,
    playerEliminated: false,
    playerReachedFinals: false,
    championTeamId: null,
    playoffResultLabel: '플레이오프 진출',
    stageType: 'MAIN_PLAYOFF',
  } as unknown as PlayoffBracketState;
  const career = { ...careerOf('NBA', 84, 30), team: finalsTeam('P') } as unknown as CareerState;
  return { bracket, career, standings: [P, A, B, Q] };
}

test('초반 라운드: 탈락 위기 경기 직전에 멈춤', () => {
  const rng = mulberry32(20261222);
  for (let i = 0; i < 60; i++) {
    const { bracket, career, standings } = earlyRoundOf(0, 0);
    const out = advancePlayoffRound(bracket, career, standings, rng);
    const mine = out.rounds[0][0];
    if (out.pendingEarlyRoundLiveGame) {
      assert.equal(mine.winnerId, null);
      assert.equal(out.currentRound, 1);
      const ctx = getDecisiveGameContext(mine, 'P');
      assert.ok(ctx && ctx.kind !== 'CLINCH', JSON.stringify(ctx));
      // 다른 시리즈는 끝까지 진행
      assert.ok(out.rounds[0][1].winnerId);
      // 다시 눌러도 같은 자리에서 기다림
      assert.deepEqual(advancePlayoffRound(out, career, standings, rng), out);
    } else {
      // 탈락 위기 없이 이겼다면 다음 라운드로
      assert.equal(mine.winnerId, 'P');
      assert.equal(out.currentRound, 2);
    }
  }
});

test('초반 라운드: 스킵은 멈추지 않음', () => {
  const { bracket, career, standings } = earlyRoundOf(0, 3);
  const out = advancePlayoffRound(bracket, career, standings, () => 0.99, true);
  assert.equal(out.rounds[0][0].winnerId, 'Q');
  assert.equal(out.pendingEarlyRoundLiveGame, false);
  assert.equal(out.playerEliminated, true);
});

test('초반 라운드: 일괄 진행도 탈락 위기에서 멈춤', () => {
  const { bracket, career, standings } = earlyRoundOf(1, 3);
  const out = batchAdvanceEarlyPlayoffRounds(bracket, career, standings, () => 0.5);
  assert.equal(out.pendingEarlyRoundLiveGame, true);
  assert.equal(out.rounds[0][0].higherSeedWins, 1);
  assert.equal(out.rounds[0][0].lowerSeedWins, 3);
});

test('초반 라운드 라이브: 이기면 다시 벼랑 끝, 최종전 이기면 다음 라운드', () => {
  const { bracket, career, standings } = earlyRoundOf(1, 3);
  const paused = advancePlayoffRound(bracket, career, standings, () => 0.5);
  const won = resolveEarlyRoundLiveGameInBracket(paused, career, standings, true, 'P 100:90 Q', () => 0.5);
  assert.equal(won.pendingEarlyRoundLiveGame, true);
  assert.equal(won.rounds[0][0].higherSeedWins, 2);
  assert.match(won.rounds[0][0].summaryLog.at(-1)!, /^5차전 실시간 중계: /);

  const g7 = advancePlayoffRound(earlyRoundOf(3, 3).bracket, career, standings, () => 0.5);
  const out = resolveEarlyRoundLiveGameInBracket(g7, career, standings, true, 'P 100:90 Q', () => 0.5);
  assert.equal(out.rounds[0][0].winnerId, 'P');
  assert.equal(out.currentRound, 2);
  assert.equal(out.pendingEarlyRoundLiveGame, false);
  assert.equal(out.playerEliminated, false);
  // 같은 경기가 다시 들어와도 그대로
  assert.equal(resolveEarlyRoundLiveGameInBracket(out, career, standings, false, '', () => 0.5), out);
});

test('초반 라운드 라이브: 지면 탈락하고 남은 대진은 우승팀까지 완결', () => {
  const { bracket, career, standings } = earlyRoundOf(2, 3);
  const paused = advancePlayoffRound(bracket, career, standings, () => 0.5);
  const out = resolveEarlyRoundLiveGameInBracket(paused, career, standings, false, 'P 90:100 Q', () => 0.5);
  assert.equal(out.rounds[0][0].winnerId, 'Q');
  assert.equal(out.playerEliminated, true);
  assert.ok(out.championTeamId);
  assert.equal(out.pendingEarlyRoundLiveGame, false);
});

test('createLiveFinalGame 탈락 위기 제목', () => {
  const { career } = earlyRoundOf(2, 3);
  const live = createLiveFinalGame(career, finalsTeam('Q') as unknown as TeamInfo, 'PLAYOFF_ELIMINATION', {
    finalsContext: { gameNo: 6, playerWins: 2, oppWins: 3, kind: 'ELIMINATION' },
    roundLabel: '컨퍼런스 1라운드 (8강)',
  });
  assert.equal(live.title, '컨퍼런스 1라운드 (8강) 6차전 (벼랑 끝 승부)');
  assert.match(live.subtitle, /시리즈 2승 3패, 지면 탈락/);
});

test('스토어: 초반 라운드 탈락 위기 라이브 흐름', async () => {
  const S = await storeAtFinals();
  const c = S().career!;
  const [me, opp, a, b] = NBA_TEAMS;
  const entry = (team: TeamInfo, rank: number, isPlayerTeam: boolean) =>
    ({ rank, conferenceRank: rank, team, wins: 50, losses: 32, winPct: 0.6, gb: 0, isPlayerTeam, qualifiedPlayoffs: true }) as StandingEntry;
  const mk = (id: string, hi: StandingEntry, lo: StandingEntry, hw: number, lw: number, mine: boolean): PlayoffSeriesMatchup => ({
    id, roundNumber: 1, roundLabel: '컨퍼런스 1라운드 (8강)', conference: 'EAST', bestOf: 7, winsNeeded: 4,
    higherSeed: hi, lowerSeed: lo, higherSeedWins: hw, lowerSeedWins: lw, winnerId: null, involvesPlayer: mine, summaryLog: [],
  });
  const E = [entry(me, 1, true), entry(opp, 8, false), entry(a, 2, false), entry(b, 7, false)];
  (await loadStore()).setState({ career: {
    ...c,
    currentStandings: E,
    playoffBracket: {
      league: 'NBA', year: c.seasonYear, totalRounds: 2, currentRound: 1,
      rounds: [[mk('R1_S1', E[0], E[1], 3, 3, true), mk('R1_S2', E[2], E[3], 0, 0, false)]],
      playerEliminated: false, playerReachedFinals: false, championTeamId: null,
      playoffResultLabel: '플레이오프 진출', stageType: 'MAIN_PLAYOFF',
    },
  } });
  S().batchAdvanceEarlyPlayoffs();
  assert.equal(S().career!.playoffBracket!.pendingEarlyRoundLiveGame, true);
  S().startFinalsLiveBroadcast();
  assert.equal(S().career!.seasonPhase, 'LIVE_FINAL_BROADCAST');
  assert.equal(S().career!.liveGame!.gameType, 'PLAYOFF_ELIMINATION');
  assert.match(S().career!.liveGame!.title, /7차전 \(최종전\)$/);
  S().skipLiveGame();
  const won = S().career!.liveGame!.finalOutcome!.won;
  S().closeLiveGameAndReturn();
  const after = S().career!;
  assert.equal(after.seasonPhase, 'POSTSEASON_BRACKET');
  assert.equal(after.liveGame, null);
  const bracket = after.playoffBracket!;
  assert.equal(bracket.pendingEarlyRoundLiveGame, false);
  assert.equal(bracket.rounds[0][0].winnerId, won ? me.id : opp.id);
  if (won) assert.equal(bracket.currentRound, 2);
  else {
    assert.equal(bracket.playerEliminated, true);
    assert.ok(bracket.championTeamId);
  }
});

