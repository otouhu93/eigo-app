import { expect, it } from 'vitest';
import { parseAppFile, splitBlank } from '../src/model/files';
import { sampleDeck } from '../src/sample';

const questions = sampleDeck.grammar.flatMap((g) => g.questions);
const sentences = [...questions, ...sampleDeck.words.flatMap((w) => w.examples)];

it('見本データは、読み込むファイルと同じ確認に通る', () => {
  expect(parseAppFile(JSON.stringify(sampleDeck))).toEqual(sampleDeck);
  expect(sampleDeck.grammar).toHaveLength(29);
  expect(sampleDeck.words).toHaveLength(40);
  expect(new Set(sentences.map((s) => s.id)).size).toBe(sentences.length);
});

it('英文は 12 語以下', () => {
  const long = sentences.filter((s) => s.en.split(' ').length > 12).map((s) => s.en);
  expect(long).toEqual([]);
});

it('文のはじめが空所のとき、選択肢はすべて大文字で始まる', () => {
  const bad = questions.filter((q) => {
    const [before, answer] = splitBlank(q.en);
    const upper = [answer, ...q.wrong].map((c) => /^[A-Z]/.test(c) && c !== 'I');
    return before === '' ? upper.includes(false) : upper.includes(true);
  });
  expect(bad.map((q) => q.en)).toEqual([]);
});

it('空所を埋めた文に、二重の空白や直線の引用符がない', () => {
  const bad = sentences.filter((s) => /  |'|\s[.,?]/.test(splitBlank(s.en).join('')));
  expect(bad.map((s) => s.en)).toEqual([]);
});
