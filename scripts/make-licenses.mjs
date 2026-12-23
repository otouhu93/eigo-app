// アプリに組み込むライブラリのライセンス文を public/licenses.txt にまとめる（build の前に自動で動く）
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const bundled = ['preact', 'ts-fsrs', 'idb', 'workbox-core', 'workbox-precaching', 'workbox-routing', 'workbox-strategies'];

const text = bundled.map((name) => {
  const dir = new URL(`../node_modules/${name}/`, import.meta.url);
  const { version } = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[sc]e/i.test(f));
  if (!file) throw new Error(`${name} のライセンス文が見つかりません`);
  return `${name} ${version}\n\n${readFileSync(new URL(file, dir), 'utf8').trim()}\n`;
});

writeFileSync(new URL('../public/licenses.txt', import.meta.url), text.join(`\n${'-'.repeat(72)}\n\n`));
