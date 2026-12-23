import type { AwardRaceEntry } from '../types/game';
import { getLocale } from './index';
import { display } from './display';

// Only romanize names produced by the Korean player generator.
const surnames: Record<string, string> = {
  김: 'Kim', 이: 'Lee', 박: 'Park', 최: 'Choi', 정: 'Jung', 강: 'Kang', 조: 'Cho', 윤: 'Yoon',
  장: 'Jang', 임: 'Lim', 한: 'Han', 오: 'Oh', 서: 'Seo', 신: 'Shin', 권: 'Kwon', 황: 'Hwang',
};
const syllables: Record<string, string> = {
  도: 'do', 시: 'si', 주: 'ju', 민: 'min', 서: 'seo', 지: 'ji', 건: 'geon', 태: 'tae',
  승: 'seung', 현: 'hyun', 재: 'jae', 성: 'sung', 우: 'woo', 준: 'jun', 연: 'yeon', 하: 'ha',
  훈: 'hoon', 원: 'won', 혁: 'hyuk', 빈: 'bin', 호: 'ho', 영: 'young', 찬: 'chan', 결: 'gyeol',
  율: 'yul', 환: 'hwan', 진: 'jin', 석: 'seok', 규: 'gyu',
};

export function awardName({ name, isPlayer }: Pick<AwardRaceEntry, 'name' | 'isPlayer'>) {
  return isPlayer ? name : generatedName(name);
}

export function generatedName(name: string) {
  if (getLocale() !== 'en' || name.length !== 3) return name;
  const family = surnames[name[0]];
  const first = syllables[name[1]];
  const last = syllables[name[2]];
  if (!family || !first || !last) return name;
  return `${first[0].toUpperCase()}${first.slice(1)}-${last} ${family}`;
}

export function awardSummary(original: string, winner: AwardRaceEntry, rank?: number | null) {
  if (getLocale() !== 'en') return original;
  const result = winner.isPlayer ? 'You won' : `${awardName(winner)} (${display(winner.teamShortName)}) won`;
  const votes = `${result} with ${winner.firstPlaceVoteShare}% of the first-place votes.`;
  if (winner.isPlayer) return votes;
  if (original.includes('기준 미달')) return 'You didn’t play enough to qualify. ' + votes;
  return rank ? `You finished No. ${rank} in the voting. ${votes}` : votes;
}
