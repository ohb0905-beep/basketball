import test from 'node:test';
import assert from 'node:assert/strict';
import type { HallOfFameEntry } from '../types/game';

test('명예의 전당: 선택한 선수만 제거', async () => {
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
  const { useCareerStore } = await import('./useCareerStore');
  const entry = (id: string, name: string) => ({ id, name }) as HallOfFameEntry;
  useCareerStore.setState({ hofList: [entry('A', '가'), entry('B', '나'), entry('C', '다')] });

  useCareerStore.getState().removeHallOfFameEntry('B');
  assert.deepEqual(useCareerStore.getState().hofList.map((e) => e.id), ['A', 'C']);

  // 없는 id는 아무것도 바꾸지 않음
  useCareerStore.getState().removeHallOfFameEntry('없음');
  assert.equal(useCareerStore.getState().hofList.length, 2);
});
