import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseAppFile } from '../src/model/files';
import { replay } from '../src/model/schedule';
import { Store, type GrammarTurn, type Turn, type WordTurn } from '../src/model/store';
import { DAY, jst, MIN, smallDeck } from './helpers';

let n = 0;
let name = '';
const open = (db = name) => Store.open(smallDeck(), db);

function card(turn: Turn): WordTurn | GrammarTurn {
  if (turn.type === 'done') throw new Error('カードではなく終わりの画面');
  return turn;
}

/** 条件に合う問題が出るまで「覚えた」で進める */
async function until(store: Store, type: 'word' | 'grammar') {
  for (;;) {
    const turn = card(store.turn());
    if (turn.type === type) return turn;
    await store.answer(turn, 3, 1000);
  }
}

beforeEach(() => {
  name = `test-${n++}`;
  vi.useFakeTimers({ toFake: ['Date'], now: jst('2026-12-17 08:30') });
});
afterEach(() => vi.useRealTimers());

describe('中断と再開', () => {
  it('答える前に閉じたら、同じ問題・同じ選択肢の並びで始まる', async () => {
    const store = await open();
    const word = await until(store, 'word');
    expect((await open()).turn()).toEqual(word);
    const grammar = (await until(store, 'grammar')) as GrammarTurn;
    const again = (await open()).turn() as GrammarTurn;
    expect(again.question.id).toBe(grammar.question.id);
    expect(again.choices).toEqual(grammar.choices);
    expect([...again.choices].sort()).toEqual(['am', 'are', 'be', 'is']);
  });

  it('答えた結果は 1 問ごとに残り、開き直すと次の問題になる', async () => {
    const store = await open();
    const first = card(store.turn());
    await store.answer(first, 3, 1234.5);
    const reopened = await open();
    expect(reopened.logCount).toBe(1);
    expect(card(reopened.turn()).key).not.toBe(first.key);
    const { logs } = await reopened.backup();
    expect(logs[0]).toMatchObject({ card: first.key, score: 3, ms: 1235, tz: 540 });
  });

  it('1 日目を終えると、次の日に続きの単語が出る', async () => {
    const store = await open();
    const seen: string[] = [];
    for (let t = store.turn(); t.type !== 'done'; t = store.turn()) {
      seen.push(t.key);
      await store.answer(t, 3, 1000);
    }
    expect(seen).toHaveLength(7);
    vi.setSystemTime(jst('2026-12-18 08:30'));
    const next: string[] = [];
    const store2 = await open();
    for (let t = store2.turn(); t.type !== 'done'; t = store2.turn()) {
      next.push(t.key);
      await store2.answer(t, 3, 1000);
    }
    // まず前の日の 7 枚の復習、それから新しい 3 単語（8 語しかない）と文法 2 つ
    expect(new Set(next.slice(0, 7))).toEqual(new Set(seen));
    expect(next.slice(7).sort()).toEqual(['g:g3', 'g:g4', 'w:w6', 'w:w7', 'w:w8']);
  });
});

describe('もっとやる', () => {
  const deck = smallDeck(20, 10);

  /** 終わりの画面が出るまで「覚えた」で進め、出てきたカードを返す */
  async function finish(store: Store) {
    const shown: string[] = [];
    for (let t = store.turn(); t.type !== 'done'; t = store.turn()) {
      shown.push(t.key);
      await store.answer(t, 3, 1000);
    }
    return shown;
  }

  it('押すたびに、今日のうちにもう 1 日分が出る。途中で閉じても残りが続く', async () => {
    const store = await Store.open(deck, name);
    const first = await finish(store);
    expect(store.turn()).toMatchObject({ type: 'done', newTomorrow: true });

    await store.addMore();
    const one = card(store.turn());
    await store.answer(one, 3, 1000);
    const reopened = await Store.open(deck, name);
    const second = [one.key, ...(await finish(reopened))];
    expect(second.filter((k) => k.startsWith('w:'))).toHaveLength(5);
    expect(second.filter((k) => k.startsWith('g:'))).toHaveLength(2);
    expect(new Set([...first, ...second]).size).toBe(14);

    await reopened.addMore();
    expect(await finish(reopened)).toHaveLength(7);
  });

  it('次の日は、設定の数に戻る', async () => {
    const store = await Store.open(deck, name);
    const first = await finish(store);
    await store.addMore();
    const second = await finish(store);

    vi.setSystemTime(jst('2026-12-18 08:30'));
    const next = await finish(await Store.open(deck, name));
    const old = new Set([...first, ...second]);
    expect(next.filter((k) => old.has(k))).toHaveLength(14);
    expect(next.filter((k) => !old.has(k))).toHaveLength(7);
  });
});

describe('2 か所で同時に開いたとき', () => {
  it('片方で進んだ分を、もう片方が読み直せる', async () => {
    const tab = await open();
    const app = await open();
    expect(await tab.refresh()).toBe(false);
    const turn = card(app.turn());
    await app.answer(turn, 3, 1000);
    expect(await tab.refresh()).toBe(true);
    expect(card(tab.turn()).key).not.toBe(turn.key);
  });
});

describe('「この問題はおかしい」', () => {
  it('以後その問題を出さず、その答えも計算に入れない。取り消せる', async () => {
    const store = await open();
    const turn = (await until(store, 'grammar')) as GrammarTurn;
    const id = await store.answer(turn, 1, 1000, 'is');
    await store.flag(turn, true, id);

    const later = (await until(await open(), 'grammar')) as GrammarTurn;
    expect(later.key).toBe(turn.key);
    expect(later.isNew).toBe(true);
    expect(later.question.id).not.toBe(turn.question.id);

    vi.setSystemTime(Date.now() + 1000);
    await store.flag(turn, false);
    const { logs } = await store.backup();
    expect(logs.filter((l) => l.type === 'flag')).toHaveLength(2);
    const { states, flagged } = replay(logs);
    expect(states.get(turn.key)!.fsrs.reps).toBe(1);
    const reopened = await open();
    expect(Reflect.get(reopened, 'states')).toEqual(states);
    expect(Reflect.get(reopened, 'flagged')).toEqual(flagged);
  });

  it('答える前に押した場合は、別の問題に替わる', async () => {
    const store = await open();
    const turn = (await until(store, 'grammar')) as GrammarTurn;
    await store.flag(turn, true);
    const next = (await until(store, 'grammar')) as GrammarTurn;
    expect(next.key).toBe(turn.key);
    expect(next.question.id).not.toBe(turn.question.id);
  });
});

describe('書き出しと読み込み', () => {
  it('別の端末に読み込むと同じ状態になる。2 回読み込んでも増えない', async () => {
    const store = await open();
    for (let i = 0; i < 4; i++) await store.answer(card(store.turn()), i === 1 ? 1 : 3, 1000);
    await store.setSettings({ newWords: 3, newGrammar: 1 });
    const file = parseAppFile(JSON.stringify(await store.backup()));
    if (file.format !== 'eigo-app-log') throw new Error();

    const other = await open(`${name}-other`);
    expect(await other.importLogs(file)).toBe(4);
    expect(await other.importLogs(file)).toBe(0);
    expect(other.settings).toEqual({ newWords: 3, newGrammar: 1 });
    expect(other.logCount).toBe(4);
    expect(Reflect.get(other, 'states')).toEqual(Reflect.get(store, 'states'));
  });

  it('2 台の記録を足し合わせられる', async () => {
    const a = await open();
    const b = await open(`${name}-b`);
    await a.answer(card(a.turn()), 3, 1000);
    vi.setSystemTime(jst('2026-12-17 09:00'));
    await b.answer(card(b.turn()), 1, 1000);
    const fromB = await b.backup();
    expect(await a.importLogs(fromB)).toBe(1);
    expect(a.logCount).toBe(2);
  });

  it('書き出しは、最初の記録か最後の書き出しから 7 日で促す。新しい記録がなければ促さない', async () => {
    const store = await open();
    const start = Date.now();
    expect(store.needsExport()).toBe(false);
    await store.answer(card(store.turn()), 3, 1000);
    expect(store.needsExport(start + 7 * DAY - MIN)).toBe(false);
    expect(store.needsExport(start + 7 * DAY)).toBe(true);

    vi.setSystemTime(start + 7 * DAY);
    await store.markExported();
    expect((await open()).needsExport(start + 20 * DAY)).toBe(false);
    vi.setSystemTime(start + 8 * DAY);
    await store.answer(card(store.turn()), 3, 1000);
    expect(store.needsExport(start + 13 * DAY)).toBe(false);
    expect(store.needsExport(start + 14 * DAY)).toBe(true);
  });

  it('問題データを入れ替えても、学習記録は残る', async () => {
    const store = await open();
    const turn = await until(store, 'word');
    await store.answer(turn, 3, 1000);
    const file = smallDeck(20, 6);
    file.name = '本番';
    await store.importDeck(parseAppFile(JSON.stringify(file)) as typeof file);
    const reopened = await open();
    expect(reopened.deck.file.name).toBe('本番');
    expect(reopened.logCount).toBe(store.logCount);
    expect(card(reopened.turn()).key).not.toBe(turn.key);
  });

  it('問題データから消えたカードは、「あと何問」に数えない。開き直しても同じ', async () => {
    const store = await open();
    for (let t = store.turn(); t.type !== 'done'; t = store.turn()) await store.answer(t, 3, 1000);
    await store.importDeck(smallDeck(3, 1));
    vi.setSystemTime(jst('2026-12-18 08:30'));
    expect(card(store.turn()).due).toBe(4);
    expect(card((await open()).turn()).due).toBe(4);
  });

  it('おかしなファイルは、理由を付けて断る', () => {
    expect(() => parseAppFile('こわれた')).toThrow('読めませんでした');
    expect(() => parseAppFile('null')).toThrow('このアプリのファイルではありません');
    expect(() => parseAppFile('{"format":"other"}')).toThrow('このアプリのファイルではありません');
    expect(() => parseAppFile('{"format":"eigo-app-data","version":2}')).toThrow('版番号 2');
    expect(() => parseAppFile('{"format":"eigo-app-log","version":1,"logs":[{"id":"x"}]}')).toThrow('壊れています');
    const deck = smallDeck();
    deck.grammar[0]!.questions[0]!.wrong = ['am', 'is', 'are'];
    expect(() => parseAppFile(JSON.stringify(deck))).toThrow('選択肢が 4 つそろっていません');
    const twice = smallDeck();
    twice.words[1]!.word = 'w1';
    expect(() => parseAppFile(JSON.stringify(twice))).toThrow('単語「w1」が 2 つあります');
  });
});
