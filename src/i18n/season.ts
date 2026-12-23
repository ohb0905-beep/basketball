import type { SeasonBoxScore } from '../types/game';
import { generatedName, awardSummary } from './awards';
import { display } from './display';
import { getLocale } from './index';

// Rebuild the season report from the saved box score, including older Korean logs.
export function seasonLine(line: string, season: SeasonBoxScore): string {
  if (getLocale() !== 'en') return line;
  if (line.startsWith('MVP 투표 · ') && season.mvpRace?.length) {
    return 'MVP · ' + awardSummary(line, season.mvpRace[0], season.playerMvpRank);
  }
  if (line.startsWith('신인왕 투표 · ') && season.royRace?.length) {
    return 'Rookie of the Year · ' + awardSummary(line, season.royRace[0], season.playerRoyRank);
  }
  const team = display(season.teamShortName);
  if (line.startsWith('정규시즌 순위 · ')) {
    const rank = season.teamRank ? ` · No. ${season.teamRank} overall` : '';
    const result = season.playoffResult ? ' · ' + display(season.playoffResult) : '';
    return `${team} finished ${season.wins}–${season.losses}${rank}${result}`;
  }
  if (line.startsWith('시즌 최다 득점:')) return `You scored a season-high ${season.singleGameHighPts} points for ${team}.`;
  if (line.includes('소속으로 정규시즌 평균')) return `${team} · ${season.ppg} PPG · ${season.rpg} RPG · ${season.apg} APG`;
  if (line.startsWith('정규시즌 MVP:')) return `You won the regular season MVP award in ${display(season.leagueName)}.`;
  if (line.startsWith('올스타 선정:')) return `You made the All-Star team in ${display(season.leagueName)}.`;
  if (line.startsWith('수상 · 올-')) {
    const tier = line.includes('퍼스트') ? 'First' : line.includes('세컨드') ? 'Second' : 'Third';
    return `All-League ${tier} Team`;
  }
  if (line.startsWith('수상 · ')) {
    if (line.includes('DPOY')) return 'Defensive Player of the Year';
    if (line.includes('6MOY')) return 'Sixth Man of the Year';
    if (line.includes('MIP')) return 'Most Improved Player';
  }
  if (/^(장기 중상|중등도 부상|경미한 부상) /.test(line)) {
    const count = season.injuredGamesMissed;
    return `${display(season.injuryLabel || 'Injury')} · Missed ${count} ${count === 1 ? 'game' : 'games'}`;
  }
  if (line.startsWith('중상 후유증')) return line.replace(/^.*\((PHY [^)]+)\).*$/, 'Lasting injury effects · $1');
  if (line.startsWith('노장 로드매니지먼트')) return `You rested on back-to-backs and averaged ${season.mpg} minutes across ${season.gp} games.`;
  if (line.startsWith('포지션 신장 부담')) return 'A height mismatch at your position hurt your efficiency.';
  if (line.startsWith('역할 미이행')) return `You averaged just ${season.mpg} minutes. You can request a trade.`;
  if (line.startsWith('신규 특성 획득 · ')) return 'New trait · ' + display(line.slice('신규 특성 획득 · '.length));
  if (line.startsWith('잠재력 한계 돌파 · ')) return display(line.slice('잠재력 한계 돌파 · '.length));
  if (line.startsWith('라이벌 매치업')) {
    return line.replace(/^.*동기 (.+?)\((.+?)\) 평균 ([\d.]+)점 ([\d.]+)리바운드 ([\d.]+)도움 .*대비 (.+)점\)$/,
      (_, name, club, pts, reb, ast, gap) =>
        `Draft rival · ${generatedName(name)} (${display(club)}) · ${pts} PPG (${gap} vs. you) · ${reb} RPG · ${ast} APG`);
  }
  return display(line);
}
