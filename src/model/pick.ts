import { dayOf } from './schedule';
import type { CardKey, CardState, DeckFile, GrammarItem, Sentence, Settings, Word } from './types';

/** 「待たずに続ける」で先に出せる範囲 */
const AHEAD = 20 * 60_000;

/** 問題データを、カードの番号で引けるようにしたもの */
export interface Deck {
  file: DeckFile;
  words: Map<CardKey, Word>;
  grammar: Map<CardKey, GrammarItem>;
}

export function indexDeck(file: DeckFile): Deck {
  return {
    file,
    words: new Map(file.words.map((w) => [`w:${w.word}`, w])),
    grammar: new Map(file.grammar.map((g) => [`g:${g.id}`, g])),
  };
}

/** 「もっとやる」を押したときに、その日に始めていた新しいカードの数。ここから数え直すので、もう 1 日分が出る */
export interface More {
  /** 学習の日付。この日だけ効く */
  day: string;
  w: number;
  g: number;
}

export interface PickInput {
  deck: Deck;
  states: Map<CardKey, CardState>;
  flagged: Set<string>;
  settings: Settings;
  now: number;
  more?: More;
  /** まだ時間の来ていない「数分後」の復習も出す */
  ahead?: boolean;
  /** 直前に答えたカード */
  last?: CardKey;
  random?: () => number;
}

export type Picked =
  | { type: 'card'; key: CardKey; isNew: boolean; due: number }
  | {
      type: 'done';
      /** 次の復習の日時と数 */
      nextAt?: number;
      nextCount: number;
      /** 次の復習が「数分後にもう一度」の分か（翌日以降の復習ではなく） */
      nextShort: boolean;
      /** 「待たずに続ける」で出せる復習があるか */
      canGoAhead: boolean;
      /** 明日、新しいカードが出るか。「もっとやる」で、今日のうちに出せるかも同じ */
      newTomorrow: boolean;
    };

/** 次に出すカードを決める。期限の来た復習が先で、なくなったら新しいカード */
export function pickNext(input: PickInput): Picked {
  const { deck, states, settings, now, last, ahead } = input;
  const random = input.random ?? Math.random;

  const usable = [...states.values()]
    .filter((s) => isUsable(input, s.key))
    .sort((a, b) => a.dueAt - b.dueAt);

  // 1. 期限の来た復習。「数分後」の分は時間が大事なので先に出す
  const due = usable.filter((s) => s.dueAt <= now);
  const review = due.find((s) => s.short) ?? mix(due, (s) => s.key, random);
  if (review) return { type: 'card', key: review.key, isNew: false, due: due.length };

  // 2. 新しいカード。ここに来るのは、期限の来た復習がないときだけ
  const today = dayOf(now);
  const unseen = (keys: Iterable<CardKey>, count: number) => {
    const found: CardKey[] = [];
    for (const key of keys) {
      if (found.length >= count) break;
      if (!states.has(key) && isUsable(input, key)) found.push(key);
    }
    return found;
  };
  const base = input.more?.day === today ? input.more : { w: 0, g: 0 };
  const fresh = [
    ...unseen(deck.words.keys(), settings.newWords - (startedOn(states, today, 'w') - base.w)),
    ...unseen(deck.grammar.keys(), settings.newGrammar - (startedOn(states, today, 'g') - base.g)),
  ];
  const key = mix(fresh, (k) => k, random);
  if (key) return { type: 'card', key, isNew: true, due: 0 };

  // 3. 「待たずに続ける」を押したときだけ、20 分以内の復習を先に出す。同じカードは続けて出さない
  const soon = usable.filter((s) => s.short && s.dueAt <= now + AHEAD);
  const others = soon.filter((s) => s.key !== last);
  if (ahead && others[0]) return { type: 'card', key: others[0].key, isNew: false, due: soon.length };

  // 4. いま出せるものはない
  const next = usable[0];
  return {
    type: 'done',
    nextAt: next?.dueAt,
    nextCount: next?.short ? soon.length : usable.filter((s) => s.dueAt === next?.dueAt).length,
    nextShort: next?.short ?? false,
    canGoAhead: others.length > 0,
    newTomorrow:
      unseen(deck.words.keys(), Math.min(settings.newWords, 1)).length > 0 ||
      unseen(deck.grammar.keys(), Math.min(settings.newGrammar, 1)).length > 0,
  };
}

/** その日に始めた、新しいカードの数 */
export function startedOn(states: Map<CardKey, CardState>, day: string, kind: 'w' | 'g'): number {
  return [...states.values()].filter((s) => s.firstDay === day && s.key.startsWith(kind)).length;
}

/** 単語と文法を、残りの枚数に応じた割合で混ぜる。それぞれの中では前から順に取る */
function mix<T>(items: T[], keyOf: (item: T) => CardKey, random: () => number): T | undefined {
  const words = items.filter((item) => keyOf(item).startsWith('w:'));
  const grammar = items.filter((item) => keyOf(item).startsWith('g:'));
  const pickWord = random() * items.length < words.length;
  return pickWord ? words[0] : grammar[0];
}

/** いまの問題データで出せるカードか */
export function isUsable({ deck, flagged }: Pick<PickInput, 'deck' | 'flagged'>, key: CardKey) {
  return (
    deck.words.has(key) ||
    (deck.grammar.get(key)?.questions.some((q) => !flagged.has(q.id)) ?? false)
  );
}

/** まだ出していない文を選ぶ。全部出していたら、いちばん前に出した文にする */
export function pickSentence<T extends Sentence>(
  sentences: T[],
  seen: string[],
  flagged: Set<string>,
  random: () => number = Math.random,
): T | undefined {
  const usable = sentences.filter((s) => !flagged.has(s.id));
  const unseen = usable.filter((s) => !seen.includes(s.id));
  if (unseen.length > 0) return unseen[Math.floor(random() * unseen.length)];
  return usable.sort((a, b) => seen.indexOf(a.id) - seen.indexOf(b.id))[0];
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
