import { goBack } from '../nav';

/** データの出典とライセンス（要件定義書 5.5） */
export function Credits({ sample }: { sample: boolean }) {
  return (
    <main class="page">
      <h1>クレジット</h1>

      {sample && (
        <section>
          <p>いまは見本データを使っています。見本の文・訳・解説は Claude が書いたもので、次の 3 つのデータは入っていません。</p>
        </section>
      )}

      <section>
        <h2>例文</h2>
        <p>
          例文は <Link href="https://tatoeba.org/">Tatoeba</Link> から取得しています（
          <Link href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</Link>
          ）。例文を問題の形式に加工しています。文番号と作者名は、それぞれの問題の答えの下に出しています。
        </p>
      </section>

      <section>
        <h2>単語の一覧</h2>
        <p>
          単語の一覧は <Link href="https://www.newgeneralservicelist.com/">NGSL</Link>（Browne, Culligan,
          Phillips）をもとにしています（
          <Link href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>）。
        </p>
      </section>

      <section>
        <h2>単語の意味</h2>
        <p>
          単語の意味は <Link href="https://github.com/kujirahand/EJDict">EJDict-hand</Link>
          （パブリックドメイン）から取得しています。
        </p>
      </section>

      <section>
        <h2>ソフトウェア</h2>
        <p>
          復習の時期の計算に <Link href="https://github.com/open-spaced-repetition/ts-fsrs">ts-fsrs</Link>
          （FSRS）を使っています。
          <Link href="./licenses.txt">使っているソフトウェアのライセンス</Link>
        </p>
      </section>

      <footer class="dock">
        <button class="primary" onClick={goBack}>
          設定に戻る
        </button>
      </footer>
    </main>
  );
}

function Link({ href, children }: { href: string; children: string }) {
  return (
    <a class="plain" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
