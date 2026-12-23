import type { AnswerLog, CardKey, DeckFile, FlagLog, Score } from '../src/model/types';

let n = 0;
export const MIN = 60_000;
export const DAY = 24 * 60 * MIN;

/** 日本時間の日時をミリ秒にする。例: jst('2026-12-17 08:30') */
export const jst = (text: string) => Date.parse(`${text.replace(' ', 'T')}:00+09:00`);

export function answer(card: CardKey, at: number, score: Score, more: Partial<AnswerLog> = {}): AnswerLog {
  return { id: `log-${String(n++).padStart(6, '0')}`, type: 'answer', card, at, tz: 540, device: 'test', score, ms: 1000, ...more };
}

export function flag(card: CardKey, at: number, q: string, on: boolean, answerId?: string): FlagLog {
  return { id: `log-${String(n++).padStart(6, '0')}`, type: 'flag', card, at, tz: 540, device: 'test', q, on, answer: answerId };
}

/** 単語 w1〜、文法 g1〜（問題は 3 つずつ）の小さな問題データ */
export function smallDeck(words = 8, grammar = 4): DeckFile {
  return {
    format: 'eigo-app-data',
    version: 1,
    name: 'テスト',
    madeAt: '2026-12-15',
    words: Array.from({ length: words }, (_, i) => ({
      word: `w${i + 1}`,
      meaning: `意味${i + 1}`,
      examples: [{ id: `ex:w${i + 1}`, en: `This is [w${i + 1}].`, ja: '例文' }],
    })),
    grammar: Array.from({ length: grammar }, (_, i) => ({
      id: `g${i + 1}`,
      title: `文法${i + 1}`,
      explanation: '解説',
      questions: [1, 2, 3].map((k) => ({
        id: `q:g${i + 1}-${k}`,
        en: 'I [am] here.',
        ja: '私はここにいます。',
        wrong: ['is', 'are', 'be'],
      })),
    })),
  };
}
