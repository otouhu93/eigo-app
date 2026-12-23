// 単語の見本。語の選び方・意味・例文は Claude が書いた（NGSL や辞書のデータは使っていない）。
import type { Word } from '../model/types';

type Row = [word: string, meaning: string, ...examples: [en: string, ja: string][]];

const rows: Row[] = [
  ['know', '知っている、分かる', ['I [know] his name.', '私は彼の名前を知っています。']],
  ['think', '考える、思う', ['I [think] it will rain.', '雨が降ると思います。']],
  ['want', '欲しい、（want to 〜 で）〜したい', ['Do you [want] some tea?', 'お茶はいかがですか。']],
  [
    'find',
    '見つける、（〜だと）分かる',
    ['I [found] my wallet under the bed.', 'ベッドの下で財布を見つけました。'],
    ['I [find] this book useful.', 'この本は役に立つと思います。'],
  ],
  ['reason', '理由', ['Tell me the [reason].', '理由を教えてください。']],
  ['important', '重要な、大切な', ['This is an [important] question.', 'これは重要な問題です。']],
  ['give', '与える、あげる', ['She [gave] me some advice.', '彼女は私に助言をくれました。']],
  ['tell', '話す、伝える', ['Please [tell] me the truth.', '本当のことを話してください。']],
  ['idea', '考え、思いつき', ['That is a good [idea].', 'それはいい考えですね。']],
  ['different', '違った、異なる', ['We have [different] opinions.', '私たちは意見が違います。']],
  ['try', '試す、努力する', ['Let me [try] again.', 'もう一度やらせてください。']],
  ['need', '必要とする、（need to 〜 で）〜する必要がある', ['You [need] more sleep.', 'あなたにはもっと睡眠が必要です。']],
  ['become', '〜になる', ['He [became] a teacher.', '彼は教師になりました。']],
  ['question', '質問、問題', ['May I ask a [question]?', '質問してもいいですか。']],
  ['always', 'いつも', ['She is [always] kind to me.', '彼女はいつも私に親切です。']],
  [
    'leave',
    '去る、出発する、置いていく',
    ['The train [leaves] at eight.', '電車は八時に出発します。'],
    ['Don’t [leave] your bag here.', 'かばんをここに置いていかないで。'],
  ],
  [
    'mean',
    '意味する、〜のつもりで言う',
    ['What does this word [mean]?', 'この言葉はどういう意味ですか。'],
    ['I didn’t [mean] to hurt you.', 'あなたを傷つけるつもりはありませんでした。'],
  ],
  [
    'keep',
    '保つ、（keep 〜ing で）〜し続ける',
    ['Please [keep] the door open.', 'ドアを開けたままにしておいてください。'],
    ['He [kept] talking.', '彼は話し続けました。'],
  ],
  ['problem', '問題、困りごと', ['That is not a [problem].', 'それは問題ではありません。']],
  ['enough', '十分な、十分に', ['We have [enough] time.', '時間は十分あります。']],
  ['begin', '始まる、始める', ['The class [begins] at nine.', '授業は九時に始まります。']],
  ['seem', '〜のように見える、〜らしい', ['He [seems] tired today.', '彼は今日、疲れているようです。']],
  ['show', '見せる、示す', ['[Show] me your ticket, please.', '切符を見せてください。']],
  ['example', '例', ['Can you give me an [example]?', '例を挙げてもらえますか。']],
  ['often', 'しばしば、よく', ['I [often] walk to work.', '私はよく歩いて仕事に行きます。']],
  ['believe', '信じる、〜だと思う', ['I [believe] you.', '私はあなたを信じます。']],
  ['happen', '起こる', ['What [happened] to him?', '彼に何があったのですか。']],
  ['possible', '可能な、ありうる', ['Is it [possible] to change the date?', '日にちを変えることはできますか。']],
  ['change', '変える、変わる、変化', ['The weather [changed] suddenly.', '天気が急に変わりました。']],
  ['without', '〜なしで、〜しないで', ['I can’t live [without] music.', '私は音楽なしでは生きられません。']],
  ['understand', '理解する、分かる', ['I don’t [understand] this sentence.', 'この文が理解できません。']],
  ['remember', '覚えている、思い出す', ['Do you [remember] me?', '私を覚えていますか。']],
  ['fact', '事実', ['This story is based on [facts].', 'この話は事実に基づいています。']],
  ['agree', '賛成する、意見が合う', ['I [agree] with you.', 'あなたに賛成です。']],
  ['difficult', '難しい', ['This book is [difficult] for me.', 'この本は私には難しいです。']],
  ['decide', '決める', ['I [decided] to go alone.', '一人で行くことに決めました。']],
  ['explain', '説明する', ['Please [explain] the rule.', 'その規則を説明してください。']],
  ['almost', 'ほとんど、もう少しで', ['It is [almost] noon.', 'もうすぐ正午です。']],
  ['although', '〜だけれども', ['[Although] it was cold, we went out.', '寒かったけれども、私たちは出かけました。']],
  ['exist', '存在する', ['Do ghosts really [exist]?', '幽霊は本当に存在しますか。']],
];

export const words: Word[] = rows.map(([word, meaning, ...examples]) => ({
  word,
  meaning,
  examples: examples.map(([en, ja], i) => ({ id: `sample:w-${word}-${i + 1}`, en, ja })),
}));
