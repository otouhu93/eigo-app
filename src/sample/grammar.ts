// 文法の見本。文・訳・解説は Claude が書いた。
// 順番と id は要件定義書の付録 A に合わせてある。id は学習記録に残るので、後から変えない。
import type { GrammarItem } from '../model/types';

type Row = [en: string, ja: string, wrong1: string, wrong2: string, wrong3: string];

function item(id: string, title: string, explanation: string, rows: Row[]): GrammarItem {
  return {
    id,
    title,
    explanation,
    questions: rows.map(([en, ja, ...wrong], i) => ({ id: `sample:${id}-${i + 1}`, en, ja, wrong })),
  };
}

export const grammar: GrammarItem[] = [
  item(
    'be',
    'be 動詞（am / are / is）',
    '「〜です」「〜にいる・ある」を表す。形は主語で決まる。I は am、you と複数は are、それ以外の 1 人・1 つは is。',
    [
      ['I [am] a student.', '私は学生です。', 'is', 'are', 'be'],
      ['My parents [are] in the kitchen.', '両親は台所にいます。', 'is', 'am', 'be'],
      ['This book [is] very interesting.', 'この本はとてもおもしろいです。', 'are', 'am', 'be'],
      ['You [are] right.', 'あなたの言うとおりです。', 'is', 'am', 'be'],
    ],
  ),
  item(
    'present',
    '一般動詞の現在形',
    'ふだんの習慣や、今の状態を表す。主語が I・you・複数なら、動詞はもとの形のまま。be 動詞（am / are / is）を一緒に置かない。',
    [
      ['I [drink] coffee every morning.', '私は毎朝コーヒーを飲みます。', 'drinks', 'drinking', 'am drink'],
      ['We [live] in a small town.', '私たちは小さな町に住んでいます。', 'lives', 'living', 'are live'],
      ['They [play] soccer after school.', '彼らは放課後にサッカーをします。', 'plays', 'playing', 'are play'],
      ['You [speak] English very well.', 'あなたは英語をとても上手に話します。', 'speaks', 'speaking', 'are speak'],
    ],
  ),
  item(
    'third-s',
    '三人称単数現在の -s',
    '主語が he・she・it や、I と you 以外の 1 人・1 つのとき、現在のことを言う動詞に -s を付ける。go → goes、study → studies、have → has に注意。',
    [
      ['She [likes] cats.', '彼女は猫が好きです。', 'like', 'liking', 'to like'],
      ['My father [works] at a hospital.', '父は病院で働いています。', 'work', 'working', 'to work'],
      ['He [has] two brothers.', '彼には兄弟が二人います。', 'have', 'having', 'haves'],
      ['Tom [studies] math every day.', 'トムは毎日、数学を勉強します。', 'study', 'studys', 'studying'],
    ],
  ),
  item(
    'do',
    '否定文・疑問文（do / does）',
    '一般動詞の否定文は don’t、疑問文は Do を使う。主語が he・she・it や 1 人・1 つなら doesn’t と Does。そのとき、後ろの動詞に -s は付けない。',
    [
      ['I [don’t] like carrots.', '私はにんじんが好きではありません。', 'doesn’t', 'am not', 'isn’t'],
      ['She [doesn’t] eat meat.', '彼女は肉を食べません。', 'don’t', 'isn’t', 'not'],
      ['[Do] you know his name?', '彼の名前を知っていますか。', 'Does', 'Are', 'Is'],
      ['Does your brother [play] the piano?', 'お兄さんはピアノを弾きますか。', 'plays', 'playing', 'played'],
    ],
  ),
  item(
    'plural',
    '名詞の複数形',
    '数えられるものが 2 つ以上なら、名詞に -s を付ける。box → boxes、city → cities のようにつづりが変わるものや、child → children のような特別な形もある。',
    [
      ['I have two [dogs].', '私は犬を二匹飼っています。', 'dog', 'doges', 'a dog'],
      ['There are three [boxes] on the table.', 'テーブルの上に箱が三つあります。', 'box', 'boxs', 'boxies'],
      ['Many [children] are playing in the park.', 'たくさんの子どもが公園で遊んでいます。', 'child', 'childs', 'childrens'],
      ['I visited five [cities] last year.', '私は去年、五つの都市を訪れました。', 'city', 'citys', 'cityes'],
    ],
  ),
  item(
    'pronoun',
    '代名詞（I / my / me / mine など）',
    '文の中での働きで形が変わる。「〜は」は I・he、「〜の」は my・his、「〜を・〜に」は me・him、「〜のもの」は mine・his。「〜の」の形は、必ず後ろに名詞を置く。',
    [
      ['This is [my] bag.', 'これは私のかばんです。', 'me', 'mine', 'I'],
      ['I often help [him].', '私はよく彼を手伝います。', 'he', 'his', 'he’s'],
      ['This umbrella is [mine].', 'このかさは私のものです。', 'my', 'me', 'I'],
      ['[Their] house is very old.', '彼らの家はとても古いです。', 'They', 'Them', 'Theirs'],
    ],
  ),
  item(
    'imperative',
    '命令文',
    '「〜しなさい」「〜してください」は、主語を置かず、動詞のもとの形で始める。「〜してはいけません」は Don’t、「〜しましょう」は Let’s を前に置く。',
    [
      ['Please [open] the window.', '窓を開けてください。', 'opens', 'opening', 'opened'],
      ['[Be] careful.', '気をつけて。', 'Is', 'Are', 'Being'],
      ['[Don’t] run in the hallway.', '廊下を走ってはいけません。', 'Doesn’t', 'Not', 'Isn’t'],
      ['[Let’s] go home.', '家に帰りましょう。', 'Let', 'Lets', 'Let’s to'],
    ],
  ),
  item(
    'wh',
    '疑問詞（what / who / where / when / why / how など）',
    'たずねたい内容の語を、文のはじめに置く。what 何、who だれ、where どこ、when いつ、why なぜ、how どうやって・どのくらい。後ろは、ふつう疑問文の語順になる。',
    [
      ['[Where] do you live?', 'どこに住んでいますか。', 'What', 'Who', 'When'],
      ['[When] is your birthday?', '誕生日はいつですか。', 'Where', 'Who', 'Why'],
      ['[Why] are you so tired?', 'なぜそんなに疲れているのですか。', 'What', 'Where', 'Who'],
      ['[How] do you go to school?', '学校へはどうやって行きますか。', 'What', 'Who', 'Where'],
    ],
  ),
  item(
    'present-cont',
    '現在進行形',
    '「（今）〜している」は、be 動詞（am / are / is）＋ 動詞の ing 形。know や like のように状態や気持ちを表す動詞は、ふつうこの形にしない。',
    [
      ['I am [reading] a book now.', '私は今、本を読んでいます。', 'read', 'reads', 'to read'],
      ['She [is] cooking dinner.', '彼女は夕食を作っています。', 'are', 'does', 'has'],
      ['What are you [doing]?', '何をしているのですか。', 'do', 'does', 'did'],
      ['They are not [listening] to me.', '彼らは私の話を聞いていません。', 'listen', 'listens', 'to listen'],
    ],
  ),
  item(
    'can',
    '助動詞 can',
    '「〜できる」は can ＋ 動詞のもとの形。主語が何でも can は変わらず、動詞に -s も付けない。「〜できない」は can’t、「〜できますか」は Can を前に出す。',
    [
      ['My sister can [swim] fast.', '姉は速く泳げます。', 'swims', 'swimming', 'to swim'],
      ['I [can’t] find my keys.', 'かぎが見つかりません。', 'don’t can', 'can’t to', 'not can'],
      ['[Can] you help me?', '手伝ってくれますか。', 'Are', 'Is', 'Have'],
      ['He can [play] the guitar.', '彼はギターが弾けます。', 'plays', 'playing', 'played'],
    ],
  ),
  item(
    'past',
    '過去形（一般動詞・be 動詞）',
    '過去のことは、動詞を過去形にする。多くは -ed を付けるが、go → went のように特別な形もある。be 動詞は was / were。didn’t や Did を使うとき、動詞はもとの形に戻す。',
    [
      ['I [went] to the library yesterday.', '私は昨日、図書館に行きました。', 'go', 'goed', 'gone'],
      ['She [was] busy last week.', '彼女は先週、忙しかったです。', 'is', 'were', 'did'],
      ['We [watched] a movie last night.', '私たちは昨夜、映画を見ました。', 'watch', 'watching', 'watches'],
      ['I didn’t [see] him.', '私は彼を見ませんでした。', 'saw', 'seen', 'seeing'],
    ],
  ),
  item(
    'past-cont',
    '過去進行形',
    '「（そのとき）〜していた」は、was / were ＋ 動詞の ing 形。過去のある時点で、動作の途中だったことを表す。',
    [
      ['I was [sleeping] at that time.', '私はそのとき眠っていました。', 'sleep', 'slept', 'sleeps'],
      ['They [were] talking about you.', '彼らはあなたのことを話していました。', 'was', 'are', 'did'],
      ['It [was] raining when I left home.', '家を出たとき、雨が降っていました。', 'is', 'were', 'did'],
      ['What were you [doing] last night?', '昨夜は何をしていましたか。', 'do', 'did', 'done'],
    ],
  ),
  item(
    'future',
    '未来（will / be going to）',
    '未来のことは、will か be going to を使い、後ろに動詞のもとの形を置く。前から決めていた予定は be going to、その場で決めたことや予想は will が多い。',
    [
      ['I will [call] you tonight.', '今夜、電話します。', 'calls', 'calling', 'called'],
      ['We are [going] to visit Kyoto next month.', '私たちは来月、京都を訪れる予定です。', 'go', 'went', 'will'],
      ['It [will] be sunny tomorrow.', '明日は晴れるでしょう。', 'is', 'was', 'is going'],
      ['She is going to [buy] a new car.', '彼女は新しい車を買うつもりです。', 'buys', 'buying', 'bought'],
    ],
  ),
  item(
    'modal',
    '助動詞（must / have to / should / may など）',
    'must・have to「〜しなければならない」、should「〜したほうがよい」、may「〜してもよい・〜かもしれない」。don’t have to は「〜しなくてよい」で、must not「〜してはいけない」とは違う。',
    [
      ['You [should] see a doctor.', '医者に診てもらったほうがいいですよ。', 'have', 'may', 'can’t'],
      ['I [have to] finish this report today.', '今日、この報告書を終えなければなりません。', 'has to', 'have', 'should to'],
      ['You [don’t have to] hurry.', '急がなくていいですよ。', 'must not', 'don’t must', 'haven’t'],
      ['It [may] rain this afternoon.', '今日の午後は雨が降るかもしれません。', 'is', 'has', 'must'],
    ],
  ),
  item(
    'there-is',
    'There is / There are',
    '「（場所に）〜がある・いる」と、初めて話に出すものを紹介する言い方。後ろの名詞が 1 つなら is、2 つ以上なら are。過去のことなら was / were。',
    [
      ['There [is] a cat under the chair.', 'いすの下に猫がいます。', 'are', 'has', 'have'],
      ['There [are] many temples in Kyoto.', '京都にはたくさんのお寺があります。', 'is', 'has', 'have'],
      ['[Is] there a bank near here?', 'この近くに銀行はありますか。', 'Are', 'Does', 'Has'],
      ['There [was] a big tree here.', 'ここには大きな木がありました。', 'is', 'were', 'had'],
    ],
  ),
  item(
    'conj',
    '接続詞（when / if / because / that）',
    '文と文をつなぐ語。when「〜するとき」、if「もし〜なら」、because「〜なので」、that「〜ということ」。「〜するとき」「もし〜なら」の中では、未来のことも現在形で言う。',
    [
      ['I was happy [when] I heard the news.', 'その知らせを聞いたとき、うれしかったです。', 'if', 'or', 'what'],
      ['I stayed home [because] I was sick.', '具合が悪かったので、家にいました。', 'so', 'if', 'that'],
      ['[If] it rains tomorrow, we will stay home.', 'もし明日雨が降ったら、私たちは家にいます。', 'That', 'But', 'Because'],
      ['I think [that] he is right.', '私は、彼が正しいと思います。', 'what', 'if', 'because'],
    ],
  ),
  item(
    'to-inf',
    '不定詞（名詞・形容詞・副詞の働き）',
    'to ＋ 動詞のもとの形で、「〜すること」「〜するための・〜すべき」「〜するために」を表す。どの意味かは、前の語とのつながりで決まる。',
    [
      ['I want [to drink] some water.', '水が飲みたいです。', 'drink', 'drinking', 'drinks'],
      ['She went to the store [to buy] milk.', '彼女は牛乳を買うために店へ行きました。', 'buy', 'bought', 'buys'],
      ['I have a lot of homework [to do].', '私には、やるべき宿題がたくさんあります。', 'do', 'doing', 'does'],
      ['It started [to rain].', '雨が降り始めました。', 'rain', 'rains', 'rained'],
    ],
  ),
  item(
    'gerund',
    '動名詞',
    '動詞の ing 形で「〜すること」を表す。enjoy・finish・stop（やめる）の後ろと、at・for などの前置詞の後ろでは、to 〜 ではなく ing 形を使う。',
    [
      ['I enjoyed [talking] with you.', 'あなたと話せて楽しかったです。', 'talk', 'to talk', 'talked'],
      ['He finished [writing] the letter.', '彼は手紙を書き終えました。', 'write', 'to write', 'wrote'],
      ['She is good at [singing].', '彼女は歌うのが得意です。', 'sing', 'to sing', 'sings'],
      ['Thank you for [helping] me.', '手伝ってくれてありがとう。', 'help', 'to help', 'helped'],
    ],
  ),
  item(
    'compare',
    '比較（-er / -est、more / most、as ... as）',
    '「〜より…」は -er か more ... ＋ than、「いちばん…」は the ＋ -est か most ...。長めの語に more / most を使う。「〜と同じくらい…」は as ... as で、間の語はもとの形のまま。',
    [
      ['My bag is [heavier] than yours.', '私のかばんは、あなたのより重いです。', 'heavy', 'heaviest', 'more heavy'],
      ['This is the [oldest] building in the city.', 'これは市内でいちばん古い建物です。', 'old', 'older', 'most old'],
      ['She is as [tall] as her mother.', '彼女は母親と同じくらいの背の高さです。', 'taller', 'tallest', 'more tall'],
      ['This question is [more difficult] than that one.', 'この問題はあれより難しいです。', 'difficult', 'difficulter', 'most difficult'],
    ],
  ),
  item(
    'passive',
    '受け身',
    '「〜される・〜されている」は、be 動詞 ＋ 過去分詞。いつのことかは be 動詞の形で示す（is / was / will be）。「〜によって」は by を使う。',
    [
      ['This temple was [built] in 1603.', 'この寺は 1603 年に建てられました。', 'build', 'building', 'builds'],
      ['English is [spoken] in many countries.', '英語は多くの国で話されています。', 'speak', 'spoke', 'speaking'],
      ['This picture [was] painted by my uncle.', 'この絵は、おじによって描かれました。', 'did', 'has', 'were'],
      ['The window was [broken] last night.', '窓は昨夜、割られました。', 'break', 'broke', 'breaking'],
    ],
  ),
  item(
    'patterns',
    '文型（SVC、SVOO、SVOC）',
    '動詞によって、後ろの形が決まっている。look・become ＋ 状態（〜に見える・〜になる）、give・show ＋ 人 ＋ もの（人に〜を）、call・make ＋ 人・もの ＋ 名前・状態（〜を…と呼ぶ・…にする）。',
    [
      ['You look [tired].', '疲れているように見えます。', 'tire', 'tiredly', 'to tire'],
      ['My uncle gave [me] a watch.', 'おじは私に腕時計をくれました。', 'I', 'my', 'to me'],
      ['The news made her [happy].', 'その知らせを聞いて、彼女はうれしくなりました。', 'happily', 'happiness', 'to happy'],
      ['We call [him] Ken.', '私たちは彼をケンと呼びます。', 'he', 'his', 'to him'],
    ],
  ),
  item(
    'perfect',
    '現在完了（完了・経験・継続）',
    'have / has ＋ 過去分詞で、過去のことを今とつなげて言う。「もう〜した」「〜したことがある」「ずっと〜している」の 3 つの意味がある。yesterday のような過去の時を示す語とは使わない。',
    [
      ['I have already [eaten] lunch.', '私はもう昼食を食べました。', 'eat', 'ate', 'eating'],
      ['She has [lived] here for ten years.', '彼女はここに十年住んでいます。', 'live', 'lives', 'living'],
      ['Have you ever [been] to Canada?', 'カナダに行ったことがありますか。', 'be', 'was', 'being'],
      ['He [has] just left the office.', '彼はちょうど会社を出たところです。', 'have', 'is', 'was'],
    ],
  ),
  item(
    'perfect-cont',
    '現在完了進行形',
    'have / has been ＋ 動詞の ing 形で、前に始めた動作を「今までずっと〜している」と言う。know や like のように状態を表す動詞は、この形にせず、ふつうの現在完了を使う。',
    [
      ['It has been [raining] since this morning.', '今朝からずっと雨が降っています。', 'rain', 'rained', 'rains'],
      ['I have [been] waiting for an hour.', '私は一時間ずっと待っています。', 'be', 'being', 'was'],
      ['She has been [studying] for three hours.', '彼女は三時間ずっと勉強しています。', 'study', 'studied', 'studies'],
      ['How long [have] you been learning English?', 'どのくらいの間、英語を学んでいますか。', 'are', 'do', 'has'],
    ],
  ),
  item(
    'to-inf-2',
    '不定詞の発展（It is ... to 〜、疑問詞 ＋ to 〜、want 人 to 〜）',
    'It is ... (for 人) to 〜 は「（人が）〜するのは…だ」。how to 〜 は「〜のしかた」、what to 〜 は「何を〜すればよいか」。want・ask・tell ＋ 人 ＋ to 〜 は「人に〜してほしい・頼む・言う」。',
    [
      ['It is important [to sleep] well.', 'よく眠ることは大切です。', 'sleep', 'sleeps', 'slept'],
      ['I don’t know how [to use] this machine.', 'この機械の使い方がわかりません。', 'use', 'using', 'used'],
      ['I want you [to come] with me.', 'あなたに一緒に来てほしいです。', 'come', 'came', 'comes'],
      ['It is easy [for] him to solve this problem.', '彼がこの問題を解くのは簡単です。', 'of', 'to', 'with'],
    ],
  ),
  item(
    'bare-inf',
    '原形不定詞（let / make / help ＋ 人 ＋ 動詞の原形）',
    'let・make・help ＋ 人 の後ろは、to を付けず、動詞のもとの形にする。let は「（許して）〜させる」、make は「（無理に）〜させる」、help は「〜するのを手伝う」。help は to を付けることもある。',
    [
      ['Let me [introduce] myself.', '自己紹介をさせてください。', 'to introduce', 'introducing', 'introduced'],
      ['My mother made me [clean] my room.', '母は私に部屋を掃除させました。', 'to clean', 'cleaning', 'cleans'],
      ['He helped me [carry] the boxes.', '彼は箱を運ぶのを手伝ってくれました。', 'carries', 'carried', 'carrying'],
      ['Please let me [know] your address.', 'あなたの住所を教えてください。', 'to know', 'knowing', 'knows'],
    ],
  ),
  item(
    'participle',
    '分詞の後置修飾',
    '名詞の後ろに ing 形や過去分詞のかたまりを置いて、その名詞を説明する。「〜している」なら ing 形、「〜された」なら過去分詞。',
    [
      ['The girl [playing] the piano is my sister.', 'ピアノを弾いている女の子は、私の妹です。', 'play', 'plays', 'played'],
      ['This is a picture [taken] by my father.', 'これは父が撮った写真です。', 'take', 'took', 'taking'],
      ['Look at the dog [running] over there.', 'あそこを走っている犬を見て。', 'runs', 'ran', 'to run'],
      ['The language [spoken] in Brazil is Portuguese.', 'ブラジルで話されている言語は、ポルトガル語です。', 'speaks', 'spoke', 'speaking'],
    ],
  ),
  item(
    'relative',
    '関係代名詞（who / which / that）',
    '名詞の後ろに文をつなげて、その名詞を説明する。人なら who、ものなら which。that はどちらにも使える。後ろの文に主語が別にあるとき（the book I bought）は、省略できる。',
    [
      ['I have a friend [who] lives in London.', '私には、ロンドンに住んでいる友だちがいます。', 'which', 'whose', 'what'],
      ['This is the bus [which] goes to the station.', 'これは駅に行くバスです。', 'who', 'whose', 'what'],
      ['The man [who] called me was my teacher.', '私に電話をかけてきた男性は、先生でした。', 'which', 'he', 'what'],
      ['This is the book [that] I bought yesterday.', 'これは私が昨日買った本です。', 'who', 'what', 'it'],
    ],
  ),
  item(
    'indirect-q',
    '間接疑問',
    '疑問文を別の文の中に入れると、疑問詞 ＋ 主語 ＋ 動詞 の順になる。do・does・did は消えて、動詞を主語と時に合わせた形にする（Where does he live? → where he lives）。',
    [
      ['I know where [he lives].', '私は、彼がどこに住んでいるか知っています。', 'does he live', 'lives he', 'he live'],
      ['Do you know what [this is]?', 'これが何か知っていますか。', 'is this', 'this are', 'are this'],
      ['I don’t know when [she left].', '彼女がいつ出発したのか、私は知りません。', 'did she leave', 'left she', 'she leave'],
      ['Tell me why [you are] angry.', 'なぜ怒っているのか教えてください。', 'are you', 'you is', 'do you'],
    ],
  ),
  item(
    'subjunctive',
    '仮定法過去（I wish ...、If I were ...）',
    '「もし（今）〜なら…なのに」「〜ならいいのに」と、今の事実と違うことを言うとき、動詞を過去形にする。be 動詞は、主語が何でも were をよく使う。もう一方の文には would・could を置く。',
    [
      ['If I [were] you, I would wait.', 'もし私があなたなら、待つでしょう。', 'am', 'be', 'is'],
      ['I wish I [could] fly.', '空を飛べたらいいのに。', 'can', 'will', 'am'],
      ['If I had time, I [would] help you.', '時間があれば、あなたを手伝うのですが。', 'will', 'do', 'am'],
      ['If I [knew] his number, I would call him.', '彼の番号を知っていれば、電話するのですが。', 'know', 'known', 'knows'],
    ],
  ),
];
