import { render } from 'preact';
import { App } from './app';
import { Store } from './model/store';
import { sampleDeck } from './sample';
import { watchUpdates } from './update';
import './style.css';

const root = document.getElementById('app')!;

Store.open(sampleDeck).then(
  (store) => {
    render(<App store={store} />, root);
    // 容量が足りなくなっても消されない保存を、ブラウザに頼む
    navigator.storage?.persist?.().catch(console.error);
    watchUpdates();
  },
  (error: unknown) => {
    console.error(error);
    root.textContent = `学習記録の保存場所を開けませんでした。ほかのタブを閉じて、開き直してください。（${error}）`;
  },
);
