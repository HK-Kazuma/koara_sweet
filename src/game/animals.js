// オーストラリアの固有種（なかま）データ
// tier: 1=よく会える / 2=ときどき / 3=レア（高いところでしか会えない）
export const ANIMALS = [
  { id: 'kangaroo', name: 'カンガルー', tier: 1, bg: '#ffe3c2',
    fact: 'しっぽを「5本目の足」のように使って体を支える。赤ちゃんは数か月間、お腹の袋の中で育つ。' },
  { id: 'wombat', name: 'ウォンバット', tier: 1, bg: '#f0dfcf',
    fact: 'フンがサイコロのような四角い形をしている、ちょっと不思議な動物。穴掘りの名人。' },
  { id: 'quokka', name: 'クオッカ', tier: 1, bg: '#ffeccc',
    fact: '口角が上がった笑顔のような顔から「世界一しあわせな動物」と呼ばれる。' },
  { id: 'emu', name: 'エミュー', tier: 1, bg: '#dfe8f2',
    fact: '飛べない鳥だけど、時速50km近いスピードで走れる。卵をあたためるのはオスの役目。' },
  { id: 'platypus', name: 'カモノハシ', tier: 2, bg: '#d9efe9',
    fact: '哺乳類なのに卵を産む。くちばしで獲物が出すかすかな電気を感じ取って狩りをする。' },
  { id: 'echidna', name: 'ハリモグラ', tier: 2, bg: '#efe6d3',
    fact: 'カモノハシと同じく卵を産む哺乳類。長い舌でアリやシロアリをなめとって食べる。' },
  { id: 'glider', name: 'フクロモモンガ', tier: 2, bg: '#e6e4f5',
    fact: '前足と後ろ足のあいだの膜を広げて、木から木へと空中を滑空する。' },
  { id: 'kookaburra', name: 'ワライカワセミ', tier: 2, bg: '#dcecf9',
    fact: '人の笑い声のような大きな鳴き声で知られる、世界最大級のカワセミのなかま。' },
  { id: 'devil', name: 'タスマニアデビル', tier: 3, bg: '#f6d9dd',
    fact: '現存する最大の肉食有袋類。野生ではタスマニア島にだけ暮らしている。' },
  { id: 'cassowary', name: 'ヒクイドリ', tier: 3, bg: '#d5e3fb',
    fact: '頭に「カスク」と呼ばれるかたいトサカを持つ大きな鳥。足の爪がとてもするどい。' },
  { id: 'numbat', name: 'フクロアリクイ', tier: 3, bg: '#ffe0cc',
    fact: '別名ナンバット。1日に約2万匹ものシロアリを食べる、昼に活動する有袋類。' },
  { id: 'bilby', name: 'ミミナガバンディクート', tier: 3, bg: '#e3e8f3',
    fact: '別名ビルビー。大きな耳で熱を逃がし、乾燥地の巣穴で暮らす。イースターのシンボルにも。' },
];

export const ANIMAL_MAP = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

// 高さに応じて出現する固有種を選ぶ。未発見の子は出やすくする。
export function pickAnimal(height, collected) {
  const pool = [];
  for (const a of ANIMALS) {
    if (a.tier === 2 && height < 70) continue;
    if (a.tier === 3 && height < 180) continue;
    let w = a.tier === 1 ? 1 : a.tier === 2 ? 0.8 : 0.6;
    if (!collected.has(a.id)) w *= 2.6;
    pool.push([a, w]);
  }
  const total = pool.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [a, w] of pool) {
    r -= w;
    if (r <= 0) return a;
  }
  return pool[pool.length - 1][0];
}
