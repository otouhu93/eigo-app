import { viewNow } from './nav';

const AWAY_MS = 60_000;

/**
 * Android では、アプリが裏で生きたまま残り、なかなか開き直されない。
 * そこで、戻ってくるたびに新しい版を探し、1 分以上離れて問題の画面に戻ったときに切り替える。
 * （1 分の条件は、共有メニューやファイル選びから戻ったときに読み直さないため）
 */
export function watchUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw?.controller) return; // 初めて開いたときと、開発中

  let ready = false;
  let leftAt = Date.now();
  sw.addEventListener('controllerchange', () => {
    ready = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      leftAt = Date.now();
    } else if (ready && viewNow() === '' && Date.now() - leftAt > AWAY_MS) {
      location.reload();
    } else {
      // 通信がなければ失敗するが、次の機会にまた探す
      sw.getRegistration().then((r) => r?.update()).catch(() => {});
    }
  });
}
