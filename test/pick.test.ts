import { describe, expect, it } from 'vitest';
import { indexDeck, pickNext, pickSentence, type PickInput } from '../src/model/pick';
import { replay } from '../src/model/schedule';
import type { CardKey, Log } from '../src/model/types';
import { answer, DAY, jst, MIN, smallDeck } from './helpers';

const now = jst('2026-12-17 08:30');

function input(logs: Log[], more: Partial<PickInput> = {}): PickInput {
  return {
    deck: indexDeck(smallDeck()),
    ...replay(logs),
    settings: { newWords: 5, newGrammar: 2 },
    now,
    ...more,
  };
}

/** 「覚えた」と答え続けて、出てきた順を集める */
function play(logs: Log[], more: Partial<PickInput> = {}, limit = 50) {
  const all = [...logs];
  const shown: CardKey[] = [];
  let at = more.now ?? now;
  while (shown.length < limit) {
    const picked = pickNext(input(all, { ...more, now: at, last: shown.at(-1) }));
    if (picked.type === 'done') return { shown, done: picked, logs: all, at };
    shown.push(picked.key);
    all.push(answer(picked.key, at, 3));
    at += 5000;
  }
  throw new Error('終わらない');
}

describe('出す順番', () => {
  it('1 日目は、単語 5 枚と文法 2 問を、前から順に混ぜて出す', () => {
    const { shown, done } = play([]);
    expect(shown.filter((k) => k.startsWith('w:'))).toEqual(['w:w1', 'w:w2', 'w:w3', 'w:w4', 'w:w5']);
    expect(shown.filter((k) => k.startsWith('g:'))).toEqual(['g:g1', 'g:g2']);
    expect(done).toMatchObject({ nextCount: 7, nextShort: true, canGoAhead: true, newTomorrow: true });
  });

  it('23 時 40 分に覚えたカードは、朝 4 時を過ぎれば出せるが、「数分後にもう一度」とは扱わない', () => {
    const night = jst('2026-12-17 23:40');
    const logs = [answer('w:w1', night, 1), ...[1, 2, 3].map((i) => answer('w:w1', night + i * 1000, i === 1 ? 1 : 3))];
    const none = { settings: { newWords: 0, newGrammar: 0 }, now: night + 5000 };
    expect(pickNext(input(logs, none))).toMatchObject({
      type: 'done',
      nextAt: jst('2026-12-18 04:00'),
      nextShort: false,
      canGoAhead: false,
    });
  });

  it('新しいカードが残っていないか、枚数を 0 にしていれば、明日は出ないと分かる', () => {
    const deck = indexDeck(smallDeck(5, 2));
    expect(play([], { deck }).done).toMatchObject({ newTomorrow: false });
    expect(play([], { settings: { newWords: 0, newGrammar: 0 } }).done).toEqual({
      type: 'done',
      nextAt: undefined,
      nextCount: 0,
      nextShort: false,
      canGoAhead: false,
      newTomorrow: false,
    });
  });

  it('期限の来た復習が残っている間は、新しいカードを出さない', () => {
    const old = [answer('w:w7', now - DAY, 3), answer('g:g4', now - DAY, 3)];
    const { shown } = play(old);
    expect(new Set(shown.slice(0, 2))).toEqual(new Set(['w:w7', 'g:g4']));
    expect(shown).toHaveLength(9);
  });

  it('「もっとやる」は、押した時点から数え直して、もう 1 日分の新しいカードを出す。次の日には効かない', () => {
    const { logs, at } = play([]);
    const more = { day: '2026-12-17', w: 5, g: 2 };
    expect(play(logs, { now: at }).shown).toEqual([]);
    expect(play(logs, { now: at, more }).shown.sort()).toEqual(['g:g3', 'g:g4', 'w:w6', 'w:w7', 'w:w8']);
    expect(play(logs, { now: at, more: { ...more, day: '2026-12-16' } }).shown).toEqual([]);
  });

  it('夜中（0〜4 時）は前の日の続きとして数え、朝 4 時を過ぎると次の日の新しいカードが出る', () => {
    const evening = ['w:w1', 'w:w2', 'w:w3', 'w:w4', 'w:w5'].map((k) => answer(k as CardKey, jst('2026-12-17 22:00'), 3));
    const newWords = (at: number) => play(evening, { now: at }).shown.filter((k) => /w[678]/.test(k));
    expect(newWords(jst('2026-12-18 01:00'))).toEqual([]);
    expect(newWords(jst('2026-12-18 04:00'))).toEqual(['w:w6', 'w:w7', 'w:w8']);
  });

  it('新しいカードの数は、その日に始めた分を引いて数える。次の日はまた出る', () => {
    const today = ['w:w1', 'w:w2', 'w:w3', 'w:w4', 'w:w5'].map((k) => answer(k as CardKey, now - MIN, 3));
    expect(play(today).shown.filter((k) => k.startsWith('w:'))).toEqual([]);
    const yesterday = today.map((log) => ({ ...log, at: log.at - DAY }));
    expect(play(yesterday).shown.filter((k) => /w[678]/.test(k))).toEqual(['w:w6', 'w:w7', 'w:w8']);
  });

  it('「待たずに続ける」なら、数分後の復習を先に出す。同じカードは続けて出さない', () => {
    const first = play([]);
    const ahead = pickNext(input(first.logs, { now: first.at, ahead: true, last: first.shown.at(-1) }));
    expect(ahead).toMatchObject({ type: 'card', key: first.shown[0], isNew: false });

    const one = [answer('w:w1', now, 1)];
    const none = { settings: { newWords: 0, newGrammar: 0 }, ahead: true };
    expect(pickNext(input(one, { ...none, now: now + 5000, last: 'w:w1' }))).toMatchObject({
      type: 'done',
      nextAt: now + MIN,
      canGoAhead: false,
    });
    expect(pickNext(input(one, { ...none, now: now + MIN, last: 'w:w1' }))).toMatchObject({ type: 'card', key: 'w:w1' });
  });

  it('問題をすべて外した文法と、問題データにない単語は出さない', () => {
    const flagged = new Set(['q:g1-1', 'q:g1-2', 'q:g1-3']);
    const { shown } = play([answer('w:消えた語', now - DAY, 3)], { flagged });
    expect(shown.filter((k) => k.startsWith('g:'))).toEqual(['g:g2', 'g:g3']);
    expect(shown).not.toContain('w:消えた語');
  });

  it('単語と文法が、残りの割合で混ざる', () => {
    const logs = [
      ...Array.from({ length: 8 }, (_, i) => answer(`w:w${i + 1}`, now - 9 * DAY, 3)),
      ...Array.from({ length: 8 }, (_, i) => answer(`w:w${i + 1}`, now - 9 * DAY + 10 * MIN, 3)),
      ...Array.from({ length: 4 }, (_, i) => answer(`g:g${i + 1}`, now - 9 * DAY, 3)),
      ...Array.from({ length: 4 }, (_, i) => answer(`g:g${i + 1}`, now - 9 * DAY + 10 * MIN, 3)),
    ];
    let grammarFirst = 0;
    for (let i = 0; i < 3000; i++) {
      const picked = pickNext(input(logs, { random: () => i / 3000 }));
      if (picked.type === 'card' && picked.key.startsWith('g:')) grammarFirst++;
    }
    expect(grammarFirst / 3000).toBeCloseTo(4 / 12, 2);
  });
});

describe('問題文の選び方', () => {
  const list = smallDeck().grammar[0]!.questions;
  it('まだ出していない文を選び、全部出したら前に出した順に戻る', () => {
    const [a, b, c] = list.map((q) => q.id) as [string, string, string];
    expect(pickSentence(list, [a, c], new Set())!.id).toBe(b);
    expect(pickSentence(list, [b, a, c], new Set())!.id).toBe(b);
    expect(pickSentence(list, [b, a, c], new Set([b]))!.id).toBe(a);
    expect(pickSentence(list, [], new Set([a, b, c]))).toBeUndefined();
  });
});
