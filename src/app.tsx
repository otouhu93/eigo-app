import { useEffect, useState } from 'preact/hooks';
import type { Store } from './model/store';
import { viewNow } from './nav';
import { Credits } from './screens/Credits';
import { Settings } from './screens/Settings';
import { Study } from './screens/Study';

export function App({ store }: { store: Store }) {
  const [view, setView] = useState(viewNow);
  // 設定・問題データ・記録が変わったら増やして、出す問題を選び直す
  const [epoch, setEpoch] = useState(0);
  const reset = () => setEpoch((n) => n + 1);

  useEffect(() => {
    const onHash = () => setView(viewNow());
    const onVisible = async () => {
      if (!document.hidden && (await store.refresh())) reset();
    };
    addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [store]);

  const other = view === 'settings' || view === 'credits';
  return (
    <>
      <div hidden={other}>
        <Study key={epoch} store={store} />
      </div>
      {view === 'settings' && <Settings store={store} onChange={reset} />}
      {view === 'credits' && <Credits sample={store.usingSample} />}
    </>
  );
}
