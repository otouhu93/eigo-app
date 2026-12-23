import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { splitBlank } from '../model/files';
import { dayOf } from '../model/schedule';
import type { DoneTurn, GrammarTurn, Store, Turn, WordTurn } from '../model/store';
import type { Score, Sentence } from '../model/types';
import { canShare, exportLogs } from '../share';

/** 画面が変わった直後は、この時間だけ押しても無視する。2 度押しで次の画面のボタンを押さないように */
const GUARD_MS = 350;

export const SCORES: { score: Score; label: string; note: string }[] = [
  { score: 1, label: '忘れた', note: '思い出せなかった' },
  { score: 2, label: '怪しい', note: '思い出せたが迷った' },
  { score: 3, label: '覚えた', note: 'すぐ思い出せた' },
];

interface Toast {
  text: string;
  undo?: () => void;
}

export function Study({ store }: { store: Store }) {
  // no は、問題が替わるたびに増やして、前の問題の表示を残さないためのもの
  const [{ turn, no }, setShown] = useState<{ turn: Turn; no: number }>(() => ({ turn: store.turn(), no: 0 }));
  const [toast, setToast] = useState<Toast>();
  // 「待たずに続ける」を押した日。次の日には効かない（アプリは裏で何日も生き残ることがある）
  const aheadDay = useRef('');
  const busy = useRef(false);

  const next = () =>
    setShown((s) => ({ turn: store.turn(aheadDay.current === dayOf(Date.now())), no: s.no + 1 }));

  /** 保存が終わるまで、次の操作を受け付けない。失敗したら画面に出す */
  const run = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch (error) {
      console.error(error);
      setToast({ text: `保存できませんでした（${error instanceof Error ? error.message : error}）` });
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(undefined), 7000);
    return () => clearTimeout(id);
  }, [toast]);

  const flag = (target: GrammarTurn, answerId?: string) =>
    run(async () => {
      await store.flag(target, true, answerId);
      const undo = () =>
        run(async () => {
          await store.flag(target, false);
          setToast({ text: '元に戻しました。' });
        });
      setToast({ text: 'この問題は、もう出しません。', undo });
      next();
    });

  const exportNow = () =>
    run(async () => {
      if (await exportLogs(store, canShare() ? 'share' : 'save')) setToast({ text: '記録を書き出しました。' });
    });

  const links = (
    <>
      {store.needsExport() && (
        <button class="link start notice" onClick={exportNow}>
          記録を書き出す
        </button>
      )}
      <a class="link" href="#settings">
        設定
      </a>
      {toast && (
        <div class="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={toast.undo}>取り消す</button>}
        </div>
      )}
    </>
  );

  return (
    <>
      {turn.type === 'word' && (
        <WordCard
          key={no}
          turn={turn}
          links={links}
          onScore={(score, ms) =>
            run(async () => {
              await store.answer(turn, score, ms);
              next();
            })
          }
        />
      )}
      {turn.type === 'grammar' && (
        <GrammarCard
          key={no}
          turn={turn}
          links={links}
          onAnswer={(score, ms, choice, done) => run(async () => done(await store.answer(turn, score, ms, choice)))}
          onFlag={(answerId) => flag(turn, answerId)}
          onNext={next}
        />
      )}
      {turn.type === 'done' && (
        <Done
          key={no}
          turn={turn}
          links={links}
          onRetry={next}
          onAhead={() => {
            aheadDay.current = dayOf(Date.now());
            next();
          }}
          onMore={() =>
            run(async () => {
              await store.addMore();
              next();
            })
          }
        />
      )}
    </>
  );
}

/** 上に問題、下にボタン。下の段のいちばん上に、小さなリンクを並べる */
function Screen(props: {
  /** 表と裏など、画面の段階。変わった直後は押しても無視する */
  phase?: string;
  onClick?: () => void;
  stage: ComponentChildren;
  links: ComponentChildren;
  children?: ComponentChildren;
}) {
  const changedAt = useRef(0);
  useLayoutEffect(() => {
    changedAt.current = performance.now();
  }, [props.phase]);
  const ignoreDoubleTap = (e: Event) => {
    if (performance.now() - changedAt.current > GUARD_MS) return;
    e.stopPropagation();
    e.preventDefault();
  };

  return (
    <main class="study" onClickCapture={ignoreDoubleTap} onClick={props.onClick}>
      <section class="stage">{props.stage}</section>
      <footer class="controls">
        <nav class="links" onClick={(e) => e.stopPropagation()}>
          {props.links}
        </nav>
        {props.children}
      </footer>
    </main>
  );
}

function Status({ turn, kind }: { turn: WordTurn | GrammarTurn; kind: string }) {
  return (
    <p class="status">{turn.isNew ? `新しい${kind}` : turn.due > 0 ? `復習　あと ${turn.due} 問` : '復習'}</p>
  );
}

function WordCard({
  turn,
  links,
  onScore,
}: {
  turn: WordTurn;
  links: ComponentChildren;
  onScore: (score: Score, ms: number) => void;
}) {
  const [open, setOpen] = useState(false);
  // アプリを離れて戻ったら、表から出し直す
  const elapsed = useTimer(() => setOpen(false));
  const { word, example } = turn;

  return (
    <Screen
      phase={open ? '裏' : '表'}
      onClick={open ? undefined : () => setOpen(true)}
      links={links}
      stage={
        <>
          <Status turn={turn} kind="単語" />
          <h1 class="word" lang="en">
            {word.word}
          </h1>
          {open && (
            <div class="reveal">
              <p class="meaning">{word.meaning}</p>
              {example && (
                <div class="example">
                  <p lang="en">
                    <Marked en={example.en} />
                  </p>
                  <p class="ja">{example.ja}</p>
                  <Source sentence={example} />
                </div>
              )}
            </div>
          )}
        </>
      }
    >
      {open ? (
        <div class="scores">
          {SCORES.map(({ score, label, note }) => (
            <button key={score} class={`score s${score}`} onClick={() => onScore(score, elapsed())}>
              {label}
              <small>{note}</small>
            </button>
          ))}
        </div>
      ) : (
        <button class="primary">答えを見る</button>
      )}
    </Screen>
  );
}

function GrammarCard({
  turn,
  links,
  onAnswer,
  onFlag,
  onNext,
}: {
  turn: GrammarTurn;
  links: ComponentChildren;
  onAnswer: (score: Score, ms: number, choice: string, done: (answerId: string) => void) => void;
  onFlag: (answerId?: string) => void;
  onNext: () => void;
}) {
  const { question, item, choices } = turn;
  const [before, answer, after] = splitBlank(question.en);
  const [result, setResult] = useState<{ choice: string; id: string }>();
  const elapsed = useTimer();
  const correct = result?.choice === answer;

  const choose = (choice: string) => {
    if (!result) onAnswer(choice === answer ? 3 : 1, elapsed(), choice, (id) => setResult({ choice, id }));
  };

  return (
    <Screen
      phase={result ? '答えた後' : '答える前'}
      // 正解したときは、画面のどこを押しても次へ進む
      onClick={correct ? onNext : undefined}
      links={
        <>
          <button class="link start" onClick={() => onFlag(result?.id)}>
            この問題はおかしい
          </button>
          {links}
        </>
      }
      stage={
        <>
          <Status turn={turn} kind="文法" />
          <p class="question-ja">{question.ja}</p>
          <p class="question-en" lang="en">
            {before}
            {result ? (
              <strong>{answer}</strong>
            ) : (
              <span class="blank" role="img" aria-label="空所" />
            )}
            {after}
          </p>
          {result && (
            <div class="reveal" role="status">
              {correct ? (
                <p class="correct">
                  正解<small>画面を押すと次へ</small>
                </p>
              ) : (
                <div class="explain">
                  <h2>{item.title}</h2>
                  <p>{item.explanation}</p>
                </div>
              )}
              <Source sentence={question} />
            </div>
          )}
        </>
      }
    >
      {!result || correct ? (
        <div class="choices">
          {choices.map((choice) => (
            <button
              key={choice}
              class={`choice ${result ? (choice === answer ? 'right' : 'dim') : ''}`}
              lang="en"
              onClick={() => choose(choice)}
            >
              {choice}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div class="verdict" lang="en">
            <p class="choice wrong">
              <s>{result.choice}</s>
            </p>
            <p class="choice right">{answer}</p>
          </div>
          <button class="primary" onClick={onNext}>
            次へ
          </button>
        </>
      )}
    </Screen>
  );
}

function Done({
  turn,
  links,
  onRetry,
  onAhead,
  onMore,
}: {
  turn: DoneTurn;
  links: ComponentChildren;
  onRetry: () => void;
  onAhead: () => void;
  onMore: () => void;
}) {
  const { nextAt, nextCount, nextShort, canGoAhead, newTomorrow } = turn;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // 次の復習の時間になったら、自動で出す。日付が変わったときは、新しいカードも出る
    const check = () => {
      if ((nextAt !== undefined && Date.now() >= nextAt) || dayOf(Date.now()) !== dayOf(now)) onRetry();
      else setNow(Date.now());
    };
    const id = setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  return (
    <Screen
      links={links}
      stage={
        <div class="done">
          <h1>{nextShort ? 'いま出せる問題は終わりました' : '今日の分は終わりました'}</h1>
          {nextShort && nextAt !== undefined && (
            <p>
              さっきの {nextCount} 問を、忘れかけたころにもう一度出します。
              <br />
              <b>あと {Math.max(1, Math.ceil((nextAt - now) / 60_000))} 分</b>
            </p>
          )}
          {!nextShort && newTomorrow && <p>明日、新しいカードが出ます。</p>}
          {!nextShort && nextAt !== undefined && (
            <p>
              次の復習は、{dateText(nextAt)} {nextCount} 問です。
            </p>
          )}
        </div>
      }
    >
      {canGoAhead && (
        <button class="primary" onClick={onAhead}>
          待たずに続ける
        </button>
      )}
      {!nextShort && newTomorrow && (
        <button class="more" onClick={onMore}>
          もっとやる
        </button>
      )}
    </Screen>
  );
}

/** 英文の [ ] の部分を太字にする */
function Marked({ en }: { en: string }) {
  const [before, target, after] = splitBlank(en);
  return (
    <>
      {before}
      <strong>{target}</strong>
      {after}
    </>
  );
}

/** 例文の出典（Tatoeba の文番号と作者名）。見本データにはない */
function Source({ sentence: { enCredit, jaCredit } }: { sentence: Sentence }) {
  const texts = [enCredit, jaCredit].flatMap((c) => (c?.id ? [`#${c.id}${c.by ? `\u00a0${c.by}` : ''}`] : []));
  return texts.length > 0 ? <p class="source">Tatoeba {texts.join('・')}</p> : null;
}

function dateText(at: number): string {
  if (dayOf(at) === dayOf(Date.now() + 24 * 60 * 60_000)) return '明日';
  return new Date(at).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' });
}

/** 問題が出てからの時間（ミリ秒）を測る。アプリを離れて戻ったら、0 から測り直す */
function useTimer(onReturn?: () => void): () => number {
  const start = useRef(performance.now());
  useEffect(() => {
    const onChange = () => {
      if (document.hidden) return;
      start.current = performance.now();
      onReturn?.();
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return () => performance.now() - start.current;
}
