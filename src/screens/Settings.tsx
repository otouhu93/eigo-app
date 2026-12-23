import { useEffect, useState } from 'preact/hooks';
import { goBack } from '../nav';
import { parseAppFile } from '../model/files';
import type { Store } from '../model/store';
import { canShare, exportLogs } from '../share';
import { SCORES } from './Study';

export function Settings({ store, onChange }: { store: Store; onChange: () => void }) {
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();
  const [persisted, setPersisted] = useState<boolean>();
  const { newWords, newGrammar } = store.settings;
  const deck = store.deck.file;

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, console.error);
  }, []);

  const run = async (action: () => Promise<string | undefined>) => {
    try {
      const text = await action();
      setMessage(text ? { text } : undefined);
    } catch (error) {
      console.error(error);
      setMessage({ text: error instanceof Error ? error.message : String(error), bad: true });
    }
  };

  const change = (more: Partial<typeof store.settings>) =>
    run(async () => {
      await store.setSettings({ ...store.settings, ...more });
      onChange();
      return undefined;
    });

  const save = (how: 'share' | 'save') =>
    run(async () => ((await exportLogs(store, how)) ? '学習記録を書き出しました。' : undefined));

  const load = (input: HTMLInputElement) =>
    run(async () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file) return undefined;
      setMessage({ text: '読み込んでいます…' });
      const data = parseAppFile(await file.text());
      if (data.format === 'eigo-app-data') {
        await store.importDeck(data);
        onChange();
        return `問題データ「${data.name}」を読み込みました。学習記録はそのままです。`;
      }
      const added = await store.importLogs(data);
      onChange();
      return `学習記録を ${added} 件足しました（ファイルには ${data.logs.length} 件）。`;
    });

  return (
    <main class="page">
      <h1>設定</h1>

      <section>
        <h2>1 日に出す新しいカード</h2>
        <Stepper label="単語" unit="枚" value={newWords} max={50} onChange={(v) => change({ newWords: v })} />
        <Stepper label="文法" unit="問" value={newGrammar} max={29} onChange={(v) => change({ newGrammar: v })} />
        <p class="hint">期限の来た復習が残っている間は、新しいカードは出ません。</p>
      </section>

      <section>
        <h2>ボタンの意味</h2>
        <dl class="meanings">
          {SCORES.map(({ score, label, note }) => (
            <div key={score}>
              <dt class={`s${score}`}>{label}</dt>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>
        <p class="hint">「怪しい」は合格の扱いです。思い出せなかったときは「忘れた」を押してください。</p>
      </section>

      <section>
        <h2>学習記録</h2>
        <p>
          {store.logCount} 件　最後の書き出し：
          {store.exportedAt ? new Date(store.exportedAt).toLocaleDateString('ja-JP') : 'まだ'}
        </p>
        <div class="row">
          {canShare() && <button onClick={() => save('share')}>共有メニューで送る</button>}
          <button onClick={() => save('save')}>ファイルに保存</button>
          <FileButton label="読み込む" onPick={load} />
        </div>
        <p class="hint">
          Chrome のデータを消すと、記録も消えます。ときどき書き出しておいてください。
          {persisted === false && 'いまは、端末の容量が足りなくなったときも消えることがあります。ホーム画面に追加すると、消えにくくなります。'}
        </p>
      </section>

      <section>
        <h2>問題データ</h2>
        <p>
          {deck.name}（{deck.madeAt}）　単語 {deck.words.length}・文法 {deck.grammar.length} 項目・問題{' '}
          {deck.grammar.reduce((n, g) => n + g.questions.length, 0)}
        </p>
        <div class="row">
          <FileButton label="問題データを読み込む" onPick={load} />
        </div>
      </section>

      <section>
        <a class="plain" href="#credits">
          クレジット（データの出典とライセンス）
        </a>
      </section>

      <footer class="dock">
        {message && (
          <p class={message.bad ? 'message bad' : 'message'} role="status">
            {message.text}
          </p>
        )}
        <button class="primary" onClick={goBack}>
          問題に戻る
        </button>
      </footer>
    </main>
  );
}

function Stepper(props: {
  label: string;
  unit: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { label, unit, value, max, onChange } = props;
  return (
    <div class="stepper">
      <span>{label}</span>
      <button aria-label={`${label}を減らす`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        −
      </button>
      <output>
        {value} {unit}
      </output>
      <button aria-label={`${label}を増やす`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        ＋
      </button>
    </div>
  );
}

function FileButton({ label, onPick }: { label: string; onPick: (input: HTMLInputElement) => void }) {
  return (
    <label class="file">
      {label}
      <input type="file" onChange={(e) => onPick(e.currentTarget)} />
    </label>
  );
}
