// 読み込むファイルの確認。まちがいがあれば、画面にそのまま出せる日本語のエラーを投げる
import type { BackupFile, DeckFile, Log, Sentence } from './types';

export type AppFile = DeckFile | BackupFile;

export function parseAppFile(text: string): AppFile {
  let data: Partial<AppFile>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('ファイルの中身を読めませんでした。このアプリのファイルか確かめてください。');
  }
  if (data?.format !== 'eigo-app-data' && data?.format !== 'eigo-app-log') {
    throw new Error('このアプリのファイルではありません。');
  }
  if (data.version !== 1) {
    throw new Error(`ファイルの形式が新しいため読めません（版番号 ${data.version}）。アプリを新しくしてください。`);
  }
  if (data.format === 'eigo-app-data') checkDeck(data);
  else checkLogs(data as Partial<BackupFile>);
  return data as AppFile;
}

/** 英文を、[ ] の前・中・後ろに分ける */
export function splitBlank(en: string): [string, string, string] {
  const m = /^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/.exec(en);
  if (!m) throw new Error(`英文の [ ] が 1 組ではありません: ${en}`);
  return [m[1]!, m[2]!, m[3]!];
}

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';

function checkDeck(file: Partial<DeckFile>) {
  const fail = (where: string): never => {
    throw new Error(`問題データに誤りがあります: ${where}`);
  };
  const checkSentence = (s: Sentence, where: string) => {
    if (!isText(s?.id) || !isText(s.en) || !isText(s.ja)) fail(`${where} の文`);
    splitBlank(s.en);
  };
  const checkUnique = (keys: string[], what: string) => {
    const twice = keys.find((k, i) => keys.indexOf(k) !== i);
    if (twice !== undefined) fail(`${what}「${twice}」が 2 つあります`);
  };

  if (!isText(file.name) || !isText(file.madeAt)) fail('名前か作った日がありません');
  if (!Array.isArray(file.words) || !Array.isArray(file.grammar)) return fail('単語か文法がありません');

  for (const w of file.words) {
    if (!isText(w?.word) || !isText(w.meaning) || !Array.isArray(w.examples)) fail(`単語「${w?.word}」`);
    w.examples.forEach((s) => checkSentence(s, `単語「${w.word}」`));
  }
  for (const g of file.grammar) {
    if (!isText(g?.id) || !isText(g.title) || !isText(g.explanation) || !Array.isArray(g.questions)) {
      fail(`文法「${g?.title ?? g?.id}」`);
    }
    for (const q of g.questions) {
      checkSentence(q, `文法「${g.title}」`);
      const choices = [splitBlank(q.en)[1], ...(q.wrong ?? [])];
      if (choices.length !== 4 || !choices.every(isText) || new Set(choices).size !== 4) {
        fail(`選択肢が 4 つそろっていません（${q.id}）`);
      }
    }
  }
  checkUnique(file.words.map((w) => w.word), '単語');
  checkUnique(file.grammar.map((g) => g.id), '文法項目');
}

function checkLogs(file: Partial<BackupFile>) {
  const ok = (log: Log) =>
    isText(log?.id) &&
    Number.isFinite(log.at) &&
    Number.isFinite(log.tz) &&
    isText(log.device) &&
    /^[wg]:./.test(log.card) &&
    (log.type === 'answer' ? [1, 2, 3].includes(log.score) : log.type === 'flag' && isText(log.q));
  if (!Array.isArray(file.logs) || !file.logs.every(ok)) {
    throw new Error('学習記録のファイルが壊れています。何も読み込んでいません。');
  }
}
