import { createEmptyCard, fsrs, State } from 'ts-fsrs';
import type { AnswerLog, CardKey, CardState, Log } from './types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** 1 日の始まり（朝 4 時）。夜中の 0〜4 時は、前の日として数える */
const DAY_START = 4 * 60 * MINUTE;

// 設定値は ts-fsrs の初期値のまま使う
const scheduler = fsrs();

/** その時刻の時差（分）。日本は 540 */
export const tzAt = (at: number) => -new Date(at).getTimezoneOffset();

/** 学習の日付（YYYY-MM-DD）。現地の朝 4 時に変わる */
export const dayOf = (at: number, tz = tzAt(at)) =>
  new Date(at + tz * MINUTE - DAY_START).toISOString().slice(0, 10);

/** 1 件の答えで、カードの状態を進める */
export function applyAnswer(prev: CardState | undefined, log: AnswerLog): CardState {
  // ts-fsrs は日数を UTC の日付で数える（日本では朝 9 時に日が変わる）。
  // 現地の朝 4 時で日が変わるように、時差から 4 時間を引いた分だけずらした時刻を渡す。
  const shift = log.tz * MINUTE - DAY_START;
  const last = prev?.fsrs.last_review?.getTime() ?? 0;
  const now = new Date(Math.max(log.at + shift, last));
  const fsrsCard = scheduler.next(prev?.fsrs ?? createEmptyCard(now), now, log.score).card;

  // 日をまたぐ復習は、その日の朝 4 時から出せるようにする（夕方に答えた分も、朝の電車で出す）
  const short = fsrsCard.state !== State.Review;
  const due = fsrsCard.due.getTime();
  const dueAt = (short ? due : Math.floor(due / DAY) * DAY) - shift;

  const seen = (prev?.seen ?? []).filter((q) => q !== log.q);
  if (log.q) seen.push(log.q);

  return {
    key: log.card,
    dueAt,
    short,
    firstDay: prev?.firstDay ?? dayOf(log.at, log.tz),
    seen,
    fsrs: fsrsCard,
  };
}

/** すべての記録から、カードの状態と「おかしい」の印を計算し直す。記録の並び順は問わない */
export function replay(logs: Log[]) {
  const sorted = [...logs].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

  const flags = new Map<string, { on: boolean; answers: string[] }>();
  for (const log of sorted) {
    if (log.type !== 'flag') continue;
    const answers = flags.get(log.q)?.answers ?? [];
    if (log.answer) answers.push(log.answer);
    flags.set(log.q, { on: log.on, answers });
  }
  const flagged = new Set<string>();
  const ignored = new Set<string>();
  for (const [q, { on, answers }] of flags) {
    if (!on) continue;
    flagged.add(q);
    answers.forEach((id) => ignored.add(id));
  }

  const states = new Map<CardKey, CardState>();
  for (const log of sorted) {
    if (log.type !== 'answer' || ignored.has(log.id)) continue;
    states.set(log.card, applyAnswer(states.get(log.card), log));
  }
  return { states, flagged };
}
