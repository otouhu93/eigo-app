# 英語学習アプリ

単語と中学文法の土台を作る、自分用のアプリ（PWA）。仕様は、このフォルダの外にある要件定義書に書いてある。

## 動かす

```
npm install
npm run dev      # 作りながら試す。http://localhost:5173
npm test         # テスト
npm run build    # dist に組み立てる
npm run preview  # dist を PC で試す。http://localhost:4173
npm run phone    # dist を、PC と同じネットワーク（家の Wi-Fi など）のスマホで試す
```

- Node.js 22 で確かめた。
- Windows の PowerShell で「スクリプトの実行が無効」と出たら、`npm` を `npm.cmd` に変える。
- `npm run phone` では、「Network:」の行に出た `http://192.168.…` の URL をスマホで開く。https ではないので、ホーム画面のアプリとしての動作・通信なしの動作・共有メニューは試せない。記録も、公開した場所には移らない（書き出して読み込めば移せる）。

## 公開

`main` に push すると、テストと組み立てのあと、GitHub Pages に公開される（`.github/workflows/deploy.yml`）。最初に 1 回だけ、リポジトリの Settings → Pages で、Source を「GitHub Actions」にしておく。

## 守ること

- 本番の問題データと学習記録を、このフォルダに入れない。ここは公開する予定で、一度入れると履歴に残る。ファイル名を `eigo-` で始めておけば、まちがえて置いても `.gitignore` で外れる。
- 文法項目の `id` と単語のつづりを、後から変えない。学習記録はこの 2 つに結び付いている。
- 復習の計算（`src/model/schedule.ts`）を変えたら、`src/model/store.ts` の `STATE_VERSION` を増やす。次に開いたとき、記録から計算し直される。

## 問題データのファイル

設定の「問題データを読み込む」で読み込む。読み込むまでは、`src/sample` の見本で動く。UTF-8 の JSON を 1 つにまとめる。

```json
{
  "format": "eigo-app-data",
  "version": 1,
  "name": "問題データの名前",
  "madeAt": "2026-12-16",
  "words": [
    {
      "word": "know",
      "meaning": "知っている、分かる",
      "examples": [
        {
          "id": "tatoeba:文番号",
          "en": "I [know] his name.",
          "ja": "私は彼の名前を知っています。",
          "enCredit": { "id": 1, "by": "英文の作者名", "license": "CC BY 2.0 FR" },
          "jaCredit": { "id": 2, "by": "訳の作者名", "license": "CC BY 2.0 FR" },
          "tanaka": true
        }
      ]
    }
  ],
  "grammar": [
    {
      "id": "be",
      "title": "be 動詞（am / are / is）",
      "explanation": "短い解説",
      "questions": [
        {
          "id": "tatoeba:別の文番号",
          "en": "I [am] a student.",
          "ja": "私は学生です。",
          "wrong": ["is", "are", "be"]
        }
      ]
    }
  ]
}
```

- `words` と `grammar` は、出す順に並べる。
- `en` は、空所にする語（単語カードでは、その単語）を `[ ]` で囲む。1 文に 1 か所。
- `wrong` は、まちがいの選択肢を 3 つ。正解になりうる語は入れない。
- 文の `id` は、「この問題はおかしい」を覚えておくのに使う。作り直しても、同じ文には同じ `id` を付ける。
- 文法の `id` は、`src/sample/grammar.ts` と同じものを使う。
- `enCredit` と `jaCredit` は英文と訳の出典で、番号と作者名が答えの下に出る。
- `tanaka` は田中コーパス由来の印。アプリは使わない。ほかの人に公開するとき、印の付いた文を除くためにある。

形式の確認は `src/model/files.ts` の `parseAppFile` がする。誤りがあれば読み込まず、理由を画面に出す。
