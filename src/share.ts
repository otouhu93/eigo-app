// 学習記録の書き出し
import { dayOf } from './model/schedule';
import type { Store } from './model/store';

/** 共有メニュー（Android の「共有」）でファイルを送れるか */
export function canShare(): boolean {
  const file = new File([''], 'a.txt', { type: 'text/plain' });
  return navigator.canShare?.({ files: [file] }) ?? false;
}

/** 記録を書き出す。途中でやめたら false */
export async function exportLogs(store: Store, how: 'share' | 'save'): Promise<boolean> {
  const text = JSON.stringify(await store.backup());
  const name = `eigo-kiroku-${dayOf(Date.now())}`;

  if (how === 'share') {
    // Chrome の共有メニューは .json を受け付けないので、中身はそのまま .txt として送る
    const file = new File([text], `${name}.txt`, { type: 'text/plain' });
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      throw error;
    }
  } else {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  await store.markExported();
  return true;
}
