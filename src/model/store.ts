// 端末の中（IndexedDB）への保存と、いま出す問題の管理
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { splitBlank } from './files';
import { indexDeck, isUsable, pickNext, pickSentence, shuffle, startedOn, type Deck, type More, type Picked } from './pick';
import { applyAnswer, dayOf, replay, tzAt } from './schedule';
import type {
  AnswerLog,
  BackupFile,
  CardKey,
  CardState,
  DeckFile,
  FlagLog,
  GrammarItem,
  Log,
  Question,
  Score,
  Sentence,
  Settings,
  Word,
} from './types';

/** カードの状態の作り方を変えたら増やす。次に開いたとき、記録から計算し直す */
const STATE_VERSION = 2; // 2：日付の変わり目を朝 4 時にした（2026-12-21）
const WEEK = 7 * 24 * 60 * 60_000;
const DEFAULT_SETTINGS: Settings = { newWords: 5, newGrammar: 2 };

interface Schema extends DBSchema {
  /** 学習記録。足すだけで、書き換えない */
  logs: { key: string; value: Log; indexes: { at: number; type: string; card: string } };
  /** カードの状態。logs から計算し直せる（起動を速くするための写し） */
  cards: { key: string; value: CardState };
  /** 問題データ、設定、出している途中の問題など */
  kv: { key: string; value: unknown };
}

interface TurnBase {
  key: CardKey;
  isNew: boolean;
  /** いま期限の来ている復習の数（この問題を含む） */
  due: number;
}
export interface WordTurn extends TurnBase {
  type: 'word';
  word: Word;
  example?: Sentence;
}
export interface GrammarTurn extends TurnBase {
  type: 'grammar';
  item: GrammarItem;
  question: Question;
  choices: string[];
}
export type DoneTurn = Extract<Picked, { type: 'done' }>;
export type Turn = WordTurn | GrammarTurn | DoneTurn;

/** 出している途中の問題。閉じても続きから始めるために保存する */
interface Current {
  key: CardKey;
  isNew: boolean;
  q?: string;
  choices?: string[];
}

export class Store {
  settings = DEFAULT_SETTINGS;
  /** まだ問題データを読み込んでおらず、見本で動いているか */
  usingSample = true;
  /** 最後に書き出した日時 */
  exportedAt?: number;
  logCount = 0;

  private states = new Map<CardKey, CardState>();
  private flagged = new Set<string>();
  private device = '';
  private current?: Current;
  private more?: More;
  private last?: CardKey;
  private firstLogAt?: number;
  private lastLogAt?: number;

  private constructor(
    private db: IDBPDatabase<Schema>,
    private sample: DeckFile,
    public deck: Deck,
  ) {}

  static async open(sample: DeckFile, name = 'eigo-app'): Promise<Store> {
    const db = await openDB<Schema>(name, 1, {
      upgrade(db) {
        const logs = db.createObjectStore('logs', { keyPath: 'id' });
        logs.createIndex('at', 'at');
        logs.createIndex('type', 'type');
        logs.createIndex('card', 'card');
        db.createObjectStore('cards', { keyPath: 'key' });
        db.createObjectStore('kv');
      },
    });
    const store = new Store(db, sample, indexDeck(sample));
    await store.load();
    return store;
  }

  /** 別のタブやホーム画面のアプリで記録が増えていたら、読み直す。読み直したら true */
  async refresh(): Promise<boolean> {
    if ((await this.db.count('logs')) === this.logCount) return false;
    await this.load();
    return true;
  }

  private async load(): Promise<void> {
    const tx = this.db.transaction(['logs', 'cards', 'kv']);
    const kv = tx.objectStore('kv');
    const logs = tx.objectStore('logs');
    const [file, settings, device, current, more, exportedAt, version, cards, flagLogs, count, first, last] =
      await Promise.all([
        kv.get('deck') as Promise<DeckFile | undefined>,
        kv.get('settings') as Promise<Settings | undefined>,
        kv.get('device') as Promise<string | undefined>,
        kv.get('current') as Promise<Current | undefined>,
        kv.get('more') as Promise<More | undefined>,
        kv.get('exportedAt') as Promise<number | undefined>,
        kv.get('stateVersion') as Promise<number | undefined>,
        tx.objectStore('cards').getAll(),
        logs.index('type').getAll('flag'),
        logs.count(),
        logs.index('at').openKeyCursor(),
        logs.index('at').openKeyCursor(null, 'prev'),
      ]);

    this.deck = indexDeck(file ?? this.sample);
    this.usingSample = !file;
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.current = current;
    this.more = more;
    this.exportedAt = exportedAt;
    this.logCount = count;
    this.firstLogAt = first?.key;
    this.lastLogAt = last?.key;
    this.states = new Map(cards.map((s) => [s.key, s]));
    this.flagged = replay(flagLogs).flagged;
    this.device = device ?? newId();
    if (!device) await this.db.put('kv', this.device, 'device');
    if (version !== STATE_VERSION) await this.rebuild();
  }

  /** いま出す問題。答えるまでは、アプリを開き直しても同じ問題を返す */
  turn(ahead = false): Turn {
    const now = Date.now();
    const { deck, states, flagged, settings, more, last } = this;
    const restored = this.current && this.toTurn(this.current, this.dueCount(now));
    if (restored) return restored;

    const picked = pickNext({ deck, states, flagged, settings, now, more, ahead, last });
    if (picked.type === 'done') return picked;

    const { key, isNew, due } = picked;
    const seen = states.get(key)?.seen ?? [];
    const question = pickSentence(deck.grammar.get(key)?.questions ?? [], seen, flagged);
    const example = pickSentence(deck.words.get(key)?.examples ?? [], seen, flagged);
    const current: Current = question
      ? { key, isNew, q: question.id, choices: shuffle([splitBlank(question.en)[1], ...question.wrong]) }
      : { key, isNew, q: example?.id };
    this.current = current;
    this.db.put('kv', current, 'current').catch(console.error);
    return this.toTurn(current, due)!;
  }

  /** 答えを 1 件保存する。記録とカードの状態は、必ず両方そろって保存される */
  async answer(turn: WordTurn | GrammarTurn, score: Score, ms: number, choice?: string): Promise<string> {
    const q = turn.type === 'word' ? turn.example?.id : turn.question.id;
    const log: AnswerLog = { ...this.stamp(turn.key), type: 'answer', q, score, ms: Math.round(ms), choice };

    const tx = this.db.transaction(['logs', 'cards', 'kv'], 'readwrite');
    const cards = tx.objectStore('cards');
    // 別のタブで進んでいても食い違わないように、保存してある状態から進める
    const state = applyAnswer(await cards.get(turn.key), log);
    await Promise.all([
      tx.objectStore('logs').add(log),
      cards.put(state),
      tx.objectStore('kv').delete('current'),
      tx.done,
    ]);

    this.states.set(turn.key, state);
    this.current = undefined;
    this.last = turn.key;
    this.countLog(log);
    return log.id;
  }

  /** 「この問題はおかしい」を付ける・取り消す。すでに答えていたら、その答えもなかったことにする */
  async flag(turn: GrammarTurn, on: boolean, answer?: string): Promise<void> {
    const log: FlagLog = { ...this.stamp(turn.key), type: 'flag', q: turn.question.id, on, answer };
    const tx = this.db.transaction(['logs', 'cards', 'kv'], 'readwrite');
    const logs = tx.objectStore('logs');
    const cards = tx.objectStore('cards');
    await logs.add(log);
    // このカードの状態だけを、記録から計算し直す
    const state = replay(await logs.index('card').getAll(turn.key)).states.get(turn.key);
    // いま出している問題を外したときだけ、次の問題に替える
    const replaced = on && this.current?.q === log.q;
    await Promise.all([
      state ? cards.put(state) : cards.delete(turn.key),
      replaced && tx.objectStore('kv').delete('current'),
      tx.done,
    ]);

    if (state) this.states.set(turn.key, state);
    else this.states.delete(turn.key);
    if (on) this.flagged.add(log.q);
    else this.flagged.delete(log.q);
    if (replaced) this.current = undefined;
    this.countLog(log);
  }

  /** 「もっとやる」。今日の新しいカードを数え直して、もう 1 日分を出せるようにする。次の日には効かない */
  async addMore(): Promise<void> {
    const day = dayOf(Date.now());
    const more: More = { day, w: startedOn(this.states, day, 'w'), g: startedOn(this.states, day, 'g') };
    await this.db.put('kv', more, 'more');
    this.more = more;
  }

  async setSettings(settings: Settings): Promise<void> {
    await this.db.put('kv', settings, 'settings');
    this.settings = settings;
  }

  /** 問題データを入れ替える。学習記録はそのまま残る */
  async importDeck(file: DeckFile): Promise<void> {
    await this.db.put('kv', file, 'deck');
    this.deck = indexDeck(file);
    this.usingSample = false;
    this.current = undefined;
  }

  /** 書き出した記録を足し合わせる。同じ記録は 1 回しか入らない。足した件数を返す */
  async importLogs(file: BackupFile): Promise<number> {
    const known = new Set(await this.db.getAllKeys('logs'));
    const added = file.logs.filter((log) => !known.has(log.id));
    if (known.size === 0 && file.settings) await this.setSettings({ ...DEFAULT_SETTINGS, ...file.settings });

    const tx = this.db.transaction('logs', 'readwrite');
    await Promise.all([...added.map((log) => tx.store.put(log)), tx.done]);
    added.forEach((log) => this.countLog(log));
    this.current = undefined;
    await this.rebuild();
    return added.length;
  }

  async backup(): Promise<BackupFile> {
    return {
      format: 'eigo-app-log',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: this.settings,
      logs: await this.db.getAllFromIndex('logs', 'at'),
    };
  }

  async markExported(): Promise<void> {
    this.exportedAt = Date.now();
    await this.db.put('kv', this.exportedAt, 'exportedAt');
  }

  /** 書き出していない記録があり、最後の書き出し（なければ最初の記録）から 7 日たったか */
  needsExport(now = Date.now()): boolean {
    if (this.firstLogAt === undefined || this.lastLogAt === undefined) return false;
    if (this.exportedAt !== undefined && this.lastLogAt <= this.exportedAt) return false;
    return now - (this.exportedAt ?? this.firstLogAt) >= WEEK;
  }

  /** カードの状態を、すべての記録から計算し直す */
  private async rebuild(): Promise<void> {
    const tx = this.db.transaction(['logs', 'cards', 'kv'], 'readwrite');
    const { states, flagged } = replay(await tx.objectStore('logs').getAll());
    const cards = tx.objectStore('cards');
    cards.clear();
    for (const state of states.values()) cards.put(state);
    tx.objectStore('kv').put(STATE_VERSION, 'stateVersion');
    await tx.done;
    this.states = states;
    this.flagged = flagged;
  }

  /** 保存してある問題を、画面に出せる形にする。いまの問題データにないものや、外した問題なら undefined */
  private toTurn({ key, isNew, q, choices }: Current, due: number): WordTurn | GrammarTurn | undefined {
    const word = this.deck.words.get(key);
    if (word) return { type: 'word', key, isNew, due, word, example: word.examples.find((s) => s.id === q) };

    const item = this.deck.grammar.get(key);
    const question = item?.questions.find((s) => s.id === q);
    if (!item || !question || !choices || this.flagged.has(question.id)) return undefined;
    return { type: 'grammar', key, isNew, due, item, question, choices };
  }

  private dueCount(now: number): number {
    const { deck, flagged } = this;
    return [...this.states.values()].filter((s) => s.dueAt <= now && isUsable({ deck, flagged }, s.key)).length;
  }

  private stamp(card: CardKey) {
    const at = Date.now();
    return { id: newId(), at, tz: tzAt(at), device: this.device, card };
  }

  private countLog({ at }: Log) {
    this.logCount++;
    this.firstLogAt = Math.min(this.firstLogAt ?? at, at);
    this.lastLogAt = Math.max(this.lastLogAt ?? at, at);
  }
}

/** 固有の番号（UUID v4）。randomUUID は https でしか使えないので、ないときは自分で作る */
export function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
