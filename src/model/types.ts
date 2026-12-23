import type { Card } from 'ts-fsrs';

// ---- 問題データ（1 つの JSON ファイル。形式の説明は README.md） ----

/** 文の出典。英文と訳で別々に持つ */
export interface Credit {
  /** Tatoeba の文番号 */
  id?: number;
  /** 作者名 */
  by?: string;
  license?: string;
}

export interface Sentence {
  /** 文の番号。「この問題はおかしい」はこの番号で覚える。例: "tatoeba:1234" */
  id: string;
  /** 英文。空所（単語カードでは、その単語）を [ ] で囲む */
  en: string;
  ja: string;
  enCredit?: Credit;
  jaCredit?: Credit;
  /** 田中コーパス由来の印（後で外すため） */
  tanaka?: boolean;
}

export interface Question extends Sentence {
  /** まちがいの選択肢 3 つ */
  wrong: string[];
}

export interface Word {
  word: string;
  meaning: string;
  examples: Sentence[];
}

export interface GrammarItem {
  id: string;
  title: string;
  explanation: string;
  questions: Question[];
}

export interface DeckFile {
  format: 'eigo-app-data';
  version: 1;
  name: string;
  /** 作った日（YYYY-MM-DD） */
  madeAt: string;
  /** 出す順に並べる */
  words: Word[];
  /** 出す順に並べる */
  grammar: GrammarItem[];
}

// ---- 学習記録（答えるたびに 1 件ずつ足す。消したり書き換えたりしない） ----

/** 復習の単位。単語は "w:見出し語"、文法は "g:文法項目の id" */
export type CardKey = `w:${string}` | `g:${string}`;

/** FSRS の評価。1 = Again、2 = Hard、3 = Good */
export type Score = 1 | 2 | 3;

interface LogBase {
  id: string;
  /** 日時（1970 年からのミリ秒） */
  at: number;
  /** 記録したときの時差（分）。日本は 540 */
  tz: number;
  /** 端末の番号 */
  device: string;
  card: CardKey;
}

export interface AnswerLog extends LogBase {
  type: 'answer';
  /** 出した文の番号 */
  q?: string;
  score: Score;
  /** 問題が出てから答えるまでの時間（ミリ秒） */
  ms: number;
  /** 文法で選んだ選択肢 */
  choice?: string;
}

/** 「この問題はおかしい」。on が false なら取り消し */
export interface FlagLog extends LogBase {
  type: 'flag';
  q: string;
  on: boolean;
  /** その問題への答え。印が付いている間は、復習の計算に入れない */
  answer?: string;
}

export type Log = AnswerLog | FlagLog;

export interface BackupFile {
  format: 'eigo-app-log';
  version: 1;
  exportedAt: string;
  settings: Settings;
  logs: Log[];
}

// ---- 記録から計算し直せるもの・設定 ----

export interface CardState {
  key: CardKey;
  /** 次に出せるようになる日時（ミリ秒） */
  dueAt: number;
  /** 数分後にもう一度出す段階か（日をまたぐ復習になる前） */
  short: boolean;
  /** 初めて答えた日（YYYY-MM-DD） */
  firstDay: string;
  /** 出した文の番号。新しいものほど後ろ */
  seen: string[];
  fsrs: Card;
}

export interface Settings {
  newWords: number;
  newGrammar: number;
}
