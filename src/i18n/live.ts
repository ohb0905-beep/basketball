import type { InternationalTournamentRecord, LiveCourtPlay, LiveGameState } from '../types/game';
import { getLocale } from './index';
import { display } from './display';

export function liveTitle(game: LiveGameState): string {
  if (getLocale() !== 'en') return game.title;
  if (game.gameType === 'CONF_FINALS_GAME7') return 'Conference finals · Game 7';
  if (game.gameType === 'LEAGUE_FINALS' || game.gameType === 'PLAYOFF_ELIMINATION') {
    const series = game.finalsContext;
    const round = game.gameType === 'LEAGUE_FINALS' ? 'Finals' : 'Playoffs';
    if (!series) return round;
    const stakes = { CLINCH: 'Chance to clinch', ELIMINATION: 'Must win', WINNER_TAKES_ALL: 'Winner takes all' };
    return `${round} · Game ${series.gameNo} · ${stakes[series.kind]}`;
  }
  const event = display(game.internationalTournamentName || '아시안게임');
  const stage = game.gameType === 'INTERNATIONAL_BRONZE' ? 'Bronze medal game' : 'Gold medal game';
  return [game.internationalTournamentYear, event, stage].filter(Boolean).join(' · ');
}

export function livePlay(play: Pick<LiveCourtPlay, 'type' | 'text' | 'shotPoints' | 'courtBadge'>, name: string): string {
  if (getLocale() !== 'en') return play.text;
  switch (play.type) {
    case 'THREE_MAKE': return `${name} knocks down a three.`;
    case 'TWO_MAKE': return `${name} scores inside the arc.`;
    case 'FT': return `${name} hits ${play.shotPoints === 2 ? 'both free throws' : 'a free throw'}.`;
    case 'MISS': return `${name} misses ${play.text.includes('3점') ? 'from deep' : 'the shot'}.`;
    case 'ASSIST': return `${name} sets up a teammate for ${play.shotPoints === 3 ? 'three' : 'the basket'}.`;
    case 'STEAL': return `${name} comes up with a steal.`;
    case 'BLOCK': return `${name} blocks the shot!`;
    case 'FOUL': return `${name} fouls out.`;
    case 'OPP_SCORE': return 'The opponents score.';
    case 'TEAM_TICK':
      if (play.text.includes('종료')) return 'End of the period.';
      return play.text.includes('마지막 포제션') ? 'One possession left.' : 'The teams trade possessions.';
    case 'CLUTCH':
      if (play.courtBadge === 'STOP') return `${name} gets the stop!`;
      if (play.courtBadge?.startsWith('-')) return 'The opponents score in the closing seconds.';
      if (!play.shotPoints) return 'The last shot won’t fall.';
      return play.courtBadge?.startsWith('AST') ? `${name} finds a teammate for the clutch basket!` : `${name} scores with seconds left!`;
  }
}

export function clutchSituation(game: LiveGameState) {
  if (getLocale() !== 'en') return game.clutchSituationText;
  const action = game.teamScore > game.oppScore ? 'Get a stop to seal the win.'
    : game.teamScore === game.oppScore ? 'You have the ball and a chance to win.' : 'You need a basket to stay in the game.';
  return `14.2 seconds left in the fourth. ${action}`;
}

export function liveResult(game: LiveGameState) {
  const result = game.finalOutcome;
  if (!result || getLocale() !== 'en') return result?.headline;
  const winner = display((result.won ? game.playerTeam : game.opponentTeam).shortName);
  const score = [game.teamScore, game.oppScore].sort((a, b) => b - a).join('–');
  const honors = result.wonFinalsMvp ? ' · Finals MVP' : result.wonTournamentMvp ? ' · Tournament MVP' : '';
  return `${winner} win ${score} · ${game.playerStats.pts} PTS · ${game.playerStats.reb} REB · ${game.playerStats.ast} AST${honors}`;
}

export function internationalSummary(record: InternationalTournamentRecord) {
  if (getLocale() !== 'en') return record.summaryHeadline;
  const wins = record.matches.filter(match => match.won).length;
  return `Team Korea · ${wins}–${record.matches.length - wins} · ${display(record.tournamentName)}`;
}
