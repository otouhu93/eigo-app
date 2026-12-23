import { describe, expect, it } from 'vitest';
import { applyAnswer, dayOf, replay } from '../src/model/schedule';
import type { Log } from '../src/model/types';
import { answer, flag, jst, MIN } from './helpers';

describe('復習の時期', () => {
  it('新しいカードは、覚えた=10 分後、忘れた=1 分後にもう一度出す', () => {
    const at = jst('2026-12-17 08:30');
    const good = applyAnswer(undefined, answer('w:a', at, 3));
    const again = applyAnswer(undefined, answer('w:a', at, 1));
    expect(good.short && again.short).toBe(true);
    expect(good.dueAt - at).toBe(10 * MIN);
    expect(again.dueAt - at).toBe(1 * MIN);
  });

  it('日をまたぐ復習は、その日の日本時間の朝 4 時から出せる', () => {
    const at = jst('2026-12-17 18:00');
    const once = applyAnswer(undefined, answer('w:a', at, 3));
    const twice = applyAnswer(once, answer('w:a', at + 10 * MIN, 3));
    expect(twice.short).toBe(false);
    const days = twice.fsrs.scheduled_days;
    expect(days).toBeGreaterThanOrEqual(1);
    expect(twice.dueAt).toBe(jst('2026-12-17 04:00') + days * 24 * 60 * MIN);
  });

  it('朝 8 時半と夕方 6 時は、同じ日として数える（UTC では日付が違う）', () => {
    const morning = jst('2026-12-17 08:30');
    const evening = jst('2026-12-17 18:00');
    const s = applyAnswer(applyAnswer(undefined, answer('w:a', morning, 3)), answer('w:a', evening, 3));
    expect(s.fsrs.elapsed_days).toBe(0);
    expect(dayOf(morning, 540)).toBe('2026-12-17');
  });

  it('日付は朝 4 時に変わる。夜中の 0〜4 時に答えた分は、前の日として数える', () => {
    expect(dayOf(jst('2026-12-18 00:10'), 540)).toBe('2026-12-17');
    expect(dayOf(jst('2026-12-18 03:59'), 540)).toBe('2026-12-17');
    expect(dayOf(jst('2026-12-18 04:00'), 540)).toBe('2026-12-18');
    const evening = jst('2026-12-17 22:00');
    const night = jst('2026-12-18 01:30');
    const s = applyAnswer(applyAnswer(undefined, answer('w:a', evening, 3)), answer('w:a', night, 3));
    expect(s.fsrs.elapsed_days).toBe(0);
    expect(applyAnswer(undefined, answer('w:b', night, 3)).firstDay).toBe('2026-12-17');
  });

  it('端末の時計が戻っても、計算が壊れない', () => {
    const at = jst('2026-12-17 08:30');
    let s = applyAnswer(undefined, answer('w:a', at, 3));
    s = applyAnswer(s, answer('w:a', at + 20 * MIN, 3));
    s = applyAnswer(s, answer('w:a', at - 400 * 24 * 60 * MIN, 1));
    expect(Number.isFinite(s.dueAt) && Number.isFinite(s.fsrs.stability)).toBe(true);
  });
});

describe('記録からの計算し直し', () => {
  const at = jst('2026-12-17 08:30');
  const logs: Log[] = [
    answer('w:a', at, 3),
    answer('g:be', at + MIN, 1, { q: 'q1' }),
    answer('w:a', at + 11 * MIN, 2),
    answer('g:be', at + 12 * MIN, 3, { q: 'q2' }),
    answer('w:a', at + 5 * 24 * 60 * MIN, 1),
  ];

  it('1 件ずつ進めた結果と同じになり、記録の並び順によらない', () => {
    const { states } = replay(logs);
    const a = [logs[0], logs[2], logs[4]].reduce<ReturnType<typeof applyAnswer> | undefined>(
      (s, log) => applyAnswer(s, log as never),
      undefined,
    );
    expect(states.get('w:a')).toEqual(a);
    expect(replay([...logs].reverse()).states).toEqual(states);
    expect(states.get('g:be')!.seen).toEqual(['q1', 'q2']);
  });

  it('「おかしい」の印を付けた問題への答えは、計算に入れない。取り消すと戻る', () => {
    const wrong = logs[1]!;
    const on = flag('g:be', at + 2 * MIN, 'q1', true, wrong.id);
    const marked = replay([...logs, on]);
    expect(marked.flagged).toEqual(new Set(['q1']));
    expect(marked.states.get('g:be')!.fsrs.reps).toBe(1);
    expect(marked.states.get('g:be')!.seen).toEqual(['q2']);

    const undone = replay([...logs, on, flag('g:be', at + 3 * MIN, 'q1', false)]);
    expect(undone.flagged.size).toBe(0);
    expect(undone.states).toEqual(replay(logs).states);
  });

  it('10 万件の記録でも計算できる', () => {
    const many: Log[] = [];
    for (let i = 0; i < 100_000; i++) {
      many.push(answer(`w:${i % 2500}`, at + i * 20 * MIN, i % 9 === 0 ? 1 : 3));
    }
    const start = performance.now();
    const { states } = replay(many);
    const ms = performance.now() - start;
    console.log(`10 万件の計算: ${Math.round(ms)} ms`);
    expect(states.size).toBe(2500);
  });
});
