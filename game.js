// =========================================================================
// game.js : リコリス・リコイル
//   ・抽選は spec.js。ここは見せ方と操作だけ
//   ・ly0.4：操作と進行をリゼロv17.03と同じ形に
//       通常時：長押しハンドル／1回転／先バレオート／当りオート／リセット（何も起きない回転は一瞬、先バレと当たりだけじっくり見せる）
//       RUSH：長押しハンドル／ST 1回転／RUSHオート／スキップ（自分で打つ）
//       数値：現在/総回転・収支（持ち玉×4円−総投資）・総投資・持ち玉、直近セッションの差玉グラフ、大当たり履歴
//   ・ly0.5：見せる所（当たりと分かる瞬間・嬉しい所）は長く、よくある所はパッと。ボタン演出は液晶にボタンを出す
//       上乗せ潜伏（JUDGE で 3000 に見せて、次の右打ちで 1/25 の発覚抽選）・告知カスタム・リゼロの音（少し変えたもの）
// =========================================================================
'use strict';
const APP_VERSION = 'ly3.8';
const S = LySpec, SPEC = S.SPEC;
const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
const CHANGELOG = [
  { v: 'ly3.8', d: '2026-12-30', items: ['1月1日から「1日10万円勝負」が始まります。全員同じ10万円分で、その日の収支を競います。残りは画面に出ます'] },
  { v: 'ly3.7', d: '2026-12-30', items: ['回転率は、台の画面の数字パネルの上に出るようになりました（今日その台で自分が打った分の実測）'] },
  { v: 'ly3.5', d: '2026-12-28', items: ['初当たりに、めったに見られない演出を追加'] },
  { v: 'ly3.1', d: '2026-12-26', items: ['上の帯とボタンの並びを3台でそろえました（ホールへは左上から）', 'ハンドルと1回転をひとつにまとめました（タップで1回転・長押しで連続）'] },
  { v: 'ly3.0', d: '2026-12-21', items: ['虹の背景のときは役物も虹に光るように', '「4人集合」「目のアップ」で役物が下りる位置を帯のまん中にそろえ、「右を狙え」の千束の文字が見えないように', '長押しで文字や画像が選択されないように', 'RUSHの「LAST」が出ても、まだ当たることがあるように（最後の1回転の当たり・「実は当たり」でもLASTが出ます）', 'ホールの「みんなの履歴」に、当たり・RUSHが出るように', '日付が変わっても総回転が0に戻らないことがあったのを直しました'] },
  { v: 'ly2.9', d: '2026-12-21', items: ['上乗せの「START」が下から動いて見えないように', 'おめでとうスマホはRUSH確定の時だけ', '差玉グラフの右上の「最大」も今日の記録に'] },
  { v: 'ly2.8', d: '2026-12-18', items: ['RUSH履歴：上乗せ潜伏が発覚した時、見せていた札がUDの札とだぶって残らないように（出玉は今までどおり正しいです）'] },
  { v: 'ly2.7', d: '2026-12-18', items: ['「今日のこの台」を台番号ごとに（回転率は台ごとに違うため）。この版から数えます'] },
  { v: 'ly2.6', d: '2026-12-18', items: ['台データのいちばん上に「今日のこの台」（回転率・総回転・大当たり・今のハマり）'] },
  { v: 'ly2.5', d: '2026-12-18', items: ['差玉グラフを「今日のこの台」に（再読み込みしても0に戻りません。日付が変わると0から）', '筐体が揺れても役物が枠の後ろに回らないように', '「台データ」と「マイデータ」を分けました。RUSH履歴の内訳を色つきの札に', '設定の並びを変更（先バレ→自動ボタン→音）。音の詳細で効果音・演出音の音量とイコライザー'] },
  { v: 'ly2.4', d: '2026-12-18', items: ['設定に「自動ボタン」を追加（ボタンが出てから約1秒で自動で押します。虹のボタンは手で押します）'] },
  { v: 'ly2.3', d: '2026-12-18', items: ['ULTIMATE DRIVE中の真島JUDGEのあとのテンポを良く'] },
  { v: 'ly2.2', d: '2026-12-18', items: ['正式版に（「仮版」の表示をなくしました）', 'RUSHに入る時の SPECIAL BONUS の画面をなくして、そのままRUSHへ', 'RUSHオート：先バレで止まったあと、自動で再開するように'] },
  { v: 'ly2.1', d: '2026-12-18', items: ['マイデータに「先月」を追加'] },
  { v: 'ly2.0', d: '2026-12-18', items: [
    '台データに「ランキング」タブ。名前を押すと、その人の詳細が見られます',
    'マイデータを新しく（今日・昨日・今月・通算、グラフ、ランキングの順位）',
  ] },
  { v: 'ly1.9', d: '2026-12-18', items: [
    '名前を聞く画面の「あとで」ボタンを灰色に',
    'ホールとのつなぎを整理（遊び方は変わりません）',
  ] },
  { v: 'ly1.8', d: '2026-12-18', items: [
    'KingAndoサウザンドに入店！ホールから台番号を選んで座れるように',
    '持ち玉はホール共通の財布に。日付が変わると自動で精算',
    '回転率は台番号と日付で決まるように（回転率の設定はなくなりました）',
    'リセットボタンは「🏠 ホール」に',
    '台データに「🏠 ホール」タブ（生涯収支・ホールのランキング）',
    '設定に名前の欄。リコリコのランキングに参加できるように',
  ] },
  { v: 'ly1.7', d: '2026-12-18', items: [
    'ボタンを押した時に、少し沈むように',
    '当たりのあとは図柄をバラバラに戻すように',
    'いくつかの場面の絵を縦長の液晶に合わせて新しく',
    '＋の数字を宝石の絵に',
    'チンアナゴボーナスの演出を見直し',
    '750の当たりの時の動きを軽く',
    '画像の位置のズレなど細かい所を修正',
  ] },
  { v: 'ly1.6', d: '2026-12-18', items: [
    '「📖 遊び方」を追加（スペック・ゲームの流れ・ボタンの説明）',
    'リザルトの背景が出玉で変わるように',
    'ULTIMATE DRIVE は1ラウンド10発に。カウントの数字をきれいに',
    '演出のテンポを全体的に見直し（同じ告知が続く所を減らしました）',
    'RUSH中の保留の色の意味を調整',
    'ウォールナットの成功・失敗を台データに記録',
    '表示の重なりなど細かい所を修正',
  ] },
  { v: 'ly1.5', d: '2026-12-17', items: [
    '筐体を新しく（画面の端まで広く、役物は上の枠に）。液晶を広く使えるように配置を見直し',
    'リザルトを液晶の中に（背景の絵と称号はいろいろ）',
    '通常時に新しい予告・演出をいくつか追加',
    'ミズキの先バレの金・虹を新しい絵に',
    'ULTIMATE DRIVE中の見せ方をいろいろ改良（JUDGE・違和感・上乗せの予告など）',
    'ウォールナットの銃撃を分かりやすく。ボタンの出し方を見直し',
    'RUSH中のいくつかの演出の出方を調整。保留を大きく表示',
    '場面の切り替えを速く',
  ] },
  { v: 'ly1.4', d: '2026-12-16', items: [
    '先バレキャラに「ミックス」を追加して、おすすめに（いろいろなキャラが出ます）',
    'チンアナゴBONUSの見た目を新しく',
    'RUSH中の当たり図柄の出方を実機に近く',
    'リコリコルーレットの宝石が回らないように',
    'ULTIMATE DRIVE中の上乗せの見せ方を強く。START の画面をすっきり',
    '一発告知の前の暗転をしっかり',
    'ウォールナットの銃撃を分かりやすく',
    '「実は当たり」のあとに背景が出ない不具合を直しました',
    'LAST・エアーなどを新しい素材に。新しい演出を少し追加',
  ] },
  { v: 'ly1.3', d: '2026-12-16', items: [
    'ULTIMATE DRIVE の入りを作り直し（ラウンド消化 → 神からのギフト → 右を狙え!! → START）',
    '上乗せの見せ方をド派手に（役物が上がる瞬間に虹の＋3000）。上乗せは1回ずつ見せるように',
    '金の銃弾が右上から飛んでくるように',
    'リコリコルーレットは RUSH中の演出に',
    'クルミ・ミズキの先バレ、バランス取らなきゃな予告を強く',
    '3000BONUS の払い出し画面を見やすく。JUDGE のあとも最後まで払い出すように',
    'ロゴが光るように。画像の数字のコンマをなくしました',
    '使っていなかった素材をいろいろな場面に追加',
    'テストモードを作り直し（タブ分け・見たら ✓・全部順番に再生・いつ押しても予約）',
  ] },
  { v: 'ly1.2', d: '2026-12-16', items: [
    'クルミの先バレが出ない不具合を直しました（暗転 → スーツケース → 虹のウォールナット → 「ちょろいね」→ 当たり）',
  ] },
  { v: 'ly1.1', d: '2026-12-16', items: [
    '3000BONUSは「3000or6000」の煽り → 外れたら、まれに払い出しの終盤にノイズ → 真島強襲究極JUDGE の流れに',
    'RUSH中の当たりの見せ方の選択（告知カスタム）をなくして、デフォルト1本でいろいろな演出が出るように',
    'ULTIMATE DRIVE中の上乗せに、ラウンド中の真島強襲究極JUDGEと、入賞の瞬間のうわのせを追加',
    'ULTIMATE DRIVE中に、いくつかの「何かが違う」演出を追加',
    '上乗せのボタンを数字に重ならない位置に',
    '当たった時の見せ方を、突発と暗転の2通りに（メリハリ）',
    'クルミの先バレは暗転 → スーツケース → 「ちょろいね」→ そのまま当たり',
    'チンアナゴBONUSを作り直し（左右の端にチンアナゴ、小さい魚がたくさん泳ぐ）',
    'RUSHチャレンジ失敗の画面をすっきり',
  ] },
  { v: 'ly1.0', d: '2026-12-16', items: [
    '文字やロゴを役物の下に出すように（役物と重ならない位置へ）',
    '回る光と光の粒をなくして軽く。揺れとフラッシュは残しています',
    '3000が決まった時は虹の背景に虹の「3000」。3000BONUSは1ラウンド300個×10ラウンドで払い出し',
    'JUDGEは払い出しの終盤にノイズが走ってから。3000に決まっても残念な音は鳴らしません',
    '6000ジャッジに、まれに左右とも6000のあおり',
    'ULTIMATE DRIVEはカウント7から。上乗せに「ボタン → 金の銃弾がガラスを撃ち抜く」型を追加。＋3000の数字を特大に',
    'RUSH中に、まれに起きる演出をいくつか追加',
    'SSSは青空と虹の背景に。6がそろうとミズキが3人',
    'ウォールナットは金・緑・虹の3段階',
    '通常時：真島強襲ZONE、バランス取らなきゃな予告、リコリコルーレット、画面破り予告、デイリーダイアリー保留を追加',
    'たきなの先バレは一発の弾痕から。ミズキは緑→金→虹。クルミは暗転→スーツケース→「ちょろいね」',
    'チンアナゴBONUSを速く（暗い所から光って始まる）。昇格する時だけ FINAL → GET GET GET',
    'RUSHチャレンジ失敗の画面を追加。たきなの先バレの出現率を元に戻しました',
  ] },
  { v: 'ly0.9', d: '2026-12-15', items: [
    '当たりで役物が上がったら、そろった図柄を画面いっぱいに',
    '当たりの演出を1場面ずつ長めに。RUSHの回転も少しだけゆっくり',
    'JUDGEのあおりに金額（3000／6000）と紫のノイズ、ウォールナット',
    '数字の告知をもっと大きく、もっと派手に',
    'チンアナゴはテンパイなしでそのままボーナス',
    '先バレの音のズレを修正。RUSH確定の先バレもすり抜けあり',
    '演出中は保留などを消して、画面を広く'
  ] },
  { v: 'ly0.8', d: '2026-12-15', items: [
    'RUSH中の当たりを作り直し：暗転のあと、750はそのまま速く／3000以上は役物が落ちて青く光る',
    '6000ジャッジ・真島強襲究極JUDGE・上乗せ潜伏の発覚を作り直し',
    'ULTIMATE DRIVE の上乗せジャッジ（ラウンド消化）を追加',
    '背景をすべて新しい絵に',
    'スマホ先読みは出たら当たりに',
    '保留にカバンとコーヒーカップを追加'
  ] },
  { v: 'ly0.7', d: '2026-12-15', items: [
    'RUSH中の上の表示を実機風に（連チャン・残りG・TOTAL を枠と数字の画像で）',
    '保留（フクロウ）が出るように。めったに見られない保留も…',
    'RUSH中の予兆と即当りの演出を追加（オートはアツい所で止まります）',
    '750からの昇格',
    '真島強襲究極JUDGE・ULTIMATE DRIVE・上乗せ・TOTAL を作り直し（暗転・叩きつけ・光の筋）',
    '3000は派手に、6000はもっと派手に',
    'ボタン演出の画像を新しく'
  ] },
  { v: 'ly0.6', d: '2026-12-15', items: [
    '液晶に出るボタン（PUSH）をタップしても押せるように（液晶のどこでもOK）',
    '役物が落ちた瞬間に虹の背景に',
    '3000・6000・上乗せはロゴ画像で。同じことを言う文字の表示は消しました',
    'テンポをさらに短く',
    '先バレ クルミを作り直し',
    'RUSH中に暗転するびっくり演出',
    '音量・イコライザーは −／＋ ボタンに（スクロール中に変わらないように）',
    'テストモード：RUSH中の演出も通常時からすぐ見られるように'
  ] },
  { v: 'ly0.5', d: '2026-12-15', items: [
    'ボタン演出は液晶にボタンが出るように。文字の重なりをなくし、説明の文字は暗い帯の上に',
    'テンポ：よくある所（先バレ・弱いリーチ・750・右打ち）はパッと、当たりと分かる瞬間やUDはじっくり',
    '役物が上がってから背景が変わるように',
    'チンアナゴBONUSは役物が落ちない「チャージ」に',
    '真島強襲究極JUDGE を作り直し（3000と6000が交互に光る・数字とボタンの色）',
    '新しい演出：？？？',
    'RUSH中の当たりの見せ方（告知カスタム）を設定で選べるように',
    '当たり音・先バレ音はリゼロの音を少し変えたものに'
  ] },
  { v: 'ly0.4', d: '2026-12-15', items: [
    '操作をリゼロと同じ形に：下のボタンは常に表示（長押しハンドル・1回転・先バレオート・当りオート・リセット）',
    'RUSHは自分で打つ形に（ST 1回転・RUSHオート・スキップ）',
    '何も起きない回転は一瞬で、先バレと当たりはじっくり見せるようにしました',
    '収支は「持ち玉×4円−総投資」。リセットで今回の分だけ0に戻ります（通算は残ります）',
    '大当たり履歴・直近セッションの差玉グラフ',
    'テンパイ図柄に意味が付きました（7は激アツ）',
    '「演出を見る」ボタン（設定のいちばん下）'
  ] },
  { v: 'ly0.3', d: '2026-12-15', items: ['実機どおりのスペック・先バレ・チンアナゴBONUS・役物・RUSH一式・白い筐体'] }
];
// 演出の長さ（ミリ秒）。アツい場面ほど長く
//   ly0.5：パッと行く所（先バレ・弱いリーチ・ハズレ・750・右打ち）は短く、見せる所（当たりと分かる瞬間・RUSH獲得・UD・上乗せ・発覚）は長く
const TM = { sb: 1100, sbBig: 1700, reach: { 7: 3000, 3: 2000, 1: 1800, 5: 1500, 2: 1100, 4: 1100, 6: 1100 }, gasse: 350, drop: 800, fig: 1500, rise: 500, align: 600,
  l777: 1500, first: 1500, lyco: 1000, chal: 1000, ok: 1600, ng: 1000,
  chinTitle: 1600, chinRound: 650, chinGlow: 1700, rushLogo: 1800, rushStart: 700, v: 300, dankon: 700, rdrop: 800, rfig: 900, l750: 800, l3000: 1100, g3000: 1100,
  six: 1000, judgeIn: 1600, roulette: 2000, judgeOk: 1700, judgeNg: 1100, ud: 2200, u6000: 1600, plus: 1500, plusNg: 700, udget: 2200, end: 800, walnut: 900 };

const $ = (id) => document.getElementById(id);
const rnd = Math.random;
const R = LyRecords;
let G = R.data.g;
let testMode = false, autoPush = false;
// ly2.4：自動ボタン（設定でON/OFF。リゼロと共通の設定）。ボタンが出てから約1秒で押す。虹（プレミア）は手で押す
(() => { try { if (!localStorage.getItem('dayan:autoBtnV')) { localStorage.setItem('dayan:autoBtnV', '1'); localStorage.setItem('dayan:autoBtn', '0'); } } catch (e) {} })();      // 自動ボタンは初めはオフ。前にONにした端末も、一度だけオフに戻す（リゼロ・リコリコ共通）
const autoBtnOn = () => { try { return localStorage.getItem('dayan:autoBtn') === '1'; } catch (e) { return false; } };
const TF = { next: null, sb: undefined, stHit: false, st1: false, route: null, reveal: false, pre: null, hold: null, promo: null, wal2: false, sss: false, udTotsu: false, udDbl: false };

const fmt = (n) => Math.round(n).toLocaleString();
const yen = (n) => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString() + '円';
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const wait = sleep;

// =========================================================================
// 回転率エンジン（リゼロと同じしくみ）。ボーダー（実獲得・等価）は約16.5回
// =========================================================================
const RateEngine = (() => {
  const CENTER = 16.2, MIN = 12.0, MAX = 24.0;   // ly1.9：上限をリゼロと同じ24.0に（ホールの回転率がリゼロと同じになったため）
  const hash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const clamp = (v) => Math.min(MAX, Math.max(MIN, v));
  let dayKey = '', base = CENTER, cur = CENTER, acc = 0;
  function jst() { const d = new Date(Date.now() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function bonusOf(t) { const zoro = t.m === t.d || t.d === 11 || t.d === 22, seven = t.d % 10 === 7; return zoro && seven ? 2.5 : (zoro || seven) ? 1.5 : 0; }
  function newDay() {
    const t = jst(), key = `${t.y}${t.m}${t.d}`; if (key === dayKey) return; dayKey = key;
    const r = rng(hash(`${R.data.pid}:${key}`)), wide = r() < 0.06;
    base = clamp(CENTER + gauss(r) * (wide ? 3.4 : 1.4) + bonusOf(t)); cur = base; acc = 0;
    try { const hb = window.KA && KA.unit ? KA.rateBase() : null; if (hb != null && Number.isFinite(+hb)) { base = Math.min(MAX, Math.max(MIN, +hb)); cur = base; } } catch (e) {}
    const w = hallWobble(); if (w != null) cur = w;   // ly3.7：最初の1,000円から揺らす（元の値がそのまま見えないように）
    // ly1.8：ホールの台番号×日付で決まる元の値
  }
  function hallWobble() { try { return window.KA && KA.unit && KA.rateWobble ? KA.rateWobble(base) : null; } catch (e) { return null; } }   // ly3.7：2027/1/1から、揺れは共通部品で決める
  function onSpent(balls) { newDay(); acc += balls; while (acc >= 250) { acc -= 250; const w = hallWobble(); cur = w != null ? w : clamp(base + (cur - base) * 0.55 + gauss(Math.random) * 1.0); } return cur; }
  return { onSpent, get current() { newDay(); return cur; } };
})();
function rotNow() { return RateEngine.current; }   // ly1.8：回転率の設定（固定）はなくした。1日の中の揺れは今までどおり

// =========================================================================
// 画面の部品
// =========================================================================
const reels = [0, 1, 2].map(i => $('r' + i));
const setDigit = (i, n) => { const img = reels[i].querySelector('img'); img.src = n === 'S' ? 'zu_S.webp' : +n === 6 ? 'ly_d6_new.webp' : `ly_d${n}.webp`; /* ly1.3：6は新しい図柄 */ img.alt = String(n); };
const setDigits = (a, b, c) => { setDigit(0, a); setDigit(1, b); setDigit(2, c); };
const r7 = () => 1 + Math.floor(rnd() * 7);
const spinVisual = (on) => reels.forEach(r => r.classList.toggle('spin', on));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));   // ly1.7
function randomMiss() { let a = r7(), b = r7(), c = r7(); if (a === c) c = (c % 7) + 1; setDigits(a, b, c); }

let phase = 'NORMAL';           // NORMAL・PRESENT（演出中）・RUSH・RPRESENT（RUSH中の演出）
let autoMode = null, autoTimer = null;
let holding = false, holdTimer = null, holdLock = false;

function flash(ms = 260) { $('flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: ms }); }
function shake(px = 6) { Fx.shakeLcd([[0, 0], [px, -px / 2], [-px, px / 2], [0, 0]], 240); }   // ly2.5：役物は枠より前のまま
async function banner(t1, t2, t3 = '', cls = '', ms = 1400) {
  hideCut();
  const b = $('banner'); b.querySelector('.t1').textContent = t1; const e2 = b.querySelector('.t2'); e2.textContent = t2; e2.className = 't2 ' + cls; b.querySelector('.t3').innerHTML = t3;
  b.style.display = 'flex'; b.animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 200 });
  if (ms) { await wait(ms); b.style.display = 'none'; }
}
const hideBanner = () => { $('banner').style.display = 'none'; };
let toastTimer = null;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, ms); }
const dim = (on, color, deep = false) => { const d = $('dim'); d.classList.toggle('on', on); d.classList.toggle('deep', on && deep); d.style.background = on && color ? color : ''; };
function setBg(name) { $('bg').style.backgroundImage = name ? `url(${name}.webp)` : 'none'; }
function setBg2(name, wide = false, filt = '') { const b = $('bg2'); b.style.filter = name ? filt : ''; if (name) { b.style.backgroundImage = `url(${name}.webp)`; b.style.backgroundSize = wide ? '100% auto' : 'cover'; b.style.backgroundColor = wide ? '#000' : ''; } b.style.opacity = name ? 1 : 0; }   // ly1.5：wide＝横長の絵を切らずに横いっぱい
function lcdStatus(title, sub) { const s = $('lcdStatus'); if (title == null) { s.style.display = 'none'; return; } s.style.display = ''; $('stTitle').textContent = title; $('stSub').textContent = sub || ''; }

// ---- ly1.4：プレミアの虹のふち（リゼロの素材を透明にしたもの。形と透明度だけ動かすので軽い）----
let premiaT = null;
function premia(ms = 2600) {
  const p = $('premia'); if (!p) return; clearTimeout(premiaT);
  if (!p.classList.contains('on')) { p.getAnimations().forEach(a => a.cancel()); p.classList.add('on'); p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); }
  premiaT = setTimeout(() => { const a = p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }); a.onfinish = () => { p.classList.remove('on'); a.cancel(); }; }, ms);
}
function premiaOff() { const p = $('premia'); if (!p) return; clearTimeout(premiaT); p.classList.remove('on'); p.getAnimations().forEach(a => a.cancel()); }

// ---- カットイン：画像ごとに表示の大きさを決める（文字が切れないぎりぎりまで大きく、余白は同じ絵をぼかして敷く）----
const CUT = { rush_start_v: { z: 1, y: -9 }, sb_mizuki_gold: { z: 1.42 }, sb_mizuki_rb: { z: 1.42 }, sb_chisato: { z: 1.42 }, sb_chisato_rb: { z: 1.42 }, sb_takina: { z: 1.42 }, sb_mizuki: { z: 1.9, y: 4 }, sb_kurumi: { z: 1.42 },
  sb_robota: { z: 1.4 }, sb_majima: { z: 1.35 }, sb_ct: { z: 1.42 }, chin_title: { z: 1.6 }, rush_start: { z: 1.35 }, judge_majima: { z: 1.6, y: 3 }, judge_chisato: { z: 1.6 } };
const LOGO = { kurumi_case: .5, logo_777: .94, logo_first: .86, logo_750: .8, logo_3000: .84, logo_6000: .92, logo_p3000: .92, logo_ud: .9, logo_udget: .94, logo_rush: .9, logo_challenge: .76, logo_spbonus: .8, badge_6000: .7, chin_fish: 1 };
function showCut(key, opt = {}) {
  hideBanner();
  const c = $('cut'), img = c.querySelector('.cimg'); const isLogo = key in LOGO;
  c.className = isLogo ? 'logo' : 'band';
  $('reels').style.visibility = isLogo ? 'hidden' : '';             // ly1.3：ロゴの間は図柄を消す（重ねない）
  c.style.background = isLogo ? (opt.clear ? 'transparent' : 'rgba(2,3,12,.45)') : 'transparent';
  if (!isLogo) { const cb = c.querySelector('.cbg'); cb.style.backgroundImage = `url(${key}.webp)`; cb.style.filter = ''; }
  img.src = key + '.webp';
  const cfg = isLogo ? { z: LOGO[key] } : (CUT[key] || { z: 1 });
  img.style.width = (cfg.z * 100) + '%';
  img.style.top = `calc(50% + ${(isLogo ? 6 : 9) + (cfg.y || 0) + (opt.y || 0)}%)`;
  img.style.filter = opt.filter || '';
  c.querySelector('.ctxt.top').innerHTML = opt.top || ''; c.querySelector('.ctxt.bot').innerHTML = opt.bot || '';
  c.querySelectorAll('.ctxt').forEach(t => { t.style.fontSize = opt.fs || '8cqw'; });
  c.style.display = 'block';
  img.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.5,1)' });
  return img;
}
function hideCut() { const c = $('cut'); c.style.display = 'none'; $('reels').style.visibility = ''; c.querySelector('.cimg').getAnimations().forEach(a => a.cancel()); }
async function cut(key, ms, opt) { showCut(key, opt); await wait(ms); if (!(opt && opt.keep)) hideCut(); }
const T = (txt, cls = 'rdt') => `<span class="${cls}" style="filter:drop-shadow(0 3px 0 rgba(0,0,0,.7))">${txt}</span>`;

// ---- 役物：通常は上の枠で赤白青。暗い場面は消灯。当たりは毎回、液晶の真ん中より下まで落ちて虹＋千束＆たきながせり上がる ----
const Yaku = {
  el: $('yaku'), logo: $('yakuLogo'),
  want: 'on', rbBg: false,
  set(s) { this.want = s; this.paint(); },
  paint() { const s = this.rbBg || this.force ? 'rb' : this.want, src = `yaku_${s}.webp`; if (!this.logo.src.endsWith(src)) this.logo.src = src; },
  //   ly0.5：落ちている間は背景を変えない（役物で見えないので）。上がってから背景を変える
  //   ly1.4：above＝役物が落ちている間、役物の真上に出す画像（虹の3000＝3000確定）。黒の下敷き（.fxbase）は外して背景を見せる
  async drop(rush = false, bg, above) {
    const fb = $('fx').querySelector('.fxbase'); if (fb) fb.remove();
    this.set('rb'); this.el.classList.add('drop'); this.el.classList.toggle('low', !!above); $('cab').classList.add('hitrb'); $('reels').style.opacity = 0; setBg2(bg || (rush ? 'bg_rb' : 'bg_rainbow'));   // ly0.9：落ちたらテンパイの図柄は消す。落ちた瞬間に背景を変える（RUSHの3000以上は青い照準）
    LySound.gashan(); flash(220); shake(10);
    let ab = null;
    if (above) setTimeout(() => { ab = document.createElement('img'); ab.src = above + '.webp'; ab.alt = ''; ab.style.cssText = 'position:absolute;left:50%;top:43%;width:94%;transform:translate(-50%,-50%);z-index:13;pointer-events:none;filter:drop-shadow(0 4px 12px rgba(0,0,0,.7));';
      $('fx').appendChild(ab); Fx.slam(ab, 480, 2); Fx.impact({ px: 10 }); LySound.j3000(); lamp('rainbow', 1600); Fx.vibe([80, 40, 160]); }, 380);
    await wait(rush ? TM.rdrop : TM.drop);
    if (!above) this.el.classList.add('up'); LySound.hit(rush);          // 3000を出す時は千束&たきなは出さない（同じ場所なので）
    await wait((rush ? TM.rfig : TM.fig) + (above ? 900 : 0));
    if (ab) { ab.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); setTimeout(() => ab.remove(), 170); }
  },
  async rise() { this.el.classList.remove('drop', 'up', 'low'); await wait(TM.rise); },
  home() { this.el.classList.remove('drop', 'up', 'low', 'mid'); this.el.style.top = ''; this.set('on'); $('cab').classList.remove('hitrb'); this.el.style.filter = ''; },
  reset() { this.home(); setBg2(null); $('reels').style.opacity = 1; }
};

// ly3.0：虹の背景が出ている間は、役物も虹で光らせる（消灯のままにしない）。背景が消えたら元に戻す
const RB_BG = /bg_(rb|rainbow|sky_rainbow|majima_rb|aloha)[._]/;
setInterval(() => {
  let on = false;
  const b2 = $('bg2'); if (b2 && +getComputedStyle(b2).opacity > 0.3 && RB_BG.test(b2.style.backgroundImage)) on = true;
  if (!on) for (const el of $('fx').querySelectorAll('div[style*="bg_r"], div[style*="bg_sky_rainbow"], div[style*="bg_majima_rb"], div[style*="bg_aloha"]')) { if (RB_BG.test(el.style.background || el.style.backgroundImage)) { on = true; break; } }
  if (on !== Yaku.rbBg) { Yaku.rbBg = on; Yaku.paint(); }
}, 120);
// ---- ランプ（モード示唆）：青＜緑＜赤＜虹。左右のLEDも同じ色 ----
const LAMP = { blue: '#2f7bff', green: '#2fe06a', red: '#ff3355', rainbow: 'rb' };
let lampTimer = null, lampOff = null;
function lamp(color, ms = 1400) {
  const h = $('halo'), cab = $('cab'); clearInterval(lampTimer); clearTimeout(lampOff);
  cab.classList.remove('lp-blue', 'lp-green', 'lp-red', 'lp-rb');
  if (!color) { h.style.opacity = 0; return; }
  if (color === 'rainbow') { let k = 0; const C = ['#ff4f6e', '#ffd54a', '#59ff8a', '#33e1ff', '#b46bff']; lampTimer = setInterval(() => { h.style.boxShadow = `0 0 26px 14px ${C[k++ % 5]}`; }, 90); }
  else h.style.boxShadow = `0 0 26px 14px ${LAMP[color]}`;
  h.style.opacity = 1; cab.classList.add('lp-' + (color === 'rainbow' ? 'rb' : color));
  LySound.lamp(color);
  lampOff = setTimeout(() => { clearInterval(lampTimer); h.style.opacity = 0; cab.classList.remove('lp-blue', 'lp-green', 'lp-red', 'lp-rb'); }, ms);
}

// ---- ボタン演出：押すまで待つ（ボタン・ハンドル・Space のどれでも）----
let pushResolve = null;
//   color：'normal'・'gold'・'rb'（虹は濃厚）。液晶にボタンを出し、説明の文字は出さない
//   液晶のボタン・液晶のどこをタップしても押せる
function pushWait(color = 'normal', opt = {}) {
  return new Promise(res => {
    const p = $('push'); p.className = (color === 'normal' ? '' : color) + (opt.oshite ? ' oshite' : ''); p.style.display = 'block'; $('lcd').classList.add('pushing');
    p.querySelector('.pb img').src = color === 'takina' ? 'btn_takina.webp' : color === 'small' ? 'ly_btn.webp' : 't_push.webp';   // ly1.5：small＝文字なしの小さいボタン
    p.querySelector('.pb').animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    $('btnWrap').classList.add('push'); LySound.pushWait(); if (color === 'rb' || color === 'takina') { LySound.lamp('rainbow'); Fx.vibe(120); } else if (color === 'gold') LySound.kyuin();
    pushResolve = () => { pushResolve = null; p.classList.add('pressed'); setTimeout(() => { p.style.display = 'none'; p.classList.remove('pressed'); }, 110); $('lcd').classList.remove('pushing'); $('btnWrap').classList.remove('push'); flash(160); setControls(); res(); };   // ly1.7：押したボタンが沈んでから消える
    setControls();
    if (testMode && autoPush) setTimeout(() => { if (pushResolve) pushResolve(); }, 500);
    else if (autoBtnOn() && color !== 'rb' && color !== 'takina') { const me = pushResolve; setTimeout(() => { if (pushResolve === me && pushResolve) pushResolve(); }, 1000); }
  });
}

// ---- 弾痕ランプ・ターゲット（コードで描く）----
function drawDankon(kind) {
  const s = $('dankon'); if (!kind) { s.style.display = 'none'; return; }
  const col = kind === 'rb' ? 'url(#dkrb)' : '#ffffff';
  let rays = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, r1 = 14, r2 = 30 + (i % 3) * 10; rays += `<line x1="${50 + r1 * Math.cos(a)}" y1="${50 + r1 * Math.sin(a)}" x2="${50 + r2 * Math.cos(a)}" y2="${50 + r2 * Math.sin(a)}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`; }
  s.innerHTML = `<defs><linearGradient id="dkrb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ff4f6e"/><stop offset=".25" stop-color="#ffd54a"/><stop offset=".5" stop-color="#59ff8a"/><stop offset=".75" stop-color="#33e1ff"/><stop offset="1" stop-color="#b46bff"/></linearGradient>
    <filter id="dkg"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g filter="url(#dkg)">${rays}<circle cx="50" cy="50" r="12" fill="#111" stroke="${col}" stroke-width="4"/></g>`;
  s.style.display = 'block'; s.animate([{ transform: 'scale(2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220 });
}
function drawTarget(hit) {
  const s = $('target'); if (hit == null) { s.style.display = 'none'; return; }
  s.innerHTML = `<g fill="none" stroke="${hit ? '#ffd54a' : '#ff4d63'}" stroke-width="2.2"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="10"/>
    <line x1="50" y1="2" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="98"/><line x1="2" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="98" y2="50"/></g>
    <rect x="38" y="40" width="24" height="20" rx="3" fill="#2a2f45" stroke="#9fb3ff"/><text x="50" y="55" font-size="11" font-weight="900" text-anchor="middle" fill="#9fffe0">W</text>`;
  s.style.display = 'block';
}

// =========================================================================
// 液晶の光：流れる花びら＋当たりの時に弾ける光の粒（コードで描く）
// =========================================================================
const Stage = (() => {
  const cv = $('stage'), c = cv.getContext('2d');
  let W = 0, H = 0, P = [], SP = [], mode = 'normal', last = 0;
  function size() { const r = cv.getBoundingClientRect(); if (r.width < 10) return; const dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const spawn = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : -20, s: 4 + Math.random() * 7, vy: 12 + Math.random() * 18, vx: -6 + Math.random() * 12, a: Math.random() * 6.28, va: -1 + Math.random() * 2, ph: Math.random() * 6.28 });
  const COL = ['#ff4f6e', '#ffd54a', '#59ff8a', '#33e1ff', '#b46bff', '#ffffff'];
  function burst(n = 50) { if (!W) size(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 260; SP.push({ x: W / 2, y: H * 0.55, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 1, c: COL[i % COL.length], s: 2 + Math.random() * 3 }); } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 33) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!W) size(); if (!W) return;
    const want = mode === 'rush' ? 18 : 8;
    while (P.length < want) P.push(spawn(true)); if (P.length > want) P.length = want;
    c.clearRect(0, 0, W, H); const t = now / 1000;
    P.forEach((p, i) => {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.ph) * 10) * dt; p.a += p.va * dt; if (p.y > H + 24) P[i] = spawn(false);
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = mode === 'rush' ? 'rgba(255,90,110,.7)' : 'rgba(255,140,160,.45)';
      c.beginPath(); c.moveTo(0, -p.s * 1.6); c.bezierCurveTo(p.s * .55, -p.s * .6, p.s * .35, p.s * .9, 0, p.s * 1.6); c.bezierCurveTo(-p.s * .2, p.s * .6, -p.s * .45, -p.s * .7, 0, -p.s * 1.6); c.fill(); c.restore();
    });
    for (let i = SP.length - 1; i >= 0; i--) {
      const p = SP[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt * 0.8; if (p.life <= 0) { SP.splice(i, 1); continue; }
      c.globalAlpha = p.life; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.28); c.fill(); c.globalAlpha = 1;
    }
  }
  window.addEventListener('resize', size);
  requestAnimationFrame((n) => { last = n; size(); frame(n); });
  return { set(m) { mode = m; }, burst };
})();

// =========================================================================
// 数値パネル・直近セッションの差玉グラフ（リゼロと同じ）
// =========================================================================
const sessionDiff = () => Math.round(G.balls - (G.sit || 0) - G.invest * SPEC.BALLS_PER_1K / 1000);   // ly1.8：座ってからの増減
const sessionYen = () => (G.balls - (G.sit || 0)) * SPEC.YEN_PER_BALL - G.invest;
function graphRecord(force) {
  if (!G.pts) G.pts = [0];
  if (!force && ++G.ptN < 12) return; G.ptN = 0;
  const v = sessionDiff(); const pts = G.pts;
  if (pts[pts.length - 1] !== v || force) { pts.push(v); if (pts.length > 400) { const t = [pts[0]]; for (let i = 1; i < pts.length - 1; i += 2) t.push(pts[i]); t.push(pts[pts.length - 1]); G.pts = t; } }
  Slump.schedule();
}
const Slump = (() => {
  const cv = $('slump'); let q = false, lastMs = 0;
  function draw() {
    lastMs = performance.now();
    // ly2.5：今日のこの台の差玉（マイデータの「今日の差玉グラフ」と同じ線）。再読み込みでも0に戻らず、日付が変わると0から。テスト中は今までどおり座ってから
    let pts, cur;
    if (!R.test) { const gr = R.data.graph; pts = (gr && gr.day === R.dayOf() && gr.a && gr.a.length ? gr.a : [0]).slice(); cur = Math.round(R.today().profit / 4); }
    else { pts = (G.pts && G.pts.length ? G.pts : [0]).slice(); cur = sessionDiff(); }
    if (pts[pts.length - 1] !== cur) pts.push(cur);
    const peak = Math.max(0, ...pts), bottom = Math.min(0, ...pts);
    $('slDiff').textContent = `${cur >= 0 ? '+' : ''}${fmt(cur)}発`; $('slDiff').style.color = cur > 0 ? '#3ee69a' : cur < 0 ? '#ff6b8a' : '#fff';
    $('slFoot').textContent = R.test ? 'テスト中（座ってから・記録しません）' : '今日のこの台（日付が変わると0から）';
    $('slPeak').textContent = `最高 ${peak >= 0 ? '+' : ''}${fmt(peak)} / 最低 ${fmt(bottom)}`;
    // ly2.9：右上の「最大」も今日の分（日付が変わると0）。RUSH中はそのRUSHの今の数も入れる
    { const td = R.test ? null : R.today(), live = phase === 'RUSH' || phase === 'RPRESENT', mc = td ? Math.max(td.mc || 0, live ? RS.bonus : 0) : (G.maxChain || 0), mo = td ? Math.max(td.maxTotal || 0, live ? RS.total : 0) : (G.maxOne || 0);
      $('slTop').textContent = `最大 ${mc}連 / ${fmt(mo)}個`; }
    if (document.hidden) return;
    const rect = cv.parentElement.getBoundingClientRect(); if (rect.width < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height, pL = 40, pR = 8, pT = 10, pB = 10, cw = w - pL - pR, ch = h - pT - pB;
    x.clearRect(0, 0, w, h);
    const span = Math.max(5000, peak - bottom), yMin = bottom - span * 0.12, yMax = peak + span * 0.12;
    const toX = (i) => pL + (i / Math.max(1, pts.length - 1)) * cw, toY = (v) => pT + ((yMax - v) / Math.max(1, yMax - yMin)) * ch;
    x.strokeStyle = 'rgba(159,192,255,.12)'; x.lineWidth = 1; x.font = '9px system-ui,sans-serif'; x.fillStyle = '#8a97c8'; x.textAlign = 'right';
    [yMax, 0, yMin].forEach(v => { const y = toY(v); x.beginPath(); x.moveTo(pL, y); x.lineTo(w - pR, y); x.stroke(); const k = Math.round(v / 100) / 10; x.fillText(v === 0 ? '0' : `${k > 0 ? '+' : ''}${k}k`, pL - 4, y + 3); });
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(pL, toY(0)); x.lineTo(w - pR, toY(0)); x.stroke(); x.setLineDash([]);
    x.lineWidth = 2;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; x.beginPath(); x.moveTo(toX(i - 1), toY(a)); x.lineTo(toX(i), toY(b)); x.strokeStyle = (a >= 0 && b >= 0) ? '#facc15' : (a < 0 && b < 0) ? '#f43f5e' : '#fb923c'; x.stroke(); }
    x.fillStyle = cur >= 0 ? '#fef08a' : '#fda4af'; x.beginPath(); x.arc(toX(pts.length - 1), toY(cur), 3, 0, Math.PI * 2); x.fill();
  }
  function schedule() { if (performance.now() - lastMs < 200) { if (!q) { q = true; setTimeout(() => { q = false; draw(); }, 210); } return; } draw(); }
  window.addEventListener('resize', schedule);
  return { draw, schedule };
})();
let dashQ = false;
function drawStatus() {
  if (dashQ) return; dashQ = true;
  requestAnimationFrame(() => {
    dashQ = false;
    $('dCur').textContent = fmt(G.cur); $('dTot').textContent = `総 ${fmt(G.spins || 0)}`; $('hudSpin').textContent = fmt(G.cur);
    const td = R.test ? null : R.today(), y = td ? Math.round(td.profit) : sessionYen(); $('dBal').textContent = yen(y); $('dBal').style.color = y > 0 ? '#3ee69a' : y < 0 ? '#ff6b8a' : '#fff';
    $('dInv').textContent = fmt(td ? td.invest : G.invest) + '円'; $('dBalls').textContent = fmt(Math.floor(G.balls)) + '発';
    if (phase === 'RUSH' || phase === 'RPRESENT') {
      $('rbChain').textContent = `${RS.bonus}連`; $('rbDisp').textContent = fmt(RS.total) + '個'; $('rbNet').textContent = fmt(RS.net) + '発'; $('rbUd').textContent = RS.udN + '回';
      $('rbBal').textContent = yen(y); $('rbBal').style.color = y > 0 ? '#3ee69a' : y < 0 ? '#ff6b8a' : '#fff';
    }
  });
}
function afterChange(force = false) { R.sync(G); R.graphSample(force); graphRecord(force); drawStatus(); }

// ---- 大当たり履歴（リゼロの履歴と同じ：何回転で・何が・何連・出玉）----
const KIND = { PREMIUM: 'Premium', FIRST: 'First', LYCORIS: 'Lycoris', CHIN: 'チンアナゴ' };
function histRows(list) {
  if (!list.length) return '<div class="empty">まだ大当たりがありません</div>';
  return `<div class="hrow hhead"><span>回転</span><span>種類</span><span class="n">連</span><span class="n">出玉（純増）</span></div>` +
    list.map(x => `<div class="hrow"><span class="num">${fmt(x.spin)}回</span><span class="k ${x.ud ? 'u' : x.rush ? 'r' : ''}">${esc(x.kind)}</span><span class="n num">${x.rush ? x.chain + '連' : '-'}</span><span class="n num">${fmt(x.disp)}個<br><span class="sub">${fmt(x.net)}発</span></span></div>`).join('');
}
function drawHistMini() { $('histMini').innerHTML = histRows(R.data.hist.slice(0, 5)); }

// =========================================================================
// 通常時：1回転の抽選（演出なし）。何も起きない回転は一瞬で終わる
// =========================================================================
function useBall() {
  const cost = SPEC.BALLS_PER_1K / rotNow();
  if (window.KA && KA.daySpend) KA.daySpend(cost, G.balls, G.invest);      // 10万円勝負（玉を減らす前に）
  if (G.balls < cost) { G.invest += 1000; G.balls += SPEC.BALLS_PER_1K; R.add('invest', 1000); }
  G.balls -= cost; R.add('used', cost);
  if (!testMode) RateEngine.onSpent(cost);
}
function parseTestSb(v) {
  if (!v) return undefined; if (v === 'none') return null;
  const [c, x] = v.split('_'); const s = { c };
  if (x === 'rb') s.rb = true; if (x === 'su') s.su = true;
  if (c === 'mizuki') s.stage = x ? +x : 3; if (c === 'robota') s.sec = 30;
  return s;
}
function drawSpin() {
  useBall(); G.cur++; G.spins = (G.spins || 0) + 1; R.add('spins');
  let h = null;
  if (testMode && TF.next) { const f = TF.next; TF.next = null; if (f.k !== 'MISS') h = S.finishHit(Object.assign({}, f), rnd); }
  else if (rnd() < SPEC.NORMAL) h = S.drawHit(rnd);
  let sb = testMode ? parseTestSb(TF.sb) : undefined; TF.sb = undefined;
  if (sb === undefined) sb = R.data.set.sb === 'none' ? null : R.data.set.sb === 'mix' ? S.drawSakibareMix(h, rnd) : S.drawSakibare(R.data.set.sb, h, rnd);
  R.sync(G); graphRecord(false); drawStatus();
  return { h, sb };
}

// ---- 先バレのカットイン（約2秒）----
const SB_IMG = { chisato: 'sb_chisato', takina: 'sb_takina', mizuki: 'sb_mizuki', kurumi: 'sb_kurumi', robota: 'sb_robota', majima: 'sb_majima', ct: 'sb_ct' };
async function showSakibare(sb) {
  // ly0.9：音と画像を同じ瞬間に（前は音が遅れて鳴ることがあった）
  const big = sb.rb || sb.su || sb.c === 'kurumi' || sb.c === 'ct' || (sb.c === 'mizuki' && sb.stage >= 3);
  const ms = (big ? TM.sbBig : TM.sb) * 1.3;
  const key = sb.c === 'chisato' && sb.rb ? 'sb_chisato_rb' : SB_IMG[sb.c];
  dim(true); Yaku.set('off'); lcdStatus(null);
  if (sb.c !== 'kurumi' && sb.c !== 'takina') { LySound.jingle(sb.c === 'chisato' && sb.rb ? 'chisato_rb' : sb.c); flash(180); shake(6); }
  if (sb.c === 'kurumi') {                                                      // 暗転 → スーツケースのクルミ →「ちょろいね」
    // ly1.1：入賞の瞬間に暗転（プチュン）→ 暗転の中に金に光るスーツケースのクルミ（3秒）→ 虹のウォールナット →「ちょろいね」→ そのまま当たり
    dim(true, '#000', true); LySound.puchun(); await wait(500);
    showCut('kurumi_case', { clear: true, filter: 'drop-shadow(0 0 18px rgba(255,213,74,.9)) drop-shadow(0 0 40px rgba(255,180,0,.7))' }); LySound.kira(); setTimeout(() => LySound.kira(), 1500);   // スーツケースの段階でRUSH確定（キラキラした音）
    $('cut').querySelector('.cimg').animate([{ filter: 'drop-shadow(0 0 10px rgba(255,213,74,.6)) brightness(1)' }, { filter: 'drop-shadow(0 0 34px rgba(255,213,74,1)) brightness(1.25)' }], { duration: 600, iterations: 5, direction: 'alternate' });
    await wait(3000); hideCut();
    const wn = Fx.scene('walnut_rb.webp', { bg: 'dark', rays: false, sparkle: false, w: '86%', y: '58%' });     // 虹のウォールナット
    Fx.slam(wn.img, 420, 1.8); LySound.ud(); lamp('rainbow', 1600); flash(220); shake(10); Fx.vibe([80, 40, 160]);
    await wait(1300); wn.clear();
    showCut('sb_kurumi'); LySound.lamp('rainbow'); flash(200); shake(8);
    await wait(ms); hideCut(); dim(false); Yaku.set('on'); return;
  }
  if (sb.c === 'mizuki') {
    // ミズキ：緑 → 金 → 虹 と光が強くなる
    const GLOW = ['', 'drop-shadow(0 0 14px #2fe06a) drop-shadow(0 0 30px #2fe06a)', 'drop-shadow(0 0 14px #ffd54a) drop-shadow(0 0 32px #ffb000)', 'drop-shadow(0 0 16px #fff) drop-shadow(0 0 34px #ff8af0)', 'drop-shadow(0 0 16px #fff) drop-shadow(0 0 40px #8af0ff)'];
    //   ly1.3：金は金の背景＋脈打つ光（大当り濃厚）、虹は虹の背景（RUSH突入大当り濃厚）。段階ごとに揺れとフラッシュ
    showCut(key, { filter: GLOW[1] }); const mi = $('cut').querySelector('.cimg'), cb = $('cut').querySelector('.cbg');
    // ly1.5：金・虹は絵そのものが変わる（金＝当たり濃厚、虹＝RUSH濃厚）
    for (let i = 2; i <= Math.min(3, sb.stage); i++) {
      await wait(i === 2 ? 620 : 700);
      const gold = i === 2;
      showCut(gold ? 'sb_mizuki_gold' : 'sb_mizuki_rb'); const m2 = $('cut').querySelector('.cimg');
      flash(gold ? 200 : 260); shake(gold ? 9 : 13);
      if (gold) { LySound.holdUp('gold'); lamp('red', 900); m2.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.3) drop-shadow(0 0 18px #ffd54a)' }], { duration: 380, iterations: 6, direction: 'alternate' }); }
      else { LySound.holdUp('sp'); lamp('rainbow', 1400); Fx.vibe([60, 30, 120]); premia(ms + 400); }
    }
    await wait(ms - 300);
  } else if (sb.c === 'robota') {
    showCut(key, { bot: `<span style="color:#fff;filter:drop-shadow(0 2px 0 #000)">この変動は</span> ${T(sb.sec + '秒', sb.sec >= 20 ? 'rbt' : 'rdt')}`, fs: '7.5cqw' });
    await wait(ms + 300);
  } else if (sb.c === 'takina') {                                // たきな：一発の弾痕 → 穴の向こうにたきな
    dim(true, '#000', true); LySound.shot(1.2); shake(10); flash(160);
    const sc = Fx.scene(null, { bg: 'dark', rays: false, sparkle: false });
    const gl = sc.add('glass_hole.webp', 'top:56%;width:240%;'); Fx.slam(gl, 220, 1.3); LySound.crack();
    await wait(650); sc.clear(); dim(true);
    showCut(key); LySound.jingle('takina'); await wait(ms);
  } else if (sb.su) {
    showCut(key); await wait(800); lamp('rainbow', 1200); flash(160); shake(6); premia(ms + 200); await wait(ms);
  } else {
    showCut(key); if (sb.rb) { lamp('rainbow', 1400); premia(ms + 200); } await wait(ms);
  }
  $('cut').querySelector('.cimg').classList.remove('hueAnim'); $('cut').querySelector('.cbg').classList.remove('hueAnim'); hideCut(); dim(false); Yaku.set('on');
}

// ---- ly1.0：通常時の予告（どれも見せ方だけ。当たりの確率は変えない）----
//   出た時の当たりの割合（信頼度）が狙いの値になるように、ハズレのリーチ（先バレのガセ）で出す割合を決める
function notRate(aHit, trust, sb) {
  const pm = sb && SB_MISS(sb) || 0; if (!pm) return 0;
  return Math.min(1, aHit * SPEC.NORMAL * (1 - trust) / (trust * (1 - SPEC.NORMAL) * pm));
}
const SB_MISS = (sb) => (sb.mix ? S.MIX_MISS[sb.c] : S.SB[sb.c] && S.SB[sb.c].miss) || 0;
const toRushOf = (h) => !!h && (h.k === 'PREMIUM' || h.k === 'FIRST' || (h.k === 'LYCORIS' && h.ok) || (h.k === 'CHIN' && h.up));
function pickNormalPre(h, sb) {                                   // 返り値：'zone' | 'balance' | 'break' | null（ly1.3：ルーレットはRUSH中へ）
  if (testMode && TF.npre) { const t = TF.npre; TF.npre = null; return t; }
  if (h && h.k === 'CHIN') return null;
  const r = rnd();
  // ly1.5：目のアップ（信頼度 約60%）・4人集合（約70%）を追加
  // ly3.0：落ちブル音が鳴る演出（バランス予告・4人集合）は RUSH になる当たりの時だけ（ハズレ・RUSHにならない当たりでは出さない）
  if (h) { const rs = toRushOf(h); return r < 0.03 && rs ? 'break' : r < 0.08 ? (rs ? 'balance' : null) : r < 0.16 ? 'zone' : r < 0.22 ? 'eyes' : r < 0.27 ? (rs ? 'four' : null) : null; }   // 画面破りは RUSH になる当たりだけ
  const z = notRate(0.08, 0.70, sb), b = 0, e = notRate(0.06, 0.60, sb), f = 0;
  return r < b ? 'balance' : r < b + z ? 'zone' : r < b + z + e ? 'eyes' : r < b + z + e + f ? 'four' : null;
}
const txtDiv = (sc, html, top, fs = '8cqw') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:50%;width:100%;top:${top};transform:translate(-50%,-50%);text-align:center;font-weight:900;font-size:${fs};`; d.innerHTML = html; sc.el.appendChild(d); return d; };
// 真島強襲ZONE：緑の真島の背景にロゴ（リーチ前）
async function majimaZone() {
  const d = await Fx.dark(300, { beam: false, fade: 60 }); LySound.puchun();
  const sc = Fx.scene(rnd() < 0.5 ? 'logo_majimazone.webp' : 'logo_majimazone2.webp', { bgimg: 'bg_majima_green', w: '96%', y: '58%' }); d.remove();
  Fx.slam(sc.img, 520, 1.8); LySound.slash(); Fx.impact({ color: '#7dffb0', px: 10 }); Fx.vibe(100);
  await wait(1500); await sc.out(160); R.add('npZone');
}
// バランス取らなきゃな予告：「準備はいいか？」→ 赤いガラスが割れる → 暗転（リーチが熱くなる）
async function balanceNotice() {
  const sc = Fx.scene(null, { bgimg: 'bg_ranshya', bgf: 'brightness(.6)' });
  const t = sc.add('t_junbi.webp', 'top:60%;width:100%;'); Fx.slam(t, 480, 1.7); LySound.alarm(); shake(6);
  await wait(1300);
  const gl = sc.add('glass_hole.webp', 'top:58%;width:260%;filter:sepia(1) saturate(6) hue-rotate(-50deg);'); Fx.slam(gl, 240, 1.3);
  LySound.crack(); flash(200); shake(14); Fx.vibe([80, 40, 140]); Fx.impact({ color: '#ff3355', px: 14 });
  await wait(650); sc.clear();
  const d = await Fx.dark(500, { beam: false, fade: 40 }); LySound.puchun();
  const s2 = Fx.scene('majima_utte.webp', { bgimg: 'bg_ranshya', bgf: 'brightness(.4)', w: '100%', y: '58%' }); d.remove();      // ly1.3：真島のカットイン → 乱射の背景のままリーチへ
  Fx.slam(s2.img, 520, 1.6); Fx.impact({ color: '#ff4a1c', px: 14 }); LySound.slash(); Fx.vibe([100, 50, 100]);
  await wait(1300); await s2.out(160); setBg2('bg_ranshya', false, 'brightness(.5) saturate(.85)'); R.add('npBalance');   // ly1.6：図柄が見えるように暗く
}
// リコリコルーレット：止まった所が金なら当たり
// ly1.3：リコリコルーレット（RUSH中）：V に止まれば 750以上、W に止まれば 3000以上、青はハズレ。上の宝石の所に止まった場所で決まる
const ROU = { V: [180, 190, 310, 330], W: [62, 88], blue: [0, 10, 40, 50, 100, 110, 120, 150, 215, 240, 270, 350] };
async function roulette(kind) {
  const sc = Fx.scene(null, { bgimg: 'bg_roulette' });
  // ly1.4：外枠と上の宝石は止めたまま、内側の円盤だけ回す（同じ絵を3枚重ねて切り抜く）
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:50%;top:60%;width:86%;aspect-ratio:770/800;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.7));'; sc.el.appendChild(box);
  const lay = (css) => { const i = document.createElement('img'); i.src = 'roulette.webp'; i.alt = ''; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;' + css; box.appendChild(i); return i; };
  lay('');                                                                                                   // 外枠（止まっている）
  const wh = lay('clip-path:circle(40.2% at 49.87% 53.6%);transform-origin:49.87% 53.6%;');                   // 回る円盤
  lay('clip-path:polygon(42% 0,58% 0,58% 15.5%,42% 15.5%);');                                                // 上の宝石（止まっている）
  box.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.4)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 320 });
  const L = ROU[kind] || ROU.blue, a = L[Math.floor(rnd() * L.length)];
  LySound.reach(); await wait(300);
  const tk = setInterval(() => LySound.tick(), 110);
  wh.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * 5 - a}deg)` }], { duration: 2800, easing: 'cubic-bezier(.15,.7,.25,1)', fill: 'forwards' });
  await wait(2800); clearInterval(tk);
  if (kind === 'V' || kind === 'W') {
    flash(240); Fx.impact({ color: kind === 'W' ? '#fff' : '#ffd54a', px: kind === 'W' ? 14 : 9 }); LySound.kira(); LySound.kyuin();
    lamp(kind === 'W' ? 'rainbow' : 'red', 1400); if (kind === 'W') { Fx.vibe([100, 40, 180]); shake(12); }
    wh.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6) drop-shadow(0 0 24px #ffd54a)' }], { duration: 220, iterations: 4, direction: 'alternate' });
  } else LySound.stop();
  await wait(kind === 'blue' ? 600 : 1100); await sc.out(150); R.add('roulette');
}
// 画面破り予告：ボタン → 画面が割れて → そのまま当たり（リーチなし）
async function breakNotice() {
  const sc = Fx.scene(null, { bg: 'transparent', halo: false, rays: false, sparkle: false });      // ly1.5：いつもの背景のままボタン → 押したらガラスが割れる
  LySound.kyuin();
  await pushWait('rb');
  sc.el.style.background = 'rgba(0,0,0,.35)';
  LySound.shot(1.3); const gl = sc.add('glass_hole.webp', 'top:56%;width:260%;'); Fx.slam(gl, 240, 1.3);
  LySound.crack(); shake(16); flash(260); Fx.vibe([100, 40, 180]); Fx.impact({ color: '#ff4f6e', px: 14 }); setTimeout(() => Fx.impact({ color: '#33e1ff', px: 10 }), 140);
  await wait(700);
  gl.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-20%) scale(1.3)', opacity: 0 }], { duration: 420, fill: 'forwards' });
  await wait(420); sc.clear(); R.add('npBreak');
}

// ---- ly1.5：目のアップ／4人集合：上下に顔の帯が入って、役物が真ん中まで下りてくる ----
async function faceNotice(kind) {
  const four = kind === 'four';
  const sc = Fx.scene(null, { bg: '#050308', halo: false });   // ly3.0：役物の左右から見える所は黒に（色つきの後ろが見えないように）
  const band = (src, top, pos, dir, h = '30%') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;right:0;top:${top};height:${h};background:url(${src}.webp) center ${pos}/cover;box-shadow:0 0 22px rgba(0,0,0,.8);`; sc.el.appendChild(d);
    d.animate([{ transform: `translateX(${dir * 105}%)` }, { transform: 'translateX(0)' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' }); return d; };
  band(four ? 'cut_kurumi_chisato' : 'cut_chisato_eye', '0', four ? '30%' : '45%', -1, '41%');   // ly3.0：上下のすき間をなくす（後ろが見えないように）
  setTimeout(() => band(four ? 'cut_takina_mizuki' : 'cut_takina_eye', '69%', four ? '30%' : '45%', 1, '31%'), 140);
  LySound.slash(); await wait(380);
  { const fr = Yaku.el.parentElement.getBoundingClientRect(), lc = $('lcd').getBoundingClientRect(), H = Yaku.logo.offsetHeight;   // ly3.0：役物を上下の帯のすき間（41%〜69%）のまん中に下ろす（画面の大きさで位置がずれないように）
    if (H && lc.height) Yaku.el.style.top = Math.round(lc.top - fr.top + lc.height * 0.55 - H / 2) + 'px'; }
  Yaku.set('on'); Yaku.el.classList.add('drop', 'mid'); LySound.gashan(); shake(9);
  if (four) { Yaku.el.style.filter = 'drop-shadow(0 0 14px #ff2a44) drop-shadow(0 0 30px #ff2a44) brightness(1.15)'; lamp('red', 1300); LySound.alarm(); }
  else { lamp('blue', 1300); for (let i = 0; i < 3; i++) setTimeout(() => { Fx.impact({ color: '#5ab8ff', px: 8 }); LySound.crack(); }, 260 + i * 300); }
  await W(1050);
  Yaku.el.classList.remove('drop', 'mid'); Yaku.el.style.top = ''; Yaku.el.style.filter = ''; await wait(300); await sc.out(160); R.add(four ? 'npFour' : 'npEyes');
}
// ---- ly1.5：ファーストPUSHウーマン（リーチ中に真ん中に立って、頭のボタンが光る → 当たり＋RUSH確定）----
async function pushWoman() {
  R.add('pushWoman'); reels[1].style.visibility = 'hidden';
  const sc = Fx.scene(null, { bg: 'transparent', halo: false });
  const w = sc.add('ch_pushwoman.webp', 'top:49%;width:58%;');
  w.animate([{ transform: 'translate(-50%,30%)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  LySound.kyuin(); await wait(600);
  w.animate([{ filter: 'brightness(1) drop-shadow(0 0 4px #fff)' }, { filter: 'brightness(1.5) drop-shadow(0 0 22px #fff) drop-shadow(0 0 36px #8fd0ff)' }], { duration: 300, iterations: Infinity, direction: 'alternate' });
  await pushWait('rb');
  flash(280); Fx.impact({ px: 14 }); LySound.pushOk(); LySound.ud(); lamp('rainbow', 2000); premia(2600); Fx.vibe([100, 40, 200]);
  await W(700); await sc.out(140); reels[1].style.visibility = '';
}
// ---- 先バレ・当たりの回転だけ、じっくり見せる ----
// ly1.6：RUSH確定の演出が出た当たりは、CHALLENGE（ボタン）を省いてそのまま SPECIAL BONUS へ
let rushSure = false, presentHit = false;
async function present(res) {
  const { h, sb } = res;
  phase = 'PRESENT'; setControls(); stopHold(true); presentHit = !!h;   // ly1.8：当たりの途中か（再読み込みの注意）
  rushSure = !!(h && sb && (sb.c === 'kurumi' || sb.rb || sb.su || (sb.c === 'mizuki' && sb.stage >= 4)));
  try {
    if (sb) { R.add('sb'); if (h) R.add('sbHit'); await showSakibare(sb); }
    if (!sb && !h) return;
    lcdStatus(null); document.body.classList.add('fxbusy');
    await normalHold(h, sb);
    if (h && h.k === 'CHIN') {                                   // チンアナゴ：図柄はそろえない。そのままチンアナゴボーナス
      dim(true, '#000', true); Yaku.set('off'); LySound.puchun(); await wait(700); dim(false); await firstHit(h); return;
    }
    const ten = h ? h.tenpai : S.pickTenpai(null, rnd);
    if (sb && sb.c === 'kurumi' && h) {                            // クルミ：「ちょろいね」のあと、リーチなしでそのまま当たり
      spinVisual(true); await accent(); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise();          // ly1.3：いつも通り役物が落ちて青く光る
      spinVisual(false); setDigits(ten, ten, ten); await bigZugara(ten, 1900, false); $('reels').style.opacity = 1;
      await firstHit(h); return;
    }
    const np = pickNormalPre(h, sb);
    if (np === 'break' && h) {                                   // 画面破り：リーチなしで即当り
      rushSure = true;
      spinVisual(true); await wait(300); await breakNotice();
      spinVisual(false); setDigits(ten, ten, ten); await bigZugara(ten, 1900, false); $('reels').style.opacity = 1;
      await firstHit(h); return;
    }
    if (np === 'zone') { spinVisual(true); await wait(300); await majimaZone(); }
    else if (np === 'balance') { spinVisual(true); await wait(300); await balanceNotice(); }
    else if (np === 'eyes' || np === 'four') { spinVisual(true); await wait(300); await faceNotice(np); }
    // ly1.5：リーチの背景がネオン（信頼度 約80%）・最後の決め手（PUSHウーマン／稲妻：RUSHになる当たりだけ）・おめでとうのスマホ（当たり）
    const neon = testMode ? !!TF.neon : h ? rnd() < 0.08 : rnd() < notRate(0.08, 0.80, sb);
    const fin = testMode ? TF.fin : toRushOf(h) ? (rnd() < 0.01 ? 'pw' : rnd() < 0.03 ? 'light' : null) : null;
    const omd = testMode ? !!TF.omd : !!h && h.rush && rnd() < 0.06;   // ly2.9：おめでとうスマホはRUSH確定の時だけ（回数は今までと同じくらい）
    TF.neon = false; TF.fin = null; TF.omd = false;
    spinVisual(true); const tk = setInterval(() => setDigits(r7(), r7(), r7()), 70);
    await wait(500); clearInterval(tk); reels[0].classList.remove('spin'); setDigit(0, ten); LySound.stop();
    await wait(260); reels[2].classList.remove('spin'); setDigit(2, ten); LySound.stop(true);
    if (ten === 7) { flash(200); LySound.kyuin(); LySound.lamp('rainbow'); }        // 7テンパイは激アツ
    $('reachTxt').style.display = 'block'; $('reachTxt').className = ten === 7 || np === 'balance' || neon ? 'rbt' : ten === 3 || ten === 1 || np ? 'rdt' : '';
    LySound.reach();
    if (neon) { setBg2('bg_neon_ct_v', false, 'brightness(.62)'); flash(160);   // ly1.7：縦長の絵（図柄が見えるように少し暗く）
      LySound.kyuin(); R.add('neon'); }
    if (omd) setTimeout(() => { Fx.pop('phone_omedeto.webp', { x: 85, y: 24, w: 17, ms: 1500, glow: '#fff' }); LySound.pokyun(true); }, 600);   // 小さく右上に（当たり確定）
    const t2 = setInterval(() => setDigit(1, r7()), 90);
    if (fin === 'pw') { await wait(700); clearInterval(t2); $('reachTxt').style.display = 'none'; await pushWoman(); }
    else { await wait((TM.reach[ten] || 1800) + (np === 'balance' || np === 'zone' || neon ? 800 : 0)); clearInterval(t2); $('reachTxt').style.display = 'none'; }
    if (neon && !h) setBg2(null);
    if (!h || h.k === 'CHIN') {
      reels[1].classList.remove('spin'); setDigit(1, (ten % 7) + 1); LySound.stop(); LySound.pushNg();
      if (!h) { await wait(TM.gasse); lcdStatus(`${fmt(G.cur)} 回転`, '通常変動中'); return; }
      // チンアナゴ：役物は落とさない。ハズレに見えた所から、暗転して突然始まる（チャージ）
      await wait(650); dim(true, '#000', true); Yaku.set('off'); LySound.puchun(); await wait(700);
      dim(false); await firstHit(h); return;
    }
    // 当たり：（突発 or 暗転）→ 役物が落ちて千束&たきな（ここはじっくり）→ 役物が上がってから虹の背景 → 図柄が揃う
    const ep = fin ? false : testMode ? TF.ep : toRushOf(h) && rnd() < 0.02; TF.ep = false;
    if (ep || fin) rushSure = true;
    if (ep) await episode();                                     // ly1.4：さかな → チンアナゴ（RUSH確定）
    else if (fin !== 'pw') await accent();
    if (fin === 'light') {                                       // ly1.5：稲妻（RUSH確定）：役物が落ちて、後ろで赤と青の稲妻
      R.add('lightning'); premia(3200); LySound.alarm(); Fx.vibe([120, 40, 200]);
      const st = setInterval(() => { Fx.impact({ color: rnd() < 0.5 ? '#ff3355' : '#3fa0ff', px: 10 }); LySound.crack(); }, 280);
      await Yaku.drop(true, 'bg_lightning'); clearInterval(st);
    } else await Yaku.drop(np === 'balance', np === 'balance' ? 'bg_rb_burst' : undefined);   // バランス予告からの当たりは虹で強く
    await Yaku.rise();
    reels[1].classList.remove('spin'); spinVisual(false); setDigits(ten, ten, ten);
    await bigZugara(ten, 1900, false); $('reels').style.opacity = 1;
    await firstHit(h);
  } finally {
    spinVisual(false); hideCut(); hideBanner(); dim(false); Yaku.reset(); Fx.clearAll(); document.body.classList.remove('fxbusy'); normHold = normSkin(); drawHolds();
    presentHit = false;
    if (phase === 'PRESENT') { phase = 'NORMAL'; lcdStatus(`${fmt(G.cur)} 回転`, h ? '大当たり終了' : '通常変動中'); if (h) randomMiss(); }   // ly1.7：当たりの図柄のまま戻らない
    setControls(); drawStatus();
  }
}

// 通常時の保留：ふだんは白いフクロウ。当たり・リーチの時だけ、たまに当該の保留が変わる（見せ方だけ）
async function normalHold(h, sb) {
  const r = rnd(); let c = null;
  if (testMode && TF.hold) { c = TF.hold; TF.hold = null; }
  else if (h && toRushOf(h) && r > 0.992) c = 'daily';           // デイリーダイアリー保留（ly3.0：落ちブル音が鳴るので RUSH になる当たりの時だけ）
  else if (h) {
    // ly1.3：熱い保留ほど RUSH になる当たりに寄せる（見せ方だけ）。チンアナゴは赤がまれ・金以上なし
    //   ギンちゃん＝RUSH濃厚、リコリス・パフェ＝当たればRUSH濃厚 なので RUSH にならない当たりでは出さない
    if (h.k === 'CHIN') c = r < 0.03 ? 'red' : r < 0.20 ? 'green' : null;
    else if (toRushOf(h)) c = r < 0.02 ? HOLD_SP[Math.floor(rnd() * 4)] : r < 0.20 ? 'gold' : r < 0.50 ? 'red' : r < 0.68 ? 'green' : null;
    else c = r < 0.004 ? null : r < 0.064 ? 'gold' : r < 0.284 ? 'red' : r < 0.504 ? 'green' : null;
  }
  else c = r < 0.015 ? 'red' : r < 0.095 ? 'green' : null;
  if (!c) return;
  normHold = [c].concat(normHold.slice(1)); drawHolds();
  await holdChange(c);
}
let rushGainSum = 0, firstGap = 0;
function payFirst(k) { G.balls += SPEC.GAIN[k]; rushGainSum = SPEC.GAIN[k]; LySound.coin(6); afterChange(true); }
async function firstHit(h) {
  firstGap = G.cur; const gap = G.cur; G.cur = 0;
  Yaku.home();
  R.add('hits'); R.max('maxHama', gap);
  R.add({ PREMIUM: 'prem', FIRST: 'first', LYCORIS: 'lyco', CHIN: 'chin' }[h.k]);
  let toRush = false, start = 0;
  if (h.k === 'PREMIUM') {
    await premium1500(() => payFirst('PREMIUM')); start = SPEC.PAY.PREMIUM; toRush = true;   // ly3.5：1500発だけの演出
  } else if (h.k === 'FIRST') {
    LySound.kyuin(); await cut('logo_777', TM.l777);
    await cut('logo_first', TM.first); payFirst('FIRST'); start = SPEC.PAY.FIRST; toRush = true;
  } else if (h.k === 'LYCORIS') { await wait(500); payFirst('LYCORIS'); start = SPEC.PAY.LYCORIS; setBg2(null);
    toRush = await challenge(h.ok); if (toRush) R.add('lycoOk');
  } else {
    payFirst('CHIN'); start = SPEC.PAY.CHIN;
    toRush = await chinBonus(h); if (toRush) R.add('chinUp');
  }
  setBg('bg_normal'); setBg2(null);
  R.pushLog(`初当たり ${fmt(gap)}回転　${KIND[h.k]}${toRush ? ' → RUSH' : ''}`, toRush ? 'pos' : '');
  afterChange(true); R.flush();
  if (toRush) await rush(start, h);
  else { R.pushHist({ spin: gap, kind: KIND[h.k], rush: false, chain: 0, disp: start, net: SPEC.GAIN[h.k] }); if (h.k !== 'CHIN') hallCall('single'); drawHistMini(); stopAuto(); }
}
// ly3.5：初当たり1500発（Premium・初当たりの0.1%）だけの演出。見せ方だけで、抽選と出玉は変えない
//   いつもの777（600発と同じ入り）→ 突然の暗転・無音 → 暗闇に千束とたきなの影 → 銃声3発で虹の7が1つずつ → 溜めて一気に虹 → SPECIAL LYCORECO BONUS 1500 → RUSH
//   pay：「1500」が出そろった瞬間に出玉を足す
async function premium1500(pay) {
  LySound.kyuin(); showCut('logo_777'); await wait(800);
  document.body.classList.add('frz'); await wait(350); document.body.classList.remove('frz');   // 一瞬すべて止まる
  const bo = blackout(300); setBg2(null); lamp(null); Yaku.rbBg = false; Yaku.set('off');   // 役物のランプも同時に消す
  const d = await bo; hideCut(); $('reels').style.opacity = 0;
  const sc = Fx.scene(null, { bg: '#000', halo: false }); setTimeout(() => d.remove(), 160);   // 黒の舞台が出きってから外す（後ろが見えないように）
  await wait(900);                                                                              // 何も起きない間
  // 千束とたきなの影：ふちだけ光る。撃つたびに明るくなる
  const SH = (b, g) => `brightness(${b}) drop-shadow(0 0 ${g}px #fff) drop-shadow(0 0 ${g * 2}px #7ab8ff)`;
  const ct = sc.add('yaku_ct.webp', 'top:71%;width:100%;z-index:2;'); ct.style.filter = SH(0, 1.5);
  ct.animate([{ opacity: 0, transform: 'translate(-50%,-44%)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 900, easing: 'ease-out', fill: 'both' });
  LySound.heart(); await wait(1300);
  const sevens = [];
  for (let i = 0; i < 3; i++) {
    const x = [22, 50, 78][i];
    LySound.shot(1.4); Fx.vibe(90); flash(170); shake(12); ct.style.filter = SH([.12, .3, .55][i], 2 + i);
    const hole = sc.add('dankon_img.webp', `top:32%;left:${x}%;width:46%;z-index:3;`); Fx.slam(hole, 160, 1.4);
    const n = sc.add('rd7.webp', `top:32%;left:${x}%;width:26%;z-index:4;`); Fx.slam(n, 320, 2.4); sevens.push(n);
    if (i < 2) await wait(620);
  }
  // 溜め：音が上がりきるまで、少しずつ寄って明るくなる
  LySound.freeze(); await wait(500);
  sc.el.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.1)', filter: 'brightness(1.7)' }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
  await wait(900);
  // 一気に虹
  const s2 = Fx.scene(null, { bgimg: 'bg_rb_burst' }); sc.clear();
  const c2 = s2.add('yaku_ct.webp', 'top:71%;width:104%;z-index:2;'); Fx.slam(c2, 520, 1.35);
  const seven2 = [19, 50, 81].map(x => { const n = s2.add('rd7.webp', `top:32%;left:${x}%;width:31%;z-index:3;`); Fx.slam(n, 520, 1.9); return n; });
  LySound.fanfare(); LySound.gashan(); flash(420); Fx.impact({ px: 16 }); lamp('rainbow', 9000); Fx.vibe([120, 50, 260]);
  // 虹のふちは使わない（文字と2人にかぶるため）。かわりに背景が奥から一気に広がる
  s2.el.children[1].animate([{ transform: 'scale(2.2)', filter: 'brightness(1.8)' }, { transform: 'scale(1.08)', filter: 'brightness(1)' }], { duration: 800, easing: 'cubic-bezier(.1,.8,.2,1)' });
  await wait(700);
  seven2.forEach((n, i) => n.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.14)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 420, delay: i * 130, iterations: 3 }));
  await wait(1500);
  // SPECIAL LYCORECO BONUS → 1・5・0・0
  const s3 = Fx.scene(null, { bgimg: 'bg_rb_party', bgf: 'brightness(.62) saturate(1.2)' });
  const lg = s3.add('logo_spbig.webp', 'top:38%;width:97%;z-index:2;'); Fx.slam(lg, 560, 2.2); LySound.slash(); Fx.impact({ px: 12 });
  await wait(200); s2.clear(); await wait(650);
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;right:0;top:75%;transform:translateY(-50%);z-index:3;display:flex;justify-content:center;gap:.5cqw;filter:drop-shadow(0 6px 12px rgba(0,0,0,.75));'; s3.el.appendChild(box);
  for (const c of String(SPEC.PAY.PREMIUM)) {
    const n = document.createElement('img'); n.src = `rd${c}.webp`; n.alt = c; n.style.cssText = 'height:28cqw;width:auto;'; box.appendChild(n);
    n.animate([{ transform: 'scale(2.6)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(.92)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.2,1)' });
    LySound.shot(.9); shake(8); await wait(230);
  }
  await wait(120); pay(); LySound.ud(); LySound.coin(12); flash(260); Fx.impact({ px: 16 }); Fx.vibe([100, 50, 260]);
  box.animate([{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.06)' }], { duration: 380, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  // ロゴと数字の上を光が何度か走る
  setTimeout(() => Fx.reveal(lg, 0).then(() => { s3.el.lastElementChild.style.zIndex = 4; }), 60);
  await wait(2600); s3.out(300);   // 待たずに消し始める（RUSHのロゴへそのままつなぐ）
}
// LycoReco RUSH CHALLENGE（たきな）：ボタンを押すまで待つ
async function challenge(ok) {
  if (ok && rushSure) { rushSure = false; LySound.pushOk(); lamp('rainbow', 1600); await wait(500); return true; }   // ly1.6／ly2.2：SPECIAL BONUS の画面はなし
  rushSure = false;
  const alo = ok && (testMode ? !!TF.aloha : rnd() < 0.05); TF.aloha = false;   // ly3.0：RUSHに入る当たりの5%は、失敗に見せてから「アローハ」で復活（RUSHに入る確率は同じ）
  showCut('logo_challenge');
  await wait(TM.chal);
  await pushWait(ok && !alo && rnd() < 0.3 ? 'gold' : 'small'); hideCut();   // ly1.5：PUSHの文字付きは熱い時だけ（アローハの時は失敗と同じボタン）
  if (ok && !alo) { LySound.pushOk(); lamp('rainbow', 1600); shake(10); await wait(500); }   // ly2.2：SPECIAL BONUS の画面はなし
  else {                                                           // 失敗：失敗の絵（暗く沈む）
    LySound.pushNg(); const sc = Fx.scene(null, { bgimg: 'bg_shippai', rays: false, sparkle: false });   // ly1.1：背景の絵1枚だけ
    sc.el.animate([{ opacity: 0, filter: 'brightness(2)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 450, fill: 'forwards' });
    await wait(TM.ng + 600); await sc.out(250);
    if (alo) await aloha();
  }
  return ok;
}
// ly3.0：アローハ。失敗のあと通常の画面に戻った瞬間、突然ビカビカ光って復活 → RUSH
async function aloha() {
  setBg('bg_normal'); setBg2(null); randomMiss(); await wait(550);
  const fl = document.createElement('div'); fl.style.cssText = 'position:absolute;inset:0;z-index:14;pointer-events:none;';
  $('fx').appendChild(fl);
  const C = ['#ff2a6a', '#ffd400', '#2bff7a', '#22d3ff', '#b45cff', '#ffffff'];
  fl.animate(C.concat(C).map((c, i) => ({ background: c, opacity: i % 2 ? 0.15 : 0.85 })), { duration: 900, easing: 'steps(12)' });
  Yaku.force = true; Yaku.paint(); LySound.kyuin(); lamp('rainbow', 4200); Fx.vibe([120, 40, 120, 40, 260]); shake(14);
  await wait(900); fl.remove();
  const sc = Fx.scene(null, { bgimg: 'bg_aloha', rays: false, sparkle: false, halo: false });
  const lay = (src, z) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;background:url(${src}.webp) center/cover no-repeat;z-index:${z};`; sc.el.appendChild(d); return d; };
  const ch = lay('ch_aloha', 2), W0 = sc.el.clientWidth, H0 = sc.el.clientHeight, ih = W0 * 1344 / 756;
  const dy = Math.max(0, Math.round(H0 - ((H0 - Math.max(ih, H0)) / 2 + 0.735 * Math.max(ih, H0)) + 2));   // 絵の下の切れ目を画面の下の端にそろえる
  ch.animate([{ transform: `translateY(${dy + H0 * 0.45}px)`, opacity: 0 }, { transform: `translateY(${dy - H0 * 0.03}px)`, opacity: 1, offset: 0.7 }, { transform: `translateY(${dy}px)`, opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
  LySound.pushOk(); flash(200);
  await wait(560);
  const tx = lay('t_aloha', 3); tx.animate([{ transform: `translate(70%,${dy}px) scale(1.6)`, opacity: 0 }, { transform: `translate(0,${dy}px) scale(.94)`, opacity: 1, offset: 0.65 }, { transform: `translate(0,${dy}px) scale(1)`, opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'both' });
  setTimeout(() => { LySound.ud(); Fx.impact({ px: 14 }); shake(12); Fx.vibe([80, 40, 160]); }, 280);
  R.add('aloha');
  await W(1500); await sc.out(200); Yaku.force = false; Yaku.paint();
}
// チンアナゴBONUS（ly1.1）：画面の左右の端に消灯したチンアナゴがはじめからいる。光ったらRUSH確定
//   小さい魚が10匹くらい泳ぐ。たまに金・虹に光る魚が混ざると RUSH確定（その後チンアナゴが光る）
//   順番：先に RUSH かどうか（h.up）が決まっていて、見せ方だけを選ぶ（いきなり光る／光る魚 → 光る）。RUSHでない時は何も起きない
async function chinBonus(h) {
  document.body.classList.add('inChin'); Yaku.set('off'); $('reels').style.opacity = 0; $('hudLeft').style.visibility = 'hidden';
  const sc = Fx.scene(null, { bgimg: 'bg_chin_water', bgf: 'brightness(.12)', rays: false, sparkle: false });   // ly1.4：水の中の背景
  const bg = sc.el.children[1];
  const ttl = sc.add('chin_title.webp', 'top:58%;width:100%;filter:brightness(.15);');
  LySound.kyuin();
  if (bg) bg.animate([{ filter: 'brightness(.12)' }, { filter: 'brightness(1)' }], { duration: 450, fill: 'forwards' });
  ttl.animate([{ filter: 'brightness(.15)' }, { filter: 'brightness(1.8) drop-shadow(0 0 24px #fff36b)', offset: .6 }, { filter: 'brightness(1)' }], { duration: 650, fill: 'forwards' });
  // 消灯したチンアナゴ（左右の端）
  const EEL_OFF = 'brightness(.22) saturate(.2)', EEL_ON = 'brightness(1.35) drop-shadow(0 0 22px #fff36b) drop-shadow(0 0 40px #ffe066)';
  const eel = sc.add('chin_fish.webp', `top:80%;width:118%;filter:${EEL_OFF};transition:filter .25s;`);
  await wait(450); flash(200); await wait(500); ttl.remove();
  const ctx = sc.add('chin_txt.webp', 'top:32%;width:92%;'); Fx.slide(ctx, 380);          // ly1.3：「チンアナゴが光れば…!?」
  const lt = sc.add('t_lt30.webp', 'top:59%;width:72%;'); setTimeout(() => { Fx.slam(lt, 460, 1.9); LySound.kyuin(); Fx.impact({ color: '#ffe7a0', px: 6 }); }, 380);   // ly1.4：「LT3.0プラス 発動!?」
  await wait(1300); lt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); setTimeout(() => lt.remove(), 210);
  // 小さい魚：10匹前後が左右に泳ぐ
  // ly1.7：昇格の見せ方：光る魚70%・同じ魚しかいない10%・いきなり光る10%・横顔10%（違和感は昇格の時だけ＝出たら確定）
  const pr = rnd();
  const pres = !h.up ? null : (testMode && TF.chinPres) ? TF.chinPres : pr < 0.7 ? 'fish' : pr < 0.8 ? 'same' : pr < 0.9 ? 'eel' : 'profile'; TF.chinPres = null;
  const spIdx = pres === 'fish' ? 2 + Math.floor(rnd() * 5) : -1, spKind = rnd() < 0.5 ? 'gold' : 'rb';
  const FISH = ['fish_clown', 'fish_blue'], sameKind = FISH[Math.floor(rnd() * 2)];
  const kinds = Array.from({ length: 10 }, (_, k) => pres === 'same' ? sameKind : FISH[k % 2]);
  if (pres !== 'same') for (let k = kinds.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [kinds[k], kinds[j]] = [kinds[j], kinds[k]]; }   // ふだんは必ず2種類が混ざる
  const fishes = [];
  for (let k = 0; k < 10; k++) {
    const f = document.createElement('img'); const right = rnd() < 0.5;
    f.src = kinds[k] + '.webp'; f.alt = '';
    const y = 50 + rnd() * 32, w = 9 + rnd() * 4, dur = 2600 + rnd() * 2200;
    f.style.cssText = `position:absolute;top:${y}%;left:0;width:${w}%;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4));`;
    sc.el.appendChild(f);
    const from = right ? 'translate(1150%,-50%) scaleX(-1)' : 'translate(-150%,-50%)', to = right ? 'translate(-150%,-50%) scaleX(-1)' : 'translate(1150%,-50%)';
    f.animate([{ transform: from }, { transform: to }], { duration: dur, delay: k === spIdx ? 900 : rnd() * 1500, iterations: Infinity, fill: 'backwards' });
    if (k === spIdx) {                                               // 金 or 虹に光る魚（RUSH確定）
      f.style.width = '14%'; f.style.top = '66%';
      f.style.filter = spKind === 'gold' ? 'sepia(1) saturate(5) brightness(1.3) drop-shadow(0 0 10px #ffd54a) drop-shadow(0 0 22px #ffb000)' : '';
      if (spKind === 'rb') f.classList.add('hueGlow');   // ly1.7：虹は光の輪ごと色が回る（青い魚でも見えるように明るく）
      // ly1.3：光の輪がふわっと脈打つ（少しだけ）＋泳いできたらキラッ
      f.animate([{ opacity: 1 }, { opacity: .75 }, { opacity: 1 }], { duration: 700, iterations: Infinity });
      setTimeout(() => LySound.kira(), 1300);
    }
    fishes.push(f);
  }
  const rt = txtDiv(sc, '', '52%', '11cqw');
  // ly1.4：昇格：背景が千束とたきなの横顔 →「FINAL」→ ピンクの GET が1つずつ4つ → チンアナゴが光る
  const glowEel = async () => {                                         // ly1.7：横顔を通らずにチンアナゴが光る
    rt.innerHTML = ''; ctx.remove();
    eel.style.filter = EEL_ON; LySound.chinGlow(); flash(260); lamp('rainbow', 1600); Fx.vibe([80, 40, 160]); shake(8);
    eel.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.06)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 300, iterations: 3 });
    await wait(1400);
  };
  const lightUp = async () => {
    rt.innerHTML = ''; ctx.remove();
    const bp = document.createElement('div'); bp.style.cssText = 'position:absolute;inset:0;background:url(bg_chin_profile.webp) center/cover;opacity:0;';
    sc.el.insertBefore(bp, (bg && bg.nextSibling) || null); bp.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, fill: 'forwards' });
    flash(200); LySound.kyuin(); Fx.vibe(80);
    const sm = sc.add('chin_txt.webp', 'top:27%;width:64%;opacity:.9;'); Fx.slide(sm, 320);
    await wait(650);
    const fin = sc.add('t_final.webp', 'top:60%;width:64%;'); Fx.slam(fin, 420, 1.9); LySound.slash(); shake(8); await wait(650);
    for (let i = 0; i < 4; i++) { const g = sc.add('t_get_pink.webp', `top:74%;left:${14 + i * 24}%;width:25%;`); Fx.slam(g, 280, 2); LySound.pushOk(); Fx.impact({ px: 6 }); await wait(300); }
    await wait(250);
    eel.style.filter = EEL_ON; LySound.chinGlow(); flash(260); lamp('rainbow', 1600); Fx.vibe([80, 40, 160]); shake(8);
    eel.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.05)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 300, iterations: 2 });
    await wait(1300);
  };
  const litAt = h.up ? (h.round != null ? Math.min(2, h.round) : 2) : -1;
  let lit = false;
  for (let r = 0; r < 3 && !lit; r++) {
    rt.innerHTML = T(`${r + 1}R`, 'blt'); rt.animate([{ transform: 'translate(-50%,-50%) scale(1.3)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 160 });
    LySound.coin(4);
    if (pres === 'fish' && r === Math.max(0, litAt - 1) && spIdx >= 0) { LySound.lamp(spKind === 'gold' ? 'red' : 'rainbow'); }
    await wait(TM.chinRound);
    if (r === litAt) {
      if (pres === 'fish') { await wait(400); R.add('chinFish'); }
      if (pres === 'same') { await wait(400); R.add('chinSame'); }
      if (pres === 'profile') await lightUp(); else await glowEel();
      lit = true;
    }
  }
  await sc.out(140);
  document.body.classList.remove('inChin'); $('reels').style.opacity = 1; $('hudLeft').style.visibility = '';
  if (lit) { lamp('rainbow', 1600); await wait(500); }   // ly2.2：SPECIAL BONUS の画面はなし
  else { LySound.end(); await wait(300); }
  return lit;
}

// =========================================================================
// RUSH：自分で打つ（ST 1回転／RUSHオート／スキップ／長押しハンドル）
//   ly0.7：保留（4つ先まで抽選済み）・予兆（スマホ先読み・保留変化）・即当り（カウントダウン・画面破り・図柄ロック・ST違和感）
//   ※ どれも見せ方だけ。1回転ごとの当たりは今までどおり 1/97.1（先に引いておくだけで、確率は同じ）
// =========================================================================
const RS = { mode: 'A', st: 0, total: 0, net: 0, bonus: 1, reachedB: 0, udBest: 0, udN: 0, hist: [], lampReady: false, h: null, done: null, q: [], cur: null, notice: null };
function setLampReady(on) { RS.lampReady = on; $('btnWrap').classList.toggle('ready', on && phase === 'RUSH'); }
// ---- 上の表示：左＝連チャン（LYCO RECO）・真ん中＝残りG・右＝TOTAL ----
function hud(part) {
  if (!part || part === 'st') { const inf = RS.latent && RS.st <= 0; $('nNokori').innerHTML = inf ? '<span class="inf">∞</span>' : Fx.num(Math.max(0, RS.st), 'gd', 6.2); $('fNokori').classList.toggle('last', !inf && RS.st > 0 && RS.st < 10); }
  if (!part || part === 'b') $('nLyco').innerHTML = Fx.num(RS.bonus, 'gd', 5.4);
  if (!part || part === 't') $('nTotal').innerHTML = Fx.num(fmt(RS.total), 'gd', 4.6);
}
function payRush(disp, gain) {
  RS.total += disp; RS.net += gain; G.balls += gain; rushGainSum += gain; hud('t');
  $('nTotal').animate([{ transform: 'translateY(-50%) scale(1.3)', filter: 'brightness(2)' }, { transform: 'translateY(-50%) scale(1)', filter: 'brightness(1)' }], { duration: 480 }); LySound.coin(Math.min(12, 3 + disp / 750));
  afterChange(true);
}
// ly2.8：潜伏の発覚の時、見せていた札（3000、またはUDのあとの潜伏なら前のUD）を消す。発覚したUDの数字にはその分が入っているので、札がだぶらないように
function dropHist(cls) { for (let i = RS.hist.length - 1; i >= 0; i--) if (RS.hist[i].cls === cls) { RS.hist.splice(i, 1); const sp = $('hist').children[i]; if (sp) sp.remove(); return; } }
function addHist(label, cls) { RS.hist.push({ label, cls }); const s = document.createElement('span'); s.textContent = label; if (cls) s.className = cls; $('hist').appendChild(s); }

// ---- 保留：通常はいちばん下の白いフクロウ。青＜緑＜赤＜金、特別な保留（ギンちゃん・彼岸花・パフェ・新メニュー）はめったに出ない激アツ ----
const HOLD_SP = ['gin', 'lycoris', 'parfait', 'menu'];
const HOLD_RANK = { white: 0, blue: 1, green: 2, red: 3, gold: 4 };
const holdRank = (c) => HOLD_SP.includes(c) || c === 'daily' ? 5 : HOLD_RANK[c] || 0;
// ly3.0：通常時の特別な保留（落ちブル音）は RUSH になる当たりの時だけ。RUSHにならない当たりのメニュー保留はやめた
const holdSrc = (c) => c === 'daily' ? 'logo_daily.webp' : `h_${c}.webp`;   // デイリーダイアリー保留（通常時だけ・まれ）
// ふつうの保留の見た目：白いフクロウ・カバン・コーヒーカップ（熱さは同じ）
const holdSkin = () => { const r = rnd(); return r < 0.6 ? 'white' : r < 0.8 ? 'bag' : 'cup'; };
const normSkin = () => [holdSkin(), holdSkin(), holdSkin(), holdSkin()];
let normHold = normSkin();
function drawHolds() {
  const inRush = phase === 'RUSH' || phase === 'RPRESENT';
  const list = inRush ? (RS.latent ? (RS.latSkin || (RS.latSkin = normSkin())) : RS.q.map(e => e.show === 'white' ? e.skin || 'white' : e.show)) : normHold;
  document.querySelectorAll('#holds .hs').forEach((el, i) => {
    const c = list[i];
    if (!c) { if (el.dataset.c) { el.innerHTML = ''; el.dataset.c = ''; } el.className = 'hs'; return; }
    if (el.dataset.c !== c) { el.innerHTML = `<img src="${holdSrc(c)}" alt="">`; el.dataset.c = c; }
    el.className = 'hs' + (holdRank(c) >= 5 ? ' sp' : '');
  });
  $('holdPhone').style.display = inRush && !RS.latent && RS.q.some(e => e.phone) ? 'block' : 'none';
}
// 1つ分の抽選（当たりは SPEC.ST のまま）。色・スマホは見せ方だけ
// ly1.6：当たりの中身（750／3000以上）は保留が入った時に先に決めておく（順番どおりに消化するので確率は同じ）
//   金保留＝3000以上濃厚（約90%）、赤保留＝当たり濃厚（約98%。ハズレでもごくまれに赤）
function newEntry(m) {
  const hit = rnd() < SPEC.ST, r = rnd(), e = { hit, col: 'white', show: 'white', phone: false, skin: holdSkin() };
  if (hit) {
    e.res = S.drawRushHit(m || RS.mode || 'A', rnd, {}, 'def');
    const g = e.res.kind === 'A' ? 0.016 : 0.243, a = 0.012 + g;                  // 金：3000以上の時に多く（全体の当たりの約10%のまま）
    e.col = r < 0.012 ? HOLD_SP[Math.floor(rnd() * 4)] : r < a ? 'gold' : r < a + 0.15 ? 'red' : r < a + 0.30 ? 'green' : r < a + 0.40 ? 'blue' : 'white';
  }
  else e.col = r < 0.0000319 ? 'red' : r < 0.0005319 ? 'green' : r < 0.0105319 ? 'blue' : 'white';
  if (e.col !== 'white') e.show = HOLD_SP.includes(e.col) || rnd() < 0.55 ? e.col : 'white';   // 残りは消化する時に変わる
  e.phone = hit && rnd() < 0.20;                                                                  // スマホ先読み（ly0.8：ガセなし。出たら当たり）
  return e;
}
// 保留の並びどおりにモードをたどる（先に決めた中身がずれていたら引き直す。テストで当たりを指定した時など）
function chainStart() { const c = RS.cur; return c && c.hit && c.res && !c.used ? c.res.next : RS.mode; }
function fillQ() {
  const cap = Math.min(4, Math.max(0, RS.st)), added = []; let m = chainStart();
  RS.q.forEach(e => { if (!e.hit) return; if (!e.res || e.res.mode !== m) e.res = S.drawRushHit(m, rnd, {}, 'def'); m = e.res.next; });
  while (RS.q.length < cap) { const e = newEntry(m); RS.q.push(e); added.push(e); if (e.hit) m = e.res.next; }
  return added;
}
const notable = (list) => list.find(e => e.phone || holdRank(e.show) >= 2);

function rush(startPay, h, quick = false) {
  return new Promise(async (done) => {
    phase = 'RPRESENT'; R.add('rushes'); setControls();
    Object.assign(RS, { mode: h.startMode || 'A', total: startPay, net: rushGainSum, bonus: 1, udBest: 0, udN: 0, hist: [], h, done, q: [], cur: null });
    RS.reachedB = RS.mode === 'B' ? 1 : 0; RS.latent = null; $('hist').innerHTML = '';
    if (!quick) { LySound.rushStart(); LySound.j3000(); setBg2('bg_rainbow'); await cut('logo_rush', TM.rushLogo); setBg2(null); await cut('rush_start_v', TM.rushStart); }   // ly1.5：LycoRecoのロゴは出さない
    setBg('bg_rush'); Stage.set('rush'); $('cab').classList.add('rush'); lcdStatus(null); document.body.classList.add('inRush'); document.body.classList.remove('fxbusy');   // ly1.0：初当たりから入った時も保留・HUDを出す
    $('hudLeft').style.display = 'none'; $('hudSt').style.display = 'none'; $('rushBox').style.display = 'none'; $('hist').style.display = 'flex'; $('rHud').style.display = 'block';
    $('statDash').style.display = 'none'; $('rushBar').style.display = 'grid';
    RS.st = SPEC.ST_N; fillQ(); hud();
    phase = 'RUSH'; drawHolds(); setLampReady(true); setControls(); drawStatus();
  });
}
// ST 1回転ぶん：'MISS'・'HIT'・'END'・'REVEAL'・'NOTICE'（新しい保留が熱い）・'GASE'（消化した保留が熱いけどハズレ）
//   上乗せ潜伏中：見た目はふつうのRUSHのまま、1回転ごとに 1/25 で「発覚」だけを抽選（本当の当たりは引かない）。STが尽きたら ∞
function rushStep() {
  if (testMode && TF.st1) { TF.st1 = false; RS.st = 1; RS.q.length = Math.min(RS.q.length, 1); }
  if (RS.latent) {
    RS.latent.n++; if (RS.st > 0) RS.st--; hud('st');
    const forced = testMode && TF.reveal; if (forced) TF.reveal = false;
    return forced || rnd() < SPEC.LATENT_REVEAL ? 'REVEAL' : 'MISS';
  }
  if (!RS.q.length) fillQ();
  const e = RS.q.shift() || newEntry(chainStart()); RS.st--;
  if (testMode && TF.stHit) { TF.stHit = false; e.hit = true; if (TF.hold) { e.col = TF.hold; e.show = 'white'; TF.hold = null; } }
  RS.cur = e;
  const added = fillQ(); hud('st'); drawHolds();
  if (e.hit) return 'HIT';
  if (RS.st <= 0) return 'END';
  if (e.phone || (e.col !== e.show && holdRank(e.col) >= 2)) return 'GASE';
  if (e.col !== e.show) LySound.holdUp(e.col);                                     // 青への変化はその場で（止めない）
  const n = notable(added); if (n) { RS.notice = n; return 'NOTICE'; }
  return 'MISS';
}
// 新しく入った保留が熱い：保留がポンと光る（RUSHオートはここで止まる）
async function notice(e) {
  const i = RS.q.indexOf(e), el = document.querySelectorAll('#holds .hs')[i];
  if (e.phone) { Fx.pop('phone_junbi.webp', { x: 50, y: 50, w: 34, ms: 900, glow: '#b46bff' }); LySound.pokyun(false); Fx.vibe(60); await wait(1100); }
  if (holdRank(e.show) >= 3) {                                                  // ly1.5：赤以上は一瞬だけ真ん中に大きく
    const big = holdRank(e.show) >= 5;
    Fx.pop(holdSrc(e.show), { x: 50, y: 52, w: big ? 62 : 44, ms: 600, glow: big ? '#fff' : e.show === 'gold' ? '#ffd54a' : '#ff3355' }); LySound.holdUp(big ? 'sp' : e.show); flash(140); if (big) shake(8);
    await wait(760);
  }
  if (holdRank(e.show) >= 2 && el) {
    LySound.holdUp(holdRank(e.show) >= 5 ? 'sp' : e.show); flash(120);
    el.animate([{ transform: 'scale(2.2)', filter: 'brightness(2.4)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    if (holdRank(e.show) >= 4) { shake(6); }
    await wait(700);
  }
}
// 当該の保留が変わる（大きく出してから）
async function holdChange(col) {
  const r = holdRank(col);
  if (r >= 4) {                                                                     // ly1.3：金と特別な保留は画像の背景（金＝金の集中線、特別＝虹）
    const d = await Fx.dark(r >= 5 ? 700 : 380, { beam: r >= 5 }); if (r >= 5) LySound.alarm();
    const sc = Fx.scene(holdSrc(col), { bgimg: r >= 5 ? (col === 'menu' || col === 'daily' ? 'bg_rb_party' : 'bg_rb_burst') : 'bg_gold_burst', bgf: 'brightness(.9)', w: r >= 5 ? '80%' : '65%', y: '55%' }); d.remove();   // ly1.5：大きく
    Fx.slam(sc.img, 560, 2.2); Fx.impact({ color: r >= 5 ? '#fff' : '#ffd54a', px: 12 }); LySound.holdUp(r >= 5 ? 'sp' : 'gold'); Fx.vibe([80, 40, 80]);
    sc.img.style.filter = r >= 5 ? 'drop-shadow(0 0 20px #fff) drop-shadow(0 0 40px rgba(255,140,240,.8))' : 'drop-shadow(0 0 18px #ffd54a) drop-shadow(0 0 36px rgba(255,170,0,.8))';
    await wait(r >= 5 ? 1500 : 1000); await sc.out(200); return;
  }
  Fx.pop(holdSrc(col), { x: 50, y: 82, w: 22, ms: 700, glow: { blue: '#3fb5ff', green: '#2fe06a', red: '#ff3355' }[col] || '#fff' });   // 保留のそば（図柄に重ねない）
  LySound.holdUp(col); flash(r >= 3 ? 200 : 120); if (r >= 3) { shake(8); }
  await wait(r >= 3 ? 950 : 800);
}
// 熱い保留を消化したけどハズレ（リーチだけかかって外れる）
async function gase(e) {
  spinVisual(true);
  if (testMode ? TF.rouBlue : rnd() < 0.05) { TF.rouBlue = false; await roulette('blue'); }   // ly1.3：ルーレットが青に止まる（ハズレ）
  if (e.col !== e.show && holdRank(e.col) >= 2) await holdChange(e.col);
  if (e.phone) { Fx.pop('phone_junbi.webp', { x: 50, y: 48, w: 30, ms: 700, glow: '#b46bff' }); LySound.tick(); await wait(750); }
  const ten = 1 + Math.floor(rnd() * 6) + (rnd() < 0.5 ? 0 : 0);
  setDigit(0, ten); reels[0].classList.remove('spin'); LySound.stop(); await wait(200);
  setDigit(2, ten); reels[2].classList.remove('spin'); LySound.stop(true); LySound.reach();
  $('reachTxt').style.display = 'block'; $('reachTxt').className = holdRank(e.col) >= 3 ? 'rdt' : '';
  const t2 = setInterval(() => setDigit(1, r7()), 80); await wait(holdRank(e.col) >= 3 ? 1600 : 1100); clearInterval(t2);
  $('reachTxt').style.display = 'none'; reels[1].classList.remove('spin'); setDigit(1, (ten % 7) + 1); LySound.pushNg(); await wait(450);
}
async function rushEvent(ev) {
  if (ev === 'MISS') {
    randomMiss(); if (RS.st < 10 && RS.st > 0) LySound.count10();
    if (rnd() < 0.002) { const k = rnd() < 0.5 ? 'kurumi_melon' : 'char_mini4'; Fx.pop(k + '.webp', { x: 50, y: 72, w: k === 'char_mini4' ? 70 : 34, ms: 1200 }); R.add('air'); }   // ly1.6：ハズレなので先バレ音は鳴らさない・0.6%→0.2%   // まれなエア予告（何もない）
    return;
  }
  const keepAuto = autoMode === 'RUSH'; clearInterval(autoTimer); autoTimer = null;
  stopHold(true); spinVisual(false);
  phase = 'RPRESENT'; setControls(); setLampReady(false);
  if (ev === 'HIT' || ev === 'REVEAL') document.body.classList.add('fxbusy');
  if (ev === 'NOTICE' || ev === 'GASE') {                                           // 予兆はRUSHオートを止めて見せる（続きは1回転・長押し）
    autoMode = null; randomMiss();
    try { if (ev === 'NOTICE') await notice(RS.notice); else await gase(RS.cur); } finally { spinVisual(false); $('reachTxt').style.display = 'none'; }
    RS.notice = null; phase = 'RUSH'; drawHolds(); setLampReady(true); setControls();
    if (keepAuto) { await wait(400); if (phase === 'RUSH' && !autoMode) startRushAuto(); }   // ly2.2：RUSHオートは先バレを見せたあと自動で再開
    return;
  }
  if (ev === 'HIT') {
    lastShown = false;
    if (RS.st <= 0 && !TF.quietEnd) { await lastShow(); $('hist').style.opacity = ''; }   // ly3.0：最後の1回転の当たりも LAST から
    RS.bonus++; hud('b');
    const f = testMode ? TF.route : null; TF.route = null;
    let m = RS.mode; if (f && f.kind) m = f.kind === 'A' ? 'A' : 'B';
    const c = RS.cur || {}, o = !f && c.res && c.res.mode === m ? c.res : S.drawRushHit(m, rnd, f || {}, 'def'); c.used = true; o.test = !!f; if (f && f.j66) o.judgeNum = '6or6'; if (f && f.nextB) o.next = 'B';
    try { await rushHit(o, RS.cur || {}); } finally { Fx.clearAll(); hideCut(); hideBanner(); dim(false); Yaku.reset(); drawTarget(null); drawDankon(null); reels.forEach(r => r.classList.remove('lock')); document.body.classList.remove('fxbusy'); }
    RS.mode = o.next; if (RS.mode === 'B') RS.reachedB++;
    randomMiss();                                                     // ly1.7：当たりの図柄のまま次へ行かない（バラバラの目に戻す）
    RS.st = SPEC.ST_N;
    let added = [];
    if (o.route === 'latent') { RS.latent = { type: 1, units: 1 + o.loops, base: SPEC.PAY.B3000, n: 0 }; RS.q = []; RS.latSkin = null; }
    else if (o.latent2) { RS.latent = { type: 2, units: o.latent2, base: o.latent2Sum, n: 0 }; RS.q = []; RS.latSkin = null; R.add('latent'); }   // ここから潜伏（画面はふつうのRUSHのまま）
    else added = fillQ();
    hud(); drawHolds();
    G.maxChain = Math.max(G.maxChain || 0, RS.bonus); G.maxOne = Math.max(G.maxOne || 0, RS.total);
    afterChange(true);
    const n = notable(added); if (n) await notice(n);
    phase = 'RUSH'; setLampReady(true); setControls();
    if (keepAuto && !n) startRushAuto();
    return;
  }
  if (ev === 'REVEAL') {
    try { await reveal(); } finally { Fx.clearAll(); hideCut(); hideBanner(); dim(false); Yaku.reset(); document.body.classList.remove('fxbusy'); }
    RS.latent = null; RS.st = SPEC.ST_N; RS.q = []; fillQ(); hud(); drawHolds(); randomMiss();
    G.maxOne = Math.max(G.maxOne || 0, RS.total); afterChange(true);
    phase = 'RUSH'; setLampReady(true); setControls();
    if (keepAuto) startRushAuto();
    return;
  }
  if (!TF.quietEnd) await lastSpin();
  await rushEnd();
}
// ly1.3：最終回転：LAST の音とランプで少しだけ溜めて、ハズレで終わる（ガセの演出は増やさない）
async function lastSpin() {
  phase = 'RPRESENT'; setControls();
  await lastShow();
  const n = r7(); setDigits(n, (n % 7) + 1, n === 7 ? 1 : n + 1); LySound.stop(); await wait(500); $('hist').style.opacity = '';
}
// ly3.0：LAST の見せ方だけ（最後の1回転で当たる時・「実は当たり」の前でも同じものを出す。LASTが出たら必ずハズレ、にしない）
let lastShown = false;
async function lastShow() {
  spinVisual(true); LySound.last(); lamp('blue', 1000);                                                // ly1.6：赤は光らせない
  $('hist').style.opacity = 0;                                                                         // ly1.6：LAST の画像と履歴が重ならないように
  const d = document.createElement('img'); d.src = 't_last.webp'; d.alt = ''; d.style.cssText = 'position:absolute;left:50%;top:80%;width:56%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;filter:drop-shadow(0 4px 12px rgba(0,0,0,.7));';
  $('fx').appendChild(d); Fx.slam(d, 420, 2);                                                       // ly1.4：LAST の画像
  await wait(1100); spinVisual(false); d.remove(); lastShown = true;
}
async function rushEnd() {
  stopAuto(); setLampReady(false); LySound.end();
  dim(true, '#000', true); await wait(TM.end); dim(false);
  setBg('bg_normal'); Stage.set('normal'); $('cab').classList.remove('rush'); document.body.classList.remove('inRush'); randomMiss();
  $('hudLeft').style.display = ''; $('rHud').style.display = 'none'; $('hist').style.display = 'none';
  $('statDash').style.display = ''; $('rushBar').style.display = 'none';
  const total = RS.total, best = R.max('maxTotal', total), h = RS.h;
  G.maxChain = Math.max(G.maxChain || 0, RS.bonus); G.maxOne = Math.max(G.maxOne || 0, total);
  R.add('disp', total); R.add('bonus', RS.bonus); R.add('modeB', RS.reachedB); R.add('udN', RS.udN); R.max('udMax', RS.udBest);
  R.pushRush({ total, bonus: RS.bonus, b: RS.reachedB, ud: RS.udBest, k: h.k, hist: RS.hist.map(x => x.label).join(' ') });
  const hl = RS.hist.map(x => String(x.label));
  hallCall('rushDone', total, RS.bonus, RS.udN, [RS.udN, hl.reduce((a, t) => a + (/^UD /.test(t) ? +t.replace(/\D/g, '') : 0), 0), RS.udBest, hl.filter(t => t === '3000').length, hl.filter(t => t === '750').length]);   // ly1.8：みんなのデータ・リコリコのランキング（ly1.9：hall-link.js）
  R.pushHist({ spin: firstGap, kind: KIND[h.k] + '→RUSH', rush: true, ud: RS.udN > 0, chain: RS.bonus, disp: total, net: rushGainSum });
  R.pushLog(`RUSH終了　TOTAL ${fmt(total)}（${RS.bonus}連）`, total >= 10000 ? 'pos' : '');
  afterChange(true); R.flush(); drawHistMini();
  phase = 'RPRESENT'; setControls();
  if (TF.quietEnd) TF.quietEnd = false;                          // テスト：RUSHを静かに終わらせる（リザルトなし）
  else await showResult({ total, bonus: RS.bonus, reachedB: RS.reachedB, udBest: RS.udBest, best, gain: rushGainSum });
  phase = 'PRESENT'; RS.q = []; drawHolds();
  const d = RS.done; RS.done = null; if (d) d();
}

// ---- ly0.9：当たり演出は1場面ずつ長めに（ly0.8の1.6倍）----
const PACE = 1.6;
const W = (ms) => wait(ms * PACE);
// 図柄ドン：役物が上がった瞬間に、そろった図柄を画面いっぱいに（背景は役物が落ちた時のまま）
//   ly1.0：6がそろった時はミズキ3人＋Congratulations!
async function bigZugara(n, ms = 1800, rush = true) {   // ly1.3：ミズキ3人＋Congratulations! は RUSH中の 6 だけ
  const m6 = n === 6 && rush;
  $('reels').style.opacity = 0;
  const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none;'; $('fx').appendChild(wrap);
  if (m6) {
    wrap.innerHTML = [18, 50, 82].map(x => `<img src="char_mizuki.webp" alt="" style="position:absolute;left:${x}%;top:58%;height:74%;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))">`).join('');
    wrap.querySelectorAll('img').forEach((im, i) => im.animate([{ opacity: 0, transform: 'translate(-50%,-40%)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 400, delay: i * 90, fill: 'backwards' }));
  }
  const box = document.createElement('div'); box.style.cssText = `position:absolute;left:0;right:0;top:${m6 ? 68 : 56}%;transform:translateY(-50%);display:flex;justify-content:center;gap:1%;`;
  const src = n === 'S' ? 'zu_S.webp' : +n === 6 ? 'ly_d6_new.webp' : `ly_d${n}.webp`;
  box.innerHTML = [0, 1, 2].map(() => `<img src="${src}" alt="" style="width:${m6 ? 27 : 31}%;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))">`).join('');
  wrap.appendChild(box);
  box.querySelectorAll('img').forEach((im, i) => im.animate([{ transform: 'scale(2.4)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(.94)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 420, delay: i * 110, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.2,1)' }));
  setTimeout(() => { Fx.impact({ px: 12 }); LySound.kyuin(); }, 640);
  if (m6) setTimeout(() => { const c = document.createElement('img'); c.src = 't_congrats.webp'; c.alt = ''; c.style.cssText = 'position:absolute;left:50%;top:84%;width:98%;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.7));'; wrap.appendChild(c); Fx.slam(c, 480, 1.8); LySound.ud(); }, 900);
  await wait(m6 ? ms + 600 : ms);
  wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); await wait(180); wrap.remove();
}
// 数字だけでドパらせる：画面いっぱいの虹の数字（ly1.0：回る光と粒はなし。揺れとフラッシュだけ）
function numFx(sc, str, { top = '66%', maxH = 30, set = 'rd', big = false } = {}) {
  const len = [...String(str)].reduce((a, c) => a + (/\d/.test(c) ? 0.8 : c === '+' ? 0.75 : 0.5), 0);
  const h = Math.min(maxH, 100 / len);
  const n = document.createElement('div'); n.style.cssText = `position:absolute;left:0;right:0;top:${top};transform:translateY(-50%);display:flex;justify-content:center;filter:drop-shadow(0 6px 14px rgba(0,0,0,.7));`;
  n.innerHTML = Fx.num(str, set, h); sc.el.appendChild(n);
  n.animate([{ transform: 'translateY(-50%) scale(2.4)', opacity: 0, filter: 'brightness(3)' }, { transform: 'translateY(-50%) scale(.95)', opacity: 1, offset: .6 }, { transform: 'translateY(-50%) scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.2,1)' });
  setTimeout(() => { Fx.impact({ px: big ? 15 : 10 }); if (big) { lamp('rainbow', 2000); Fx.vibe([100, 50, 200]); } }, 320);
  return n;
}
// ---- 即当り（当たりの時だけ。見せ方だけ）：カウントダウン 6%・画面破り 5%・図柄ロック 3%・ST違和感 3% ----
// ly1.5：カウントダウンは3000以上だけ（3%）。750ではたきな突き破り・カウントダウンは出さない
function pickPre(big) { const r = rnd(); if (big) return r < 0.03 ? 'cd' : r < 0.08 ? 'break' : r < 0.11 ? 'lock' : r < 0.14 ? 'iwakan' : r < 0.20 ? 'roulette' : null; return r < 0.03 ? 'lock' : r < 0.06 ? 'iwakan' : r < 0.12 ? 'roulette' : null; }
async function preHit(o, e, pre) {
  if (e.phone) { Fx.pop('phone_junbi.webp', { x: 50, y: 48, w: 36, ms: 800, glow: '#fff' }); LySound.kyuin(); flash(200); await W(850); }
  if (e.col && e.col !== e.show) await holdChange(e.col);
  else if (holdRank(e.show) >= 5) await holdChange(e.show);
  if (pre === 'cd') {                                                           // カウントダウン：3（クルミ）→2（たきな）→1（千束）→ 当り
    const d = await Fx.dark(260, { beam: false, fade: 80 });
    const sc = Fx.scene(null, { bgimg: 'bg_blue_target', bgf: 'brightness(.7)' }); d.remove();
    for (const [k, n] of [['cd3_kurumi', 3], ['cd2_takina', 2], ['cd1_chisato', 1]]) {
      const im = sc.add(k + '.webp', 'top:58%;width:80%;'); Fx.slam(im, 360, 1.6); LySound.beep(n === 1); flash(n === 1 ? 160 : 70); if (n === 1) shake(10);
      await W(n === 1 ? 720 : 560); im.remove();
    }
    sc.clear(); Fx.impact({ px: 12 }); LySound.kyuin(); Fx.vibe(150);
  } else if (pre === 'break') {                                                 // 画面破り：銃痕 → 銃痕 → ガラスが割れてたきな
    for (let i = 0; i < 2; i++) { Fx.pop('dankon_img.webp', { x: 28 + rnd() * 44, y: 40 + rnd() * 30, w: 34, ms: 1300, glow: 'rgba(255,255,255,.6)' }); LySound.shot(1.1); shake(10); flash(90); await W(380); }
    await W(250);
    const sc = Fx.scene('break_takina.webp', { bgimg: 'bg_crystal_purple', w: '100%', y: '58%' }); Fx.slam(sc.img, 420, 1.3); LySound.crack(); Fx.impact({ color: '#f0d0ff', px: 14 }); Fx.vibe([60, 30, 120]);
    await W(1250); await sc.out(160);
  } else if (pre === 'lock') {                                                  // 図柄ロック：3つとも金色に光って止まる
    spinVisual(true); await W(260);
    for (let i = 0; i < 3; i++) { const r = reels[[0, 2, 1][i]]; r.classList.remove('spin'); r.classList.add('lock'); setDigit([0, 2, 1][i], o.num); LySound.stop(true); flash(80); await W(260); }
    LySound.kyuin(); await W(500);
  } else if (pre === 'roulette') {                                              // リコリコルーレット：V＝750以上、W＝3000以上
    const big = o.kind !== 'A' && o.route !== 'walnut' && o.route !== 'walnut_ng';
    await roulette(testMode && TF.rouKind ? TF.rouKind : big ? (rnd() < 0.6 ? 'W' : 'V') : 'V'); TF.rouKind = null;
  } else if (pre === 'iwakan') {                                                // ST違和感：残りGの数字が乱れる
    $('fNokori').classList.add('glitch'); LySound.crack(); Fx.vibe(80); await W(800); $('fNokori').classList.remove('glitch'); await W(150);
  }
}
const hintNavi = () => { Fx.pop('navi_chisato.webp', { x: 80, y: 70, w: 28, ms: 1100, glow: '#ff9ab0' }); LySound.pokyun(false); };       // 右打ちナビがミニ千束：3000以上

// ---- 決まった場面 ----
async function get3000() {                                             // 3000確定：虹の背景に虹の「3000」
  const sc = Fx.scene('num3000_rb.webp', { bgimg: 'bg_rb_party', w: '102%', y: '58%' }); Fx.slam(sc.img, 520, 1.9);
  Fx.impact({ px: 10 }); LySound.j3000(); lamp('rainbow', 1200);
  await W(TM.g3000); await sc.out(160);
}
async function big6000(bg = 'bg_rb_burst') {                           // 6000：画面いっぱいの「6000 神からのギフト ULTIMATE DRIVE」
  const sc = Fx.scene('logo_6000gift.webp', { bgimg: bg, w: '108%', y: '58%' }); Fx.slam(sc.img, 640, 2.5);
  Fx.impact({ px: 16 }); LySound.fanfare(); lamp('rainbow', 2400); Fx.vibe([100, 50, 220]);
  await W(TM.u6000 + 400); await sc.out(180);
}
async function hajimari(rb) {                                          //「始まりだ」（真島のセリフ：真島の上乗せの時だけ）：緑→虹
  const sc = Fx.scene('t_hajimarida.webp', { bgimg: rb ? 'bg_rb_party' : 'bg_green', w: '100%' });
  if (rb) sc.img.classList.add('hueAnim');
  Fx.slam(sc.img, 520, 1.8); LySound.slash(); Fx.impact({ color: rb ? '#fff' : '#7dffb0', px: 8 });
  await W(1150); await sc.out(140);
}
// ly1.3：上乗せジャッジの前：紫の千束（赤い目のレーザー）「右を狙え!! N回目」→ START
async function migiScene(n, short = false) {
  const sc = Fx.scene(null, { bg: '#0b0620', rays: false, sparkle: false });
  const ch = document.createElement('img'); ch.src = 'judge_chisato.webp'; ch.alt = '';
  ch.style.cssText = 'position:absolute;top:27%;height:100%;left:50%;transform:translate(-53.5%,-50%);filter:saturate(1.1);';   // ly3.0：もう少し上・大きくして、素材の「千束」の文字が役物の下からはみ出さないように
  sc.el.appendChild(ch); ch.animate([{ transform: 'translate(-53.5%,-50%) scale(1.12)', opacity: 0 }, { transform: 'translate(-53.5%,-50%) scale(1)', opacity: 1 }], { duration: 420, fill: 'forwards' });
  const lz = document.createElement('div');                                    // 目から右へ伸びる赤い光
  lz.style.cssText = 'position:absolute;left:48.5%;top:24.6%;width:60%;height:.8cqw;transform-origin:left center;background:linear-gradient(90deg,#fff 0%,#ff2a44 18%,rgba(255,40,70,.85) 70%,transparent);box-shadow:0 0 10px #ff2a44,0 0 22px rgba(255,40,70,.8);border-radius:1cqw;';
  sc.el.appendChild(lz); lz.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 300, delay: short ? 150 : 380, fill: 'both', easing: 'cubic-bezier(.2,.9,.2,1)' });
  const bn = sc.add('t_migiwonerae.webp', 'top:70%;width:104%;'); Fx.slide(bn, 380);
  const cnt = document.createElement('div');
  cnt.style.cssText = 'position:absolute;right:5%;top:82%;display:flex;align-items:flex-end;gap:.6cqw;filter:drop-shadow(0 3px 6px rgba(0,0,0,.8));';
  cnt.innerHTML = Fx.num(n, 'gd', 11) + '<b style="font-size:6.5cqw;font-weight:900;color:#ffe27a;-webkit-text-stroke:0;">回目</b>';
  sc.el.appendChild(cnt); cnt.animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: 300, fill: 'both' });
  LySound.restart(); setTimeout(() => LySound.slash(), short ? 150 : 380);
  await W(short ? 700 : 1100); sc.clear();
  // ly1.4：START は背景の絵だけ（銃弾の文字は出さない）。画面が落ち着いてから「演出発生で＋3000上乗せ!?」
  const s2 = Fx.scene(null, { wide: 'bg_start', wideTop: '50%' }); LySound.kyuin(); Fx.impact({ color: '#ffd9a0', px: 8 });
  s2.el.querySelector('img').animate([{ scale: '1.5', filter: 'brightness(2.4)' }, { scale: '1', filter: 'brightness(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.2,1)' });   // ly2.9：位置（translate）は動かさず、大きさだけ変える（下から上に動いて見えないように）
  await wait(short ? 520 : 640);
  const p = s2.add('t_plus3000b.webp', 'top:84%;width:100%;'); Fx.reveal(p, 400);
  await W(short ? 600 : 900); await s2.out(150);
}
// ly1.3：ULTIMATE DRIVE の入り：「神からのギフト ULTIMATE DRIVE」をド派手に
async function udLogo() {
  const d = await Fx.dark(380, { beam: false, fade: 60 }); LySound.puchun();
  const sc = Fx.scene('logo_ud.webp', { bgimg: 'bg_gold_burst', bgf: 'brightness(.95)', w: '96%', y: '57%' }); d.remove();
  Fx.impact({ color: '#ffe7a0', px: 16 }); Fx.slam(sc.img, 620, 2.4); LySound.kyuin(); LySound.fanfare(); lamp('rainbow', 2200); Fx.vibe([100, 50, 200]); shake(14);
  await W(1300); await sc.out(180);
}
async function rotNum(n) {                                             // 虹の数字がぐるっと回って出る
  const sc = Fx.scene(null, { bgimg: 'bg_rb_party' });
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;right:0;top:58%;transform:translateY(-50%);display:flex;justify-content:center;perspective:600px;filter:drop-shadow(0 6px 12px rgba(0,0,0,.6));';
  box.innerHTML = Fx.num(n, 'rd', Math.min(40, 100 / (String(n).length * 0.8))); sc.el.appendChild(box);
  box.querySelectorAll('img').forEach((im, i) => im.animate([{ transform: 'rotateY(1080deg) scale(.3)', opacity: 0 }, { transform: 'rotateY(0) scale(1)', opacity: 1 }], { duration: 900, delay: i * 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  LySound.kyuin(); setTimeout(() => { Fx.impact({ px: 10 }); LySound.ud(); }, 900 + 120 * 3);
  await W(2000); await sc.out(150);
}
async function udTotal(sum, hist = true) {                             // TOTAL：浴衣と花火
  // ly1.3：花火の背景に浴衣の2人（char_yukata）／ときどき浴衣の絵（bg_yukata）
  let sc;
  if (rnd() < 0.5) { sc = Fx.scene(null, { bgimg: 'bg_matsuri', bgf: 'brightness(.75)' }); const c = sc.add('char_yukata.webp', 'top:47%;width:104%;'); c.animate([{ opacity: 0, transform: 'translate(-50%,-44%)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 500, fill: 'forwards' }); }
  else sc = Fx.scene(null, { wide: rnd() < 0.5 ? 'bg_yukata' : 'bg_matsuri', wideTop: '42%' });
  if (sum === 9000) { const t = sc.add('t_total9000.webp', 'top:82%;width:100%;'); Fx.slam(t, 520, 1.7); }
  else {
    const t = sc.add('t_total.webp', 'top:72%;width:56%;'); Fx.slam(t, 460, 1.6);
    numFx(sc, fmt(sum), { top: '88%', maxH: 22, big: sum >= 9000 });
  }
  LySound.j3000(); Fx.impact({ px: 6 });
  await W(TM.udget); await sc.out(200);
  setBg2(null); if (hist) addHist(`UD ${fmt(sum)}`, 'u');
}
// ---- 6000ジャッジ（3000BONUSの開始時）：3000と6000が交互に → 速くなって → ゆっくり → 決まる。3000でも残念な音は鳴らさない ----
//   both6：左右とも6000（6000or6000＝出た瞬間に6000確定）
async function sixJudge(win, both6 = false) {
  R.add('six'); Fx.base();
  const d = await Fx.dark(300, { beam: false, fade: 80 });
  const sc = Fx.scene(null, { bgimg: 'bg_crystal_purple' }); d.remove();
  const WD = { logo_3000: '70%', logo_6000: '86%' };   // ly1.6：6000が大きくなった時に左右が切れないように
  const im = sc.add('logo_3000.webp', 'top:58%;width:70%;filter:drop-shadow(0 0 16px rgba(255,255,255,.5));');
  const show = (n, ms) => { if (both6) n = 'logo_6000'; im.src = n + '.webp'; im.style.width = WD[n]; im.animate([{ transform: 'translate(-50%,-50%) scale(1.16)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: Math.min(220, ms) }); };
  if (both6) { im.style.filter = 'drop-shadow(0 0 22px #fff) saturate(1.6)'; lamp('rainbow', 1500); }
  let k = 0, iv = 320; const t0 = performance.now();
  while (performance.now() - t0 < (both6 ? 900 : 1700)) { k++; show(k % 2 ? 'logo_6000' : 'logo_3000', iv); LySound.tick(); await W(iv); iv = Math.max(70, iv * 0.82); }
  for (const ms of (both6 ? [420] : [300, 480, 720])) { k++; show(k % 2 ? 'logo_6000' : 'logo_3000', ms); LySound.heart(); await W(ms); }
  if (win) { flash(200); sc.clear(); await big6000(); }
  else { sc.clear(); }                                            // ly1.3：外れたらそのまま虹の3000確定へ（3000を何度も見せない）
  return win;
}
// ---- 真島強襲究極JUDGE：タイトル → 吉松2枚が交互（速く→紫のノイズ→時が止まったように）→ ドデカ3000 or 6000 ----
async function judgeTitle() {
  const t = Fx.scene('t_judge.webp', { bgimg: 'bg_ranshya', bgf: 'brightness(.55) saturate(1.3) hue-rotate(-20deg)', w: '96%', y: '58%' });
  Fx.slam(t.img, 560, 2); Fx.impact({ color: '#ffd0a0', px: 14 }); LySound.slash(); Fx.vibe(120);
  await W(1400); t.clear();
}
// 右に吉松＝「6000 ULTIMATE DRIVE」、左に吉松＝「3000」。both6：どちらも6000
async function yoshiAlt(win, both6 = false, nums = false) {   // nums：UD中の上乗せJUDGE（左＝＋6000・右＝＋3000 を数字で）
  // ly1.5：横長の絵を使う。6000側（真島が右）は左から、3000側（真島が左）は右からスライドして入れ替わる。
  //        紫のノイズは結果の直前までずっと。最後は少しずつ寄って → バーン
  const sc = Fx.scene(null, { bg: 'dark', rays: false, sparkle: false, halo: false });
  const im = document.createElement('img'); im.alt = ''; im.style.cssText = 'position:absolute;left:0;top:0;height:100%;width:auto;max-width:none;'; sc.el.appendChild(im);
  const lab = document.createElement('div'); lab.style.cssText = 'position:absolute;inset:0;pointer-events:none;'; sc.el.appendChild(lab);
  const noise = document.createElement('div'); noise.className = 'pnoise'; sc.el.appendChild(noise);
  const POS = { a: -53, b: -4.5 };                                  // 絵の横位置（絵の幅に対する%）
  const L6 = (side) => `<img src="logo_6000gift.webp" alt="" style="position:absolute;${side}:2%;top:70%;width:62%;transform:translateY(-50%);filter:drop-shadow(0 4px 10px #000)">`;
  const N6 = `<div style="position:absolute;left:3%;top:74%;transform:translateY(-50%);display:flex;filter:drop-shadow(0 4px 10px #000)">${Fx.num('+6000', 'rd', 12)}</div>`;
  const N3 = `<div style="position:absolute;right:3%;top:74%;transform:translateY(-50%);display:flex;filter:drop-shadow(0 4px 10px #000)">${Fx.num(nums ? '+3000' : '3000', 'rd', 12)}</div>`;
  let cur = '';
  const showA = (ms) => { im.src = 'yoshi_a_wide.webp'; lab.innerHTML = nums ? N6 : L6('left'); if (cur !== 'a') im.animate([{ transform: `translateX(${POS.a - 7}%)` }, { transform: `translateX(${POS.a}%)` }], { duration: Math.min(260, ms), easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }); cur = 'a'; };
  const showB = (ms) => { im.src = 'yoshi_b_wide.webp'; lab.innerHTML = both6 ? L6('right') : N3; if (cur !== 'b') im.animate([{ transform: `translateX(${POS.b + 7}%)` }, { transform: `translateX(${POS.b}%)` }], { duration: Math.min(260, ms), easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }); cur = 'b'; };
  let k = 0, iv = 560; const t0 = performance.now(); LySound.heart();
  const fastMs = both6 ? 1300 : 3400, slow = both6 ? [700] : [750, 1050, 1450], zoom = both6 ? 600 : 900;   // ly1.6：6000or6000は確定なので短く
  while (performance.now() - t0 < fastMs) { k++; (k % 2 ? showA : showB)(iv); LySound.tick(); noise.style.opacity = iv < 200 ? .6 : .25; await wait(iv); iv = Math.max(60, iv * 0.83); }
  noise.style.opacity = .55;                                         // 時が止まったように：ゆっくり（ノイズは続ける）
  for (const ms of slow) { k++; (k % 2 ? showA : showB)(ms); LySound.heart(); flash(60); await wait(ms); }
  // 最後：結果の絵で少しずつ寄って → バーン
  (win ? showA : showB)(300); const p = win ? POS.a : POS.b;
  im.style.transformOrigin = win ? '74% 42%' : '36% 42%';
  im.animate([{ transform: `translateX(${p}%) scale(1)` }, { transform: `translateX(${p}%) scale(1.14)` }], { duration: zoom, easing: 'ease-in', fill: 'forwards' }); LySound.heart();
  await wait(zoom); noise.style.opacity = 0; Fx.impact({ px: 14 }); flash(220); LySound.kyuin(); Fx.vibe([100, 40, 160]);
  sc.lab = lab;
  return sc;
}
async function judgeResult(win, sc) {                                   // 3000でも残念な音は鳴らさず、そのまま次へ
  if (win) { await wait(650); sc.clear(); await big6000(); return; }
  sc.lab.innerHTML = ''; const n3 = sc.add('num3000_rb.webp', 'top:72%;width:96%;'); Fx.slam(n3, 480, 1.8); Fx.impact({ px: 10 }); LySound.j3000();
  await W(1100); await sc.out(160);
}
async function yoshiJudge(win, both6 = false) {                         // 3000の払い出し終盤のノイズから
  R.add('judge'); Yaku.set('off'); Fx.base();
  const d = await Fx.dark(700, { beam: true }); LySound.judge();
  showCut('judge_majima'); await d.off(200); shake(8); await W(1000); hideCut();
  await judgeTitle();
  const sc = await yoshiAlt(win, both6);
  await judgeResult(win, sc);
  Yaku.set('on'); return win;
}
// ---- 3000BONUSの払い出し：1ラウンド300個×10ラウンド（約3.5秒）。noise：終盤にノイズ → 真島強襲究極JUDGE（ガセなし）----
const PAY_BG = ['sb_chisato', 'sb_takina', 'sb_mizuki', 'sb_kurumi'];
//   ly1.3：背景は虹で固定・払い出しの数字は大きく。noise の時は終盤で止めて「止めたラウンド」を返す（JUDGE に外れたら from から続きを払い出す）
//   tgt：分母（3000BONUS は 3000、ULTIMATE DRIVE の最初のラウンド消化は 6000）
async function payRounds(noise = false, from = 0, tgt = 3000, upHint = false) {   // ly1.5：upHint＝UDの最初のラウンドで「上乗せ獲得」の予告（出たら確定）
  const sc = Fx.scene(null, { bgimg: 'bg_rb_burst', bgf: 'brightness(.5) saturate(1.1)' });
  const H = document.createElement('div'); H.className = 'udh'; sc.el.appendChild(H);
  H.innerHTML = `<div class="udLyco"><img src="fr_lyco.webp" alt=""><span class="n">${Fx.num(RS.bonus, 'gd', 5)}</span></div><div class="udIcons dango"></div>
    <div class="payBig" style="position:absolute;left:0;right:0;top:58%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:1cqw;filter:drop-shadow(0 6px 12px rgba(0,0,0,.7));"><div class="pn"></div><div class="pt"></div></div>`;
  const q = (c) => H.querySelector(c);
  const DG = ['dango_green', 'dango_anko', 'dango_mitarashi', 'dango_sanshoku'][Math.floor(rnd() * 4)];
  q('.udIcons').innerHTML = Array.from({ length: 10 }, (_, i) => `<img src="${i < from ? 'dango_stick' : DG}.webp" alt="">`).join('');
  q('.pt').innerHTML = `<span style="font-weight:900;font-size:6cqw;color:#fff;opacity:.85">/ </span>${Fx.num(tgt, 'gd', 7)}`;
  const at = 7 + Math.floor(rnd() * 2);                           // 16R目か17R目（＝終盤）
  let paid = from * 300;
  const show = () => { q('.pn').innerHTML = Fx.num(paid, 'gd', 20); };
  show(); await wait(from ? 300 : 200);
  for (let r = from; r < 10; r++) {
    paid += 300; show();
    q('.pn').animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 160 });
    const ic = q('.udIcons').children[r]; if (ic) ic.src = 'dango_stick.webp';
    LySound.coin(2);
    if (upHint && r === 5) {                                     // 残っている団子が1本だけ虹に光る → 虹の「+3000」がチラッ
      const t = q('.udIcons').children[r + 2]; if (t) t.classList.add('iwa'); LySound.lamp('rainbow'); flash(90);
      await wait(520);
      const c = document.createElement('div'); c.style.cssText = 'position:absolute;left:50%;top:80%;transform:translate(-50%,-50%);display:flex;filter:drop-shadow(0 3px 8px rgba(0,0,0,.8));'; c.innerHTML = Fx.num('+3000', 'rd', 13); sc.el.appendChild(c);
      c.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .3 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
      LySound.kira(); Fx.vibe(80); R.add('udPre'); await wait(600);
    }
    if (noise && r === at) {                                     // ノイズが走る
      const nz = document.createElement('div'); nz.className = 'pnoise'; nz.style.opacity = .8; sc.el.appendChild(nz);
      sc.el.animate([{ filter: 'none' }, { filter: 'hue-rotate(80deg) contrast(1.6)' }, { filter: 'none' }], { duration: 160, iterations: 6 });
      LySound.crack(); Fx.vibe(120); await wait(1100);
      sc.clear(); return r + 1;
    }
    await wait(350);
  }
  await wait(250); await sc.out(140); return 0;
}

// ---- 「実は当たりでした!」：当たった瞬間に、わざとRUSH終了のリザルトを出してから復活 ----
async function fakeResult() {
  if (!lastShown) { $('nNokori').innerHTML = Fx.num(0, 'gd', 6.2); $('fNokori').classList.remove('last'); await lastShow(); $('hist').style.opacity = ''; }   // ly3.0：本物の終わりと同じく LAST → リザルト（残りも本物の最後と同じ0に見せる）
  lastShown = false;
  const d = await Fx.dark(700, { beam: false, fade: 200 }); LySound.end(); d.remove();
  await lcdResult({ total: RS.total, bonus: RS.bonus - 1, udBest: RS.udBest, best: false }, 2900);   // ly1.5：液晶のリザルトを出してから復活
  await jitsuAtari();
}
async function jitsuAtari() {
  Fx.base(); const g = Fx.scene(null, { bg: 'dark', rays: false, sparkle: false });
  const gl = g.add('glass_hole.webp', 'top:55%;width:240%;opacity:.95;'); Fx.slam(gl, 300, 1.4); LySound.crack(); shake(14); flash(200); Fx.vibe([80, 40, 160]);
  await W(500); g.clear();
  const sc = Fx.scene('t_jitsuha.webp', { bgimg: 'bg_rb_party', w: '100%', y: '58%' }); Fx.slam(sc.img, 560, 2); Fx.impact({ px: 14 }); LySound.ud(); lamp('rainbow', 1800);
  await W(1500); await sc.out(160); R.add('jitsu');
}
// RUSHオートのガセ（リーチ外れ）から復活：「実は当たりでした!」か、真島「ハズレは バランスが悪い」
async function gaseRevive(o) {
  spinVisual(true);
  const ten = o.num === 'S' ? 7 : o.num;
  await W(300); setDigit(0, ten); reels[0].classList.remove('spin'); LySound.stop(); await W(200);
  setDigit(2, ten); reels[2].classList.remove('spin'); LySound.stop(true); LySound.reach();
  $('reachTxt').style.display = 'block'; $('reachTxt').className = 'rdt';
  const t2 = setInterval(() => setDigit(1, r7()), 80); await W(1100); clearInterval(t2);
  $('reachTxt').style.display = 'none'; reels[1].classList.remove('spin'); setDigit(1, (ten % 7) + 1); LySound.stop(); await W(700);
  const kind = TF.rvKind || (rnd() < 0.5 ? 'jitsu' : 'balance'); TF.rvKind = null;
  if (kind === 'jitsu') await jitsuAtari();
  else {
    const d = await Fx.dark(700, { beam: false, fade: 40 }); LySound.puchun();
    const sc = Fx.scene('t_balance.webp', { bgimg: 'bg_majima_green', w: '84%', y: '58%' }); d.remove(); Fx.slam(sc.img, 560, 1.8); Fx.impact({ color: '#7dffb0', px: 12 }); LySound.slash();
    await W(1500); await sc.out(160); R.add('balance');
  }
  TF.revive = null;
}
// ---- ULTIMATE DRIVE 上乗せのボタン型：7の真ん中にPUSH → 金の銃弾が手前から奥へ → 刺さってガラスが割れる → 暗転 → 役物落下 → 虹の3000 ----
// ly1.3：上乗せの役物落下型：役物が落ちて背景が虹 → 役物が上がる瞬間に虹の「＋3000」をド派手に（役物と重ねない）
// ly1.4：もっと当たり感を：一瞬の間（0.5秒）→ 役物落下 → 虹のフラッシュ3回 → 大きくゆっくり＋3000（約1.8秒見せる）＋コインとファンファーレ
async function yakuPlus(amt, prev) {   // prev：前の場面（新しい場面が出てから消す＝前の演出が一瞬見えないように）
  document.body.classList.add('frz'); LySound.stop(); await wait(500); document.body.classList.remove('frz');
  const s = Fx.scene(null, { bgimg: 'bg_rb_burst', bgf: 'brightness(.85)', fadeIn: 1 }); if (prev) setTimeout(() => (prev.clear || prev.remove).call(prev), 30);
  await Yaku.drop(true, 'bg_rb_burst'); lamp('rainbow', 2600);
  const up = Yaku.rise();
  ['#ff4f6e', '#59ff8a', '#33e1ff'].forEach((c, i) => setTimeout(() => Fx.impact({ color: c, px: 12 }), i * 140));
  let im;
  if (amt === SPEC.PAY.UD) { im = s.add('logo_p3000.webp', 'top:58%;width:100%;'); Fx.slam(im, 900, 2.8); }
  else numFx(s, '+' + amt, { top: '62%', maxH: 40, big: true });
  LySound.plus(); setTimeout(() => LySound.fanfare(), 320); LySound.coin(10); setTimeout(() => LySound.coin(10), 700); Fx.vibe([100, 40, 200, 40, 120]); flash(300);
  await up; Yaku.home(); await wait(1800); await s.out(180);
}
async function bulletUp(amt, sc) {
  const pl = sc.el.querySelector('.udPlus'); if (pl) pl.style.visibility = 'hidden';           // ly1.1：ボタンは数字に重ねない（数字の下）
  const bg7 = sc.el.querySelector('.udBig'); if (bg7) bg7.style.top = '48%'; LySound.kyuin();   // PUSHは画面下のボタンだけ（数字は上へ逃がす）
  await pushWait('mid'); if (pl) pl.style.visibility = ''; if (bg7) bg7.style.top = '';
  // ly1.3：金の銃弾が右斜め上（約30°）から真ん中へ、縮みながら飛んでいく（先が左下を向いている絵なので、その向きに進む）
  const bl = document.createElement('img'); bl.src = 'bullet_gold.webp'; bl.alt = ''; bl.style.cssText = 'position:absolute;left:50%;top:60%;width:80%;transform:translate(-50%,-50%);z-index:5;filter:drop-shadow(0 0 18px rgba(255,210,80,.9));';
  sc.el.appendChild(bl); LySound.shot(1.3); flash(120);
  bl.animate([{ transform: 'translate(17%,-89%) scale(1.5)', opacity: 0 }, { transform: 'translate(-6%,-74%) scale(1.25)', opacity: 1, offset: .15 }, { transform: 'translate(-50%,-50%) scale(.05)', opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' });
  await wait(760); bl.remove();
  const gl = sc.add('glass_hole.webp', 'top:60%;width:260%;z-index:6;'); Fx.slam(gl, 260, 1.3);
  LySound.crack(); shake(16); Fx.vibe([100, 40, 160]); Fx.impact({ color: '#ff4f6e', px: 14 }); setTimeout(() => Fx.impact({ color: '#59ff8a' }), 120); setTimeout(() => Fx.impact({ color: '#33e1ff' }), 240);
  await W(700);
  const d = await Fx.dark(420, { beam: false, fade: 60 }); LySound.puchun(); gl.remove();
  await yakuPlus(amt, d);
}

// RUSH中の当たり1回：（保留・即当り）→ V入賞 → 暗転 → 750（そのまま・速く）／3000以上（役物落下・青く光る＝モードBが分かる瞬間）
async function rushHit(o, e) {
  // 750→昇格（3000以上の「そのまま」の当たりの10%）
  let promo = testMode && TF.promo ? TF.promo : null; TF.promo = null;
  if (!promo && !o.test && o.kind !== 'A' && (o.route === 'plain' || o.route === 'direct') && rnd() < 0.10) promo = o.kind === 'UD' ? 'ud' : '3000';
  if (promo) { o.num = rnd() < 0.12 ? 1 : [2, 4, 6][Math.floor(rnd() * 3)]; o.upNum = null; o.dankon = null; }
  const big = o.kind !== 'A' && o.route !== 'walnut' && !promo;
  // ly1.4：S揃いは spec で決まる（次のモードとは関係なし）。テストの指定だけここで
  if (testMode && TF.sss && big) { o.num = 'S'; o.upNum = null; } TF.sss = false;
  if (testMode && TF.upNum && big) { o.num = 4; o.upNum = TF.upNum; } TF.upNum = null;
  if (testMode && TF.num6) { o.num = 6; o.upNum = null; TF.num6 = false; }
  const pre = o.test ? TF.pre : pickPre(big); TF.pre = null;
  // 上乗せ潜伏の2つめの型：UDの上乗せが終わったように見せて、残りを隠す（上乗せが1回以上ある時の半分）
  //   ly1.1：上乗せがある UD の約1割（上乗せの知らせ方の「潜伏 10%」）
  if (o.kind === 'UD' && o.route !== 'latent' && o.loops >= 1 && (testMode && TF.lat2 ? true : !o.test && rnd() < 0.10)) {
    o.latent2 = 1 + Math.floor(rnd() * o.loops); o.shownLoops = o.loops - o.latent2;
  }
  TF.lat2 = false;
  // 復活：わざとリザルト（3%）／ガセのリーチから（RUSHオート中だけ・3%）
  const revive = testMode && TF.revive ? TF.revive : o.test || !big ? null : rnd() < 0.03 ? 'result' : autoMode === 'RUSH' && rnd() < 0.03 ? 'gase' : null;   // ly1.3：3000以上だけ
  if (revive === 'result') await fakeResult();
  else if (revive) await gaseRevive(o);
  else await preHit(o, e, pre);
  TF.revive = null;
  LySound.vin(); flash(160); await W(TM.v);
  if (big && rnd() < 0.08) { hintNavi(); await W(450); }
  if (o.route === 'freeze') {                                   // チンアナゴフリーズ（UD濃厚）
    const d = await Fx.dark(1600, { beam: true }); LySound.freeze();
    showCut('chin_fish', { clear: true, y: 22 }); await d.off(200); LySound.chinGlow();
    $('cut').querySelector('.cimg').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2) drop-shadow(0 0 30px #fff36b)' }], { duration: 500, iterations: 4, direction: 'alternate' });
    await W(2000); hideCut(); R.add('freeze');
  }
  if (big && rnd() < 0.5) { await accent('totsu'); }                                         // 3000以上：突発（一瞬の間 → いきなり）か暗転
  else { const dk = await Fx.dark(big ? 700 : 200, { beam: false, fade: big ? 40 : 80 }); LySound.puchun(); dk.remove(); if (big) { flash(260); shake(10); } }
  spinVisual(false); setDigits(o.num, o.num, o.num); reels.forEach(r => r.classList.remove('lock'));
  if (big) { reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600); }   // ly1.7：750はすぐロゴが出るので図柄のポンはしない（軽く）
  if (big && o.upNum) {                                         // ly1.4：偶数で揃ってから 7・S に昇格
    await W(420);
    for (let i = 0; i < 3; i++) { reels.forEach(r => r.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.6) drop-shadow(0 0 12px #fff)' }, { filter: 'brightness(1)' }], { duration: 150 })); LySound.tick(); await wait(170); }
    o.num = o.upNum; setDigits(o.num, o.num, o.num); flash(240); shake(10); LySound.kyuin(); Fx.impact({ px: 10 }); lamp('rainbow', 1000);
    reels.forEach(r => r.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,1.5,.4,1)' }));
    R.add('upNum'); await W(500);
  }
  let ud = 0;
  const goUD = async (op) => { ud = await ultimate(o, op); };
  if (!big) {
    LySound.stHit(); showCut('logo_750', { clear: true }); $('reels').style.opacity = 0;   // ly1.7：ロゴ → 次のフレームで背景（同時に出すと重い）
    await nextFrame(); setBg2('bg_rainbow'); flash(140); lamp('green', 900);   // ly1.3：750のロゴの間は図柄を消す
    TF.wal2 = false;   // ly1.6：750のロゴの時の小さい金のウォールナット（モード示唆）はなくした
    await W(TM.l750);
    if (promo === '3000') {
      Fx.pop('dankon_img.webp', { x: 50, y: 56, w: 46, ms: 600 }); LySound.shot(1.2); shake(12); await W(500);
      for (let i = 0; i < 2; i++) { flash(120); LySound.tick(); await W(170); }
      hideCut(); R.add('promo'); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home();
      await get3000(); await payRounds(false);
      payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); setBg2(null); return;
    } else if (promo === 'ud') {
      // ly1.4：750の払い出し中にリス（ウォールナット）が歩いてくる → タブレットが「ピコン」→ 6000のチョコパフェが落ちてくる → GET
      const sq = document.createElement('img'); sq.src = 'ch_walnut.webp'; sq.alt = ''; sq.style.cssText = 'position:absolute;left:0;top:78%;width:30%;z-index:13;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));'; $('fx').appendChild(sq);
      sq.animate([{ transform: 'translate(360%,-50%)' }, { transform: 'translate(320%,-54%)', offset: .25 }, { transform: 'translate(285%,-50%)', offset: .5 }, { transform: 'translate(250%,-54%)', offset: .75 }, { transform: 'translate(228%,-50%)' }], { duration: 1300, easing: 'linear', fill: 'forwards' });
      await wait(1400); LySound.pokyun(true); Fx.vibe(60);
      sq.animate([{ filter: 'drop-shadow(0 0 2px #fff) brightness(1)' }, { filter: 'drop-shadow(0 0 22px #fff) brightness(1.5)' }, { filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.5)) brightness(1)' }], { duration: 420 });
      await wait(650); hideCut();
      const sc = Fx.scene(null, { bgimg: 'bg_rb_burst', bgf: 'brightness(.8)' }); $('fx').appendChild(sq);
      const p6 = sc.add('p6000_choco.webp', 'top:50%;width:74%;');
      p6.animate([{ transform: 'translate(-50%,-260%)' }, { transform: 'translate(-50%,-44%)', offset: .7 }, { transform: 'translate(-50%,-54%)', offset: .85 }, { transform: 'translate(-50%,-50%)' }], { duration: 620, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
      setTimeout(() => { LySound.gashan(); Fx.impact({ px: 14 }); lamp('rainbow', 2000); Fx.vibe([100, 40, 200]); premia(3000); }, 430);
      await wait(1300);
      const g = sc.add('t_get.webp', 'top:82%;left:40%;width:58%;'); Fx.slam(g, 460, 2.2); LySound.ud(); Fx.impact({ px: 10 });
      await W(1100); sq.remove(); sc.clear(); R.add('promo'); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home();
      await goUD();
    } else hideCut();
    if (o.route === 'walnut' || o.route === 'walnut_ng') {
      // ウォールナット：金＜緑＜虹（虹は当たり濃厚）。金は金の集中線
      const ok = o.route === 'walnut', r = rnd();
      const tier = testMode && TF.walTier ? TF.walTier : ok ? (r < 0.3 ? 'rb' : r < 0.7 ? 'green' : 'gold') : (r < 0.85 ? 'gold' : 'green'); TF.walTier = null;
      const WIMG = { gold: 'walnut_em', green: 'walnut_green', rb: 'walnut_rb' }, WBG = { gold: 'bg_gold_burst', green: 'bg_majima_green', rb: 'bg_rb_burst' };
      R.add('walnut'); const d = await Fx.dark(600, { beam: false }); LySound.puchun();
      // ly1.5：絵を大きく。最初に「撃ち抜けば ULTIMATE DRIVE!?」。金はボタンなしで自動、緑は小さいボタン、虹はPUSH
      const ws = Fx.scene(WIMG[tier] + '.webp', { bgimg: WBG[tier], bgf: 'brightness(.6)', w: '70%', y: '50%' }); d.remove(); Fx.slam(ws.img, 420, 1.8); shake(6);
      if (tier === 'rb') lamp('rainbow', 1400);
      const cap = txtDiv(ws, `${T('撃ち抜けば', 'wht')}<br>${T('ULTIMATE DRIVE!?', 'rbt')}`, '86%', '9cqw'); cap.style.lineHeight = '1.15'; Fx.slide(cap, 380); LySound.slash();
      await W(700);
      if (tier === 'gold') await W(250); else { cap.style.visibility = 'hidden'; await pushWait(tier === 'rb' ? 'rb' : 'small'); }
      cap.remove();
      for (let i = 0; i < 3; i++) { LySound.shot(1.2); flash(110); shake(10); Fx.pop('dankon_img.webp', { x: 30 + rnd() * 40, y: 48 + rnd() * 30, w: 24, ms: 700 }); await wait(170); }
      // ly1.4：当たりもハズレも同じ「間」（0.5秒）→ 当たり：ガラスが割れて虹 → 虹のウォールナット → GET ／ ハズレ：リスは無傷で、画面が暗くなる
      document.body.classList.add('frz'); await wait(500); document.body.classList.remove('frz');
      if (ok) {
        const gl = ws.add('glass_hole.webp', 'top:50%;width:260%;z-index:3;'); Fx.slam(gl, 240, 1.3); LySound.crack(); shake(14); flash(240); Fx.vibe([80, 40, 160]);
        await wait(450);
        const rb = Fx.scene('walnut_rb.webp', { bgimg: 'bg_rb_burst', w: '70%', y: '48%' }); ws.clear(); Fx.slam(rb.img, 460, 2); Fx.impact({ px: 14 }); LySound.ud(); lamp('rainbow', 1600); premia(2400);
        await W(700);
        const g = rb.add('t_get.webp', 'top:85%;width:60%;'); Fx.slam(g, 440, 2.2); LySound.pushOk(); Fx.impact({ px: 8 });
        R.add('walnutOk'); await W(900); rb.clear(); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home(); await goUD();
      } else {
        ws.img.style.visibility = 'hidden';
        const sq = ws.add('ch_walnut.webp', 'top:52%;width:52%;'); sq.animate([{ transform: 'translate(-50%,10%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-58%) scale(1.04)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' });
        await W(320);   // ly1.6：ハズレなので先バレ音は鳴らさない。外れは短く
        ws.el.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.45) saturate(.6)' }], { duration: 300, fill: 'forwards' }); LySound.pushNg(); R.add('walnutNg');
        await W(380); ws.clear(); await cut('logo_750', 560, { clear: true });     // ly1.5：750のまま（もう一度750）
      }
    }
    if (!ud) { payRush(SPEC.PAY.A, SPEC.GAIN.A); addHist('750'); R.add('n750'); }
    setBg2(null);
  } else {
    // ---- 3000以上：役物が落ちて青く光る（ここでモードBが分かる）----
    const shownUD = o.route === 'direct' || o.route === 'freeze';
    let look = o.route;
    if (look === 'latent') look = rnd() < 0.5 ? 'plain' : 'six_ng';                  // 潜伏は JUDGE のガセには混ぜない
    if (testMode ? TF.ep : rnd() < 0.02) await episode(); TF.ep = false;           // ly1.4：さかな → チンアナゴ（3000以上確定）
    const sure3000 = !shownUD && look === 'plain';                                // ly1.4：3000確定は役物が落ちている間に真上へ虹の3000
    LySound.stHit(); await Yaku.drop(true, 'bg_blue_target', sure3000 ? 'num3000_rb' : null); drawDankon(null); await Yaku.rise(); Yaku.home();
    if (o.num === 'S') {                                        // SSS：青空と虹＋白ワンピースの2人＋Congratulations!＋スマホ「おめでとう」
      setBg2('bg_sky_rainbow'); R.add('sss');
      const ch = document.createElement('img'); ch.src = 'char_dress.webp'; ch.alt = ''; ch.style.cssText = 'position:absolute;left:50%;top:44%;width:112%;transform:translate(-50%,-50%);';
      $('fx').appendChild(ch); ch.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      setTimeout(() => { const c = document.createElement('img'); c.src = 't_congrats.webp'; c.alt = ''; c.style.cssText = 'position:absolute;left:50%;top:84%;width:98%;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.7));';
        $('fx').appendChild(c); Fx.slam(c, 520, 1.9); LySound.ud(); lamp('rainbow', 1800); setTimeout(() => c.remove(), 2200); }, 1000);
      await bigZugara('S', 3400); ch.remove();
    } else {
      if (testMode ? TF.exChisato : rnd() < 0.15) {                // ly1.3：ときどきキラキラ千束のカットイン
        const ex = Fx.scene('ex_chisato.webp', { bgimg: 'bg_rb_party', bgf: 'brightness(.8)', w: '100%', y: '57%' }); Fx.slide(ex.img, 420); LySound.kira(); lamp('rainbow', 1000);
        await W(900); await ex.out(160); R.add('exChisato');
      }
      TF.exChisato = false;
      await bigZugara(o.num, 1700);
    }
    if (shownUD) await goUD();
    else {
      // 3000BONUS：開始時の6000ジャッジ ／ そのまま ／ 終盤のノイズからJUDGE。潜伏はどれかに見せる
      const both6 = (testMode && TF.both6) || o.judgeNum === '6or6' || (!o.test && rnd() < 0.08); TF.both6 = false;
      if (look === 'six_ok' || look === 'six_ng') {
        // ly1.6：6000の煽りは3000から始まるので、その前の「BONUS 3000」は出さない
        if (await sixJudge(look === 'six_ok', look === 'six_ok' && both6)) await goUD({ six: false });
        else { await get3000(); await payRounds(false); }
      } else if (look === 'judge_ok' || look === 'judge_ng') {               // 3000or6000の煽りに外れて → 払い出しの終盤にノイズ → JUDGE
        await sixJudge(false);
        await get3000();
        const stopAt = await payRounds(true);
        if (await yoshiJudge(look === 'judge_ok', look === 'judge_ok' && both6)) { R.add('judgeOk'); await goUD({ six: false }); }
        else await payRounds(false, stopAt);                          // 外れても3000はそのまま：残りを払い出して終わる
      } else { if (!sure3000) await get3000(); await payRounds(false); }
      if (o.route === 'latent') R.add('latent');
    }
    if (!ud) { payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); }
  }
  if (ud) { RS.udN++; RS.udBest = Math.max(RS.udBest, ud); R.pushLog(`ULTIMATE DRIVE ${fmt(ud)}個`, 'pos'); }
}

// ---- ULTIMATE DRIVE：虹の真島 → 6000 神からのギフト → ULTIMATE DRIVE獲得 → 右を狙え → START → 上乗せジャッジ ----
async function ultimate(o, op = {}) {
  Fx.base(); setBg2('bg_rainbow'); Stage.set('rush');
  if (op.six !== false) await big6000('bg_majima_rb');
  payRush(SPEC.PAY.B6000, SPEC.GAIN.B6000);   // ly1.6：「ULTIMATE DRIVE獲得」は出さない（6000の告知と神からのギフトで十分なので）
  const shown = o.shownLoops != null ? o.shownLoops : o.loops;
  const upHint = shown >= 1 && (testMode ? !!TF.udPre : rnd() < 0.20); TF.udPre = false;
  await payRounds(false, 0, SPEC.PAY.B6000, upHint);            // ly1.3：ラウンド消化（最初の3000）→ 神からのギフト → 右を狙え → START
  await udLogo();
  return udRounds(SPEC.PAY.B6000, o.shownLoops != null ? o.shownLoops : o.loops, o.latent2 ? { hide: o.latent2, o } : null);
}

// ---- ly1.4：一発告知の前の暗転：プチュン → 無音の黒（約0.7秒）。戻り値の .remove() で消す ----
async function blackout(ms = 700) { LySound.puchun(); Fx.vibe(80); return Fx.dark(ms, { beam: false, fade: 30 }); }
// ---- ly1.4：エピソード「さかな〜」→「チンアナゴ〜」→ たきなの笑顔（出たら当たり確定。通常時は RUSH、RUSH中は 3000以上）----
async function episode() {
  R.add('episode'); const d = await blackout(600);
  const sc = Fx.scene(null, { wide: 'bg_aquarium', wideTop: '50%' }); d.remove(); LySound.reach();
  const t = sc.add('ep_sakana.webp', 'top:60%;width:88%;'); Fx.slide(t, 460); setTimeout(() => LySound.pokyun(false), 300);
  await W(1100);
  t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); await wait(200); t.remove();
  const c = sc.add('ep_chinanago.webp', 'top:61%;height:76%;width:auto;'); Fx.slam(c, 520, 1.5);
  flash(220); Fx.impact({ px: 10 }); LySound.kira(); LySound.kyuin(); lamp('rainbow', 2400); premia(4200); Fx.vibe([80, 40, 160]);
  await W(1200); sc.clear();
  const s2 = Fx.scene(null, { bgimg: 'ep_congrats_takina_v', bgZoom: [1, 1.03], rays: false, sparkle: false }); LySound.fanfare(); Fx.impact({ color: '#bfe8ff', px: 8 });   // ly1.7：縦長の絵
  s2.el.animate([{ filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 700, easing: 'cubic-bezier(.2,.9,.2,1)' });
  await W(1300); await s2.out(180);
}

// ---- ly1.1：当たりのメリハリ。突発（一瞬の間 → いきなりドン）か暗転（プチュン → 溜めて → 一気に光る）----
async function accent(kind) {
  kind = kind || (rnd() < 0.5 ? 'totsu' : 'dark');
  if (kind === 'totsu') { document.body.classList.add('frz'); LySound.stop(); await wait(480); document.body.classList.remove('frz'); flash(240); /* 一瞬すべて止まる（間）→ いきなりドン */ shake(14); Fx.vibe([80, 40, 160]); LySound.kyuin(); Fx.impact({ px: 12 }); }
  else { const d = await Fx.dark(700, { beam: false, fade: 40 }); LySound.puchun(); d.remove(); flash(280); shake(10); Fx.vibe([60, 30, 140]); }
  return kind;
}
// ---- ULTIMATE DRIVE 中の真島強襲究極JUDGE（カウントの途中のノイズから。出たら上乗せ確定）----
async function udJudge(amt, sc) {
  const nz = document.createElement('div'); nz.className = 'pnoise'; nz.style.opacity = .8; sc.el.appendChild(nz);
  sc.el.animate([{ filter: 'none' }, { filter: 'hue-rotate(80deg) contrast(1.6)' }, { filter: 'none' }], { duration: 160, iterations: 6 });
  LySound.crack(); Fx.vibe(120); await wait(1000);
  nz.remove(); Fx.base(); const b = await blackout(700);                       // ly1.4：一発告知と同じ暗転（プチュン → 無音）
  const d = await Fx.dark(400, { beam: true }); b.remove(); LySound.judge();
  showCut('judge_majima'); await d.off(200); shake(8); await W(900); hideCut();
  await judgeTitle();
  const six = amt > SPEC.PAY.UD;
  const ys = await yoshiAlt(six, false, true);
  if (six) { LySound.kyuin(); await wait(600); await yakuPlus(amt, ys); }   // ＋6000：役物が落ちる
  else {                                                                        // ＋3000：役物は落とさず、その場で虹の＋3000
    ys.lab.innerHTML = ''; const p = ys.add('logo_p3000.webp', 'top:72%;width:100%;z-index:3;'); Fx.slam(p, 620, 2.2);
    ['#ff4f6e', '#59ff8a', '#33e1ff'].forEach((c, i) => setTimeout(() => Fx.impact({ color: c, px: 10 }), i * 130));
    LySound.plus(); LySound.coin(8); lamp('rainbow', 1800); Fx.vibe([100, 40, 160]);
    await W(1300); await ys.out(160);
  }
  R.add('udJudge');   // ly2.3：UD中はもう始まっているので「始まりだ」は出さない（潜伏の発覚の時だけ出す）
}
// ---- ULTIMATE DRIVE 中の確定示唆（上乗せがあるラウンドだけ。ガセなし）----
const UD_HINTS = ['dango', 'rbnum', 'silent', 'lampoff', 'walnut', 'smallbtn', 'mini', 'chira', 'voice', 'air'];
// 上乗せジャッジ：カウント7→1（1ラウンド約0.45秒）。上乗せは3つの型：違和感（虹）／ボタン（銃弾がガラスを撃ち抜く）／入賞時の突発暗転（うわのせ）
//   lat：上乗せが終わったように見せる潜伏（残り hide 回を隠して、あとでRUSH中に発覚）
async function udRounds(sum, loops, lat = null) {
  const style = rnd() < 0.5 ? 'bullet' : 'dango', ICON = style === 'bullet' ? 'bullet' : ['dango_green', 'dango_anko', 'dango_mitarashi', 'dango_sanshoku'][Math.floor(rnd() * 4)];   // ly1.3：団子は毎回ちがう味
  const sc = Fx.scene(null, { bgimg: 'bg_rb_burst', bgf: 'brightness(.4) saturate(1.1)' });
  const H = document.createElement('div'); H.className = 'udh'; sc.el.appendChild(H);
  H.innerHTML = `<div class="udLyco"><img src="fr_lyco.webp" alt=""><span class="n">${Fx.num(RS.bonus, 'gd', 5)}</span></div>
    <div class="udCnt"></div><div class="udTot"><img src="t_total.webp" alt=""><span class="n"></span></div>
    <div class="udIcons ${style}"></div><div class="udBig"></div><img class="udPlus" src="t_plus3000b.webp" alt="">
    <img src="badge_6000.webp" alt="" style="position:absolute;left:2%;top:37%;width:24%;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6));">`;
  const q = (c) => H.querySelector(c);
  const N = 10;                                               // ly1.6：1ラウンド10発（1発300個。数字が半端にならない）
  let target = sum, paid = sum - SPEC.PAY.UD, bigSet = 'gd';
  const setCnt = () => { q('.udCnt').innerHTML = Fx.num(`${Math.round(paid)}/${target}`, 'gd', 4.4); q('.udTot .n').innerHTML = Fx.num(fmt(RS.total), 'rd', 6); };
  const setBig = (n) => { const b = q('.udBig'); b.innerHTML = Fx.num(n, bigSet, 40); b.animate([{ transform: 'translate(-50%,-50%) scale(1.18)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 180 }); };
  const fill = () => { q('.udIcons').innerHTML = Array.from({ length: N }, () => `<img src="${ICON}.webp" alt="">`).join(''); };
  for (let i = 0; ; i++) {
    const win = i < loops;
    // 上乗せの知らせ方（潜伏 10% は rushHit で先に決める）：違和感 33%・ボタン 28%・うわのせ→パフェ 28%（半分は入賞の瞬間）・JUDGE 11%
    const r0 = rnd();
    let type = !win ? null : testMode && TF.udTotsu ? 'totsu' : testMode && TF.udBtn ? 'btn' : testMode && TF.udJudge ? 'judge' : testMode && TF.udIwa ? 'iwa'
      : r0 < 0.33 ? 'iwa' : r0 < 0.61 ? 'btn' : r0 < 0.89 ? 'totsu' : 'judge';
    const early = type === 'totsu' && (testMode && TF.udTotsu ? !!TF.udEarly : rnd() < 0.5);
    // ly1.4：ラウンド中JUDGE は、上乗せが2回以上残っている時だけ半分で＋6000（役物が落ちる）。ほかは1回分ずつ
    const dbl = type === 'judge' && loops - i >= 2 && (testMode && TF.udJ6 ? true : !(testMode && TF.udJudge) && rnd() < 0.5);
    TF.udTotsu = false; TF.udBtn = false; TF.udJudge = false; TF.udIwa = false; TF.udEarly = false; TF.udJ6 = false;
    const at = 1 + Math.floor(rnd() * 3);
    // ly1.5：違和感は「虹に光った1本」を消化した瞬間に上乗せ（光る1本＝fire を先に決める）
    const fire = type === 'btn' || early ? 0 : type === 'iwa' ? Math.min(N - 1, at + 1 + Math.floor(rnd() * Math.max(1, N - 2 - at))) : at + 1;
    // 確定示唆：上乗せがあるラウンドの25%（ボタン・入賞の瞬間は時間がないので出さない）
    let hint = null;
    if (win && type !== 'btn' && !early) { if (testMode && TF.udHint) hint = TF.udHint; else if (rnd() < 0.25) hint = UD_HINTS[Math.floor(rnd() * UD_HINTS.length)]; }
    TF.udHint = null;
    bigSet = hint === 'rbnum' ? 'rd' : 'gd';
    await migiScene(i + 1, i > 0);                               // ly1.3：右を狙え!! N回目 → START → 7
    fill(); let left = N; setBig(left); setCnt(); paid = Math.max(paid, target - SPEC.PAY.UD);
    const extra = [];                                           // このラウンドだけ出しておく物
    if (hint) R.add('udHint');
    if (hint === 'dango') { const t = q('.udIcons').children[Math.min(N - 1, fire)]; if (t) t.src = 'icon_dango.webp'; }   // ly1.5：違う団子は、上乗せの瞬間に消化する1本
    if (hint === 'lampoff') $('cab').classList.add('lpoff');
    if (hint === 'air') {                                           // ly1.4：千束エアー（スマホが下から上がって、少し止まって下がる）
      LySound.pokyun(false); Fx.vibe([200, 60, 200]);
      const a = document.createElement('img'); a.src = 'ep_air_phone.webp'; a.alt = ''; a.style.cssText = 'position:absolute;left:50%;top:58%;height:72%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;filter:drop-shadow(0 8px 16px rgba(0,0,0,.6));';
      $('fx').appendChild(a); extra.push(a);
      a.animate([{ transform: 'translate(-50%,95%)' }, { transform: 'translate(-50%,-50%)', offset: .22 }, { transform: 'translate(-50%,-50%)', offset: .8 }, { transform: 'translate(-50%,95%)' }], { duration: 2400, easing: 'cubic-bezier(.3,1,.4,1)', fill: 'forwards' });
    }
    if (hint === 'walnut') { const w = Fx.pop('walnut_rb.webp', { x: 13, y: 84, w: 15, keep: true, glow: '#fff' }); w.classList.add('hueAnim'); extra.push(w); }
    if (hint === 'smallbtn') extra.push(Fx.pop('t_push2.webp', { x: 88, y: 84, w: 12, keep: true, glow: 'rgba(255,255,255,.4)' }));
    if (hint === 'mini') {
      const m = document.createElement('img'); m.src = 'char_mini4.webp'; m.alt = ''; m.style.cssText = 'position:absolute;top:89%;width:32%;left:0;transform:translate(130%,-50%);z-index:12;pointer-events:none;';
      $('fx').appendChild(m); extra.push(m); m.animate([{ transform: 'translate(240%,-50%)' }, { transform: 'translate(-120%,-50%)' }], { duration: 2600, easing: 'linear', fill: 'forwards' });
    }
    if (hint === 'chira') setTimeout(() => { const c = document.createElement('div'); c.style.cssText = 'position:absolute;left:50%;top:84%;transform:translate(-50%,-50%);display:flex;opacity:.85;z-index:12;'; c.innerHTML = Fx.num('3000', 'rd', 12); sc.el.appendChild(c); setTimeout(() => c.remove(), 220); }, 1200);
    // ジャッジの先告知（JUDGEが来る時の35%）
    if (type === 'judge' && rnd() < 0.35) { Fx.pop('logo_majimazone2.webp', { x: 50, y: 84, w: 46, ms: 900, glow: '#7dffb0' }); LySound.alarm(); flash(80); }
    await W(i === 0 ? 600 : 350);
    let hit = false;
    for (let r = 0; r < N; r++) {
      if ((type === 'btn' || early) && r === 0) { hit = true; break; }     // ボタンは最初の「7」で。うわのせは入賞の瞬間（一瞬の間のあと）
      if (hint === 'silent' && r === 1) {                      // 無音＋背景停止
        sc.el.style.filter = 'saturate(.4) brightness(.8)'; await wait(1500); sc.el.style.filter = '';
      }
      left--; paid = Math.min(target, paid + SPEC.PAY.UD / N);
      const ic = q('.udIcons').children[r];
      if (ic && !(win && r === Math.min(N - 1, fire))) { if (style === 'dango') ic.src = 'dango_stick.webp'; else ic.classList.add('gone'); ic.classList.remove('iwa'); }
      else if (ic) { ic.animate([{ transform: 'scale(1.6)', filter: 'brightness(2.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 300 }); }   // 光った1本は消化の瞬間にパッと光る
      setBig(left); setCnt();
      if (hint === 'silent' && r >= 1) { /* 音なし */ } else if (hint === 'voice') LySound.beep(left === 0); else LySound.tick();
      if (type === 'iwa' && r === at) {                        // 違和感：まだ残っている1本（＝上乗せの瞬間に消化する1本）が虹に光る
        const t = q('.udIcons').children[fire]; if (t) t.classList.add('iwa');
        LySound.lamp('rainbow'); flash(90); await wait(650);
      }
      if (win && r === Math.min(N - 1, fire)) { hit = true; break; }
      await wait(330);
    }
    $('cab').classList.remove('lpoff'); extra.forEach(e => e.remove());
    if (!hit) break;
    const add = dbl ? 2 : 1, amt = SPEC.PAY.UD * add;
    if (type === 'totsu') { if (early) await wait(380); await uwanose(amt); }
    else if (type === 'btn') await bulletUp(amt, sc); else if (type === 'judge') await udJudge(amt, sc); else await iwakanUp(amt);
    for (let j = 0; j < add; j++) payRush(SPEC.PAY.UD, SPEC.GAIN.UD);
    sum += amt; target += amt; i += add - 1; R.add('uwanose', add);
  }
  LySound.end(); const d = await Fx.dark(420, { beam: false, fade: 120 }); sc.clear(); d.remove();
  await udTotal(sum);
  if (lat) lat.o.latent2Sum = sum;
  return sum;
}
async function iwakanUp(amt) {                                         // 違和感 → 役物落下 ＋ 虹背景で上乗せ（特大の数字）
  await accent();
  await yakuPlus(amt);
}
async function uwanose(amt) {                                          // 入賞時の突発暗転：うわのせ → パフェ「どうです!」→「3000 ボーナスです!」（文字は役物の下）
  const d = await blackout(700);                                                  // ly1.4：しっかり暗転（無音）→ 看板 → 短い暗転 → パフェ
  const s1 = Fx.scene(null, { bg: 'repeating-linear-gradient(90deg,#2a190d 0 60px,#3a2413 60px 120px),#2a190d', rays: false, sparkle: false }); d.remove();
  const sign = s1.add('sign_uwanose.webp', 'top:60%;width:100%;');
  sign.animate([{ transform: 'translate(-50%,-260%) rotate(-6deg)' }, { transform: 'translate(-50%,-44%) rotate(3deg)', offset: .6 }, { transform: 'translate(-50%,-52%) rotate(-1.5deg)', offset: .8 }, { transform: 'translate(-50%,-50%) rotate(0)' }], { duration: 760, easing: 'ease-out', fill: 'forwards' });
  LySound.gashan(); setTimeout(() => { shake(8); LySound.kyuin(); }, 450);
  await W(1400);
  const d2 = await Fx.dark(300, { beam: false, fade: 0 }); s1.clear(); LySound.puchun();
  // ly1.7：縦長のパフェの絵。「どうです!」は先に大きく出して消す → たきなの顔は隠さない
  const s2 = Fx.scene(null, { bgimg: 'card_parfait_v', bgZoom: [1, 1.03], rays: false, sparkle: false }); d2.remove(); LySound.jingle('takina');
  const tt = s2.add('t_doudesu.webp', 'top:52%;width:96%;'); Fx.slam(tt, 440, 1.8); Fx.impact({ color: '#ffe7a0', px: 6 });
  await W(750); tt.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)' }], { duration: 220, fill: 'forwards' }); await W(200);
  const f1 = s2.add('fuki_hot.webp', 'top:31%;left:19%;width:35%;'); Fx.slam(f1, 300, 1.6); LySound.tick(); await W(320);
  const f2 = s2.add('fuki_premium.webp', 'top:31%;left:81%;width:35%;'); Fx.slam(f2, 300, 1.6); LySound.tick(); await W(450);
  if (amt === SPEC.PAY.UD) { const n3 = s2.add('num3000_rb.webp', 'top:72%;width:84%;'); Fx.slam(n3, 460, 1.8); } else numFx(s2, amt, { top: '71%', maxH: 30, big: true });
  const b = s2.add('t_bonusdesu.webp', 'top:88%;width:84%;'); Fx.slam(b, 420, 1.4);
  Fx.impact({ px: 9 }); LySound.plus(); lamp('rainbow', 1600); Fx.vibe([80, 40, 160]);
  await W(1700); await s2.out(150);
}

// 上乗せ潜伏の発覚（真島強襲究極JUDGE）
//   L.units：隠している3000の数。L.base：見せている合計。1つめの型（3000に見せる）は units = 1＋上乗せ回数、base = 3000
//   3000 ＝ 隠していた1つぶんで終わり／6000 ＝ 2つぶん（9000など）→ まだあれば上乗せジャッジへ
async function reveal() {
  const L = RS.latent; spinVisual(false); Yaku.set('off');
  if (L.type !== 2) { R.add('n3000', -1); RS.udN++; }
  dropHist(L.type === 2 ? 'u' : 'b');
  // ly1.6：発覚はJUDGE成功率の数に入れない（JUDGEルートの成否だけを数える）
  Fx.base(); const d = await blackout(700);                                     // ly1.4：一発告知と同じ暗転
  const s1 = Fx.scene('t_uwanosewa.webp', { bgimg: 'bg_uzu', w: '92%', y: '58%' }); d.remove(); Fx.slam(s1.img, 440, 1.6); LySound.heart(); await W(1150); s1.clear();
  const s2 = Fx.scene('t_madaowaranee.webp', { bgimg: 'bg_uzu', w: '96%', y: '58%' }); Fx.slide(s2.img, 380); Fx.impact({ color: '#e9b8ff', px: 8 }); LySound.alarm(); await W(1250); s2.clear();
  const d2 = await Fx.dark(900, { beam: false, fade: 30 }); LySound.puchun();
  const s3 = Fx.scene('majima_utte.webp', { bgimg: 'bg_ranshya', bgf: 'brightness(.35)', w: '100%', y: '58%' }); d2.remove(); Fx.slam(s3.img, 600, 1.6); Fx.impact({ color: '#ff4a1c', px: 15 }); Fx.vibe([120, 60, 120]);
  await W(1500); s3.clear();
  const s4 = Fx.scene(null, { bgimg: 'bg_ranshya' });
  Yaku.set('rb'); Yaku.el.classList.add('drop'); $('cab').classList.add('hitrb'); LySound.gashan(); lamp('rainbow', 2000);
  for (let i = 0; i < 9; i++) { LySound.shot(1 + rnd() * .3); flash(70); shake(7); if (i % 2) Fx.pop('dankon_img.webp', { x: 15 + rnd() * 70, y: 32 + rnd() * 50, w: 26, ms: 900 }); await W(140); }
  await W(450); await Yaku.rise(); Yaku.home(); Yaku.set('off'); s4.clear();
  await judgeTitle();
  const more = L.units >= 2;
  const sc = await yoshiAlt(more, false, L.type === 2);          // ly1.3：UDのあとの潜伏は「＋6000／＋3000」の数字で煽る
  let sum = L.base;
  if (more) {
    flash(260); Fx.impact({ px: 14 }); await wait(700); sc.clear();
    if (L.type === 2) { const s6 = Fx.scene(null, { bgimg: 'bg_rb_burst' }); numFx(s6, '+6000', { top: '62%', maxH: 40, big: true }); LySound.plus(); await W(1500); await s6.out(160); } else await big6000();
    payRush(SPEC.PAY.UD * 2, SPEC.GAIN.UD * 2); sum += SPEC.PAY.UD * 2;
    setBg2('bg_rainbow'); await hajimari(true);                  // ly1.5：TOTALはULTIMATE DRIVEの最後に1回だけ
    sum = await udRounds(sum, L.units - 2);
  } else {
    await judgeResult(false, sc); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD;
    await hajimari(true); await udTotal(sum);
  }
  RS.udBest = Math.max(RS.udBest, sum); R.pushLog(`上乗せ潜伏 発覚（${L.n}回転目）ULTIMATE DRIVE ${fmt(sum)}個`, 'pos');
  Yaku.set('on');
}

function titleOf(total) { return TITLES.filter(t => total >= t[0]).pop()[1]; }
let resultClose = null;
// ---- ly1.5：リザルトは液晶の中に出す（背景の絵と称号の帯は組でランダム）。タップ・ボタン・Spaceで通常時へ ----
// ly1.6：リザルトの背景は出玉で決まる（1万未満＝着物の5人・1万〜クルミ・2万〜真島・3万〜クリスマス・5万〜ハワイ）
const RS_TIER = [[50000, 'rs_bg_hawaii', 'band_hawaii'], [30000, 'rs_bg_xmas', 'band_xmas'], [20000, 'rs_bg_majima', 'band_majima'], [10000, 'rs_bg_kurumi', 'band_kurumi'], [0, 'rs_bg_kimono', null]];
function lcdResult(r, autoMs = 0) {
  return new Promise(res => {
    const el = $('rs'), q = (c) => el.querySelector(c);
    const [, bg, band] = RS_TIER.find(t => r.total >= t[0]) || RS_TIER[RS_TIER.length - 1];
    el.classList.toggle('kimono', !band);                              // 着物の絵は横長：上に横いっぱいで置いて、まわりはクリーム色
    q('.rsBlur').style.backgroundImage = band ? `url(${bg}.webp)` : 'none'; q('.rsPic').style.backgroundImage = `url(${bg}.webp)`;
    q('.rsBand').style.display = band ? '' : 'none'; if (band) q('.rsBand').src = band + '.webp';
    const word = r.total >= 30000 ? 't_rs_amazing' : r.total >= 10000 ? 't_rs_congrats' : '';
    q('.rsWord').style.display = word ? '' : 'none'; if (word) q('.rsWord').src = word + '.webp';
    const ud = r.udBest || 0; q('.rsUdL').style.display = ud ? '' : 'none'; q('.rsUdN').style.display = ud ? '' : 'none';
    q('.rsUdN').innerHTML = ud ? Fx.num(ud, 'gd', 6.6) : ''; q('.rsBonN').innerHTML = Fx.num(r.bonus, 'rd', 6.8);
    q('.rsBest').style.display = r.best ? 'block' : 'none';
    const tn = q('.rsTotN'); tn.innerHTML = Fx.num(0, 'rd', 11.4);
    el.querySelectorAll(':scope > img, :scope > .n, .rsBest').forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.opacity = 0; });
    document.body.classList.add('inResult'); el.style.display = 'block';
    el.animate([{ opacity: 0, filter: 'brightness(0)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 450, fill: 'forwards' });
    LySound.result();
    const timers = [];
    const at = (ms, f) => timers.push(setTimeout(f, ms));
    const show = (x) => { x.style.opacity = 1; };
    at(250, () => { const l = q('.rsLogo'); show(l); l.animate([{ transform: 'scale(1.6)', opacity: 0, filter: 'brightness(2.5)' }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.2,1)' }); LySound.slash(); });
    at(520, () => { const l = q('.rsLeft'); show(l); l.animate([{ transform: 'translateX(-60%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 320 }); });
    at(700, () => {                                                   // TOTAL：カウントアップ
      [q('.rsTotL'), tn].forEach(show); const t0 = performance.now(), D = 900;
      const tick = () => { const k = Math.min(1, (performance.now() - t0) / D); tn.innerHTML = Fx.num(Math.round(r.total * (1 - Math.pow(1 - k, 3))), 'rd', 11.4); if (k < 1 && el.style.display !== 'none') requestAnimationFrame(tick); else { Fx.impact({ px: 6 }); LySound.coin(8); } };
      requestAnimationFrame(tick);
    });
    at(1100, () => { [q('.rsUdL'), q('.rsUdN'), q('.rsBonL'), q('.rsBonN')].forEach(x => { show(x); x.animate([{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300 }); }); });
    at(1750, () => { if (!word) return; const w = q('.rsWord'); show(w); w.animate([{ transform: 'scale(1.8) rotate(-6deg)', opacity: 0, filter: 'brightness(2.5)' }, { transform: 'scale(1) rotate(0)', opacity: 1, filter: 'brightness(1)' }], { duration: 480, easing: 'cubic-bezier(.2,1.3,.4,1)' }); LySound.kira(); if (r.total >= 30000) { lamp('rainbow', 1600); Fx.vibe([80, 40, 140]); } });
    at(2050, () => { const b = q('.rsBand'); show(b); b.animate([{ transform: 'translateX(-50%) scale(1.3)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' }); b.classList.add('shine');
      if (r.best) { const bs = q('.rsBest'); show(bs); bs.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300 }); } });
    const close = () => {
      if (resultClose !== close) return; resultClose = null; timers.forEach(clearTimeout); setControls();
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
      a.onfinish = () => { el.style.display = 'none'; a.cancel(); document.body.classList.remove('inResult'); res(); };
    };
    resultClose = close; setControls();
    if (autoMs) setTimeout(close, autoMs);
    else if (testMode && autoPush) setTimeout(close, 2600);
  });
}
function showResult(r) { return lcdResult(r); }

// =========================================================================
// 操作（リゼロと同じ：下のドックは常に表示）
// =========================================================================
function setControls() {
  const busy = phase === 'PRESENT' || phase === 'RPRESENT';
  $('normalControls').style.display = phase === 'NORMAL' ? 'grid' : 'none';
  $('rushControls').style.display = phase === 'RUSH' ? 'grid' : 'none';
  const bn = $('busyNotice'); bn.style.display = busy ? 'flex' : 'none';
  bn.classList.toggle('push', !!pushResolve || !!resultClose); bn.textContent = pushResolve ? '👆 右のボタンを押せ!!' : resultClose ? '👆 液晶をタップで通常時へ' : '🔥 演出中…液晶にご注目ください！ 🔥';
  $('bAutoSb').textContent = autoMode === 'SAKIBARE' ? '⏹ 停止' : '🔥 先バレ'; $('bAutoSb').classList.toggle('on', autoMode === 'SAKIBARE');
  $('bAutoHit').textContent = autoMode === 'HIT' ? '⏹ 停止' : '⚡ 当りオート'; $('bAutoHit').classList.toggle('on', autoMode === 'HIT');
  $('bRushAuto').textContent = autoMode === 'RUSH' ? '⏹ 停止' : '⚡ RUSHオート'; $('bRushAuto').classList.toggle('on', autoMode === 'RUSH');
}
function stopAuto() { clearInterval(autoTimer); autoTimer = null; autoMode = null; setControls(); }
// 先バレオート：先バレか当たりで止まって見せる（先バレのハズレの後はオートを続ける）
// 当りオート：当たりだけで止まる（途中の先バレはログに残してスキップ）
function startAuto(mode) {
  if (phase !== 'NORMAL') return;
  stopAuto(); autoMode = mode; setControls(); spinVisual(true); lcdStatus(`${fmt(G.cur)} 回転`, mode === 'HIT' ? '高速オート中' : '高速回転中');
  autoTimer = setInterval(() => {
    if (phase !== 'NORMAL') return;
    const n = mode === 'HIT' ? 14 : 5;
    for (let i = 0; i < n; i++) {
      const res = drawSpin();
      if (res.h || (res.sb && mode === 'SAKIBARE')) {
        clearInterval(autoTimer); autoTimer = null; spinVisual(false);
        if (res.h) autoMode = null;
        present(res).then(() => { if (autoMode === mode && phase === 'NORMAL') startAuto(mode); });
        return;
      }
      if (res.sb && mode === 'HIT') { R.add('sb'); R.pushLog(`${fmt(G.cur)}回転　先バレ（当りオート中スキップ）`); }
    }
    randomMiss(); $('stTitle').textContent = `${fmt(G.cur)} 回転`;
  }, 36);
}
function startRushAuto() {
  if (phase !== 'RUSH') return;
  clearInterval(autoTimer); autoMode = 'RUSH'; setControls(); spinVisual(true);
  autoTimer = setInterval(() => { if (phase !== 'RUSH') return; const ev = rushStep(); if (ev !== 'MISS') { spinVisual(false); rushEvent(ev); } else randomMiss(); }, 80);
}
function rushSkip() {
  if (phase !== 'RUSH') return; stopAuto();
  let ev = 'MISS', guard = 0; while ((ev === 'MISS' || ev === 'NOTICE' || ev === 'GASE') && guard++ < 3000) ev = rushStep();
  drawHolds();
  rushEvent(ev);
}
async function oneSpin() {
  if (phase !== 'NORMAL') return; stopAuto();
  const res = drawSpin();
  if (res.h || res.sb) { await present(res); return; }
  spinVisual(true); await sleep(110); spinVisual(false); randomMiss(); lcdStatus(`${fmt(G.cur)} 回転`, '通常変動中');
}
async function rushOne() { if (phase !== 'RUSH') return; stopAuto(); spinVisual(true); await sleep(120); spinVisual(false); rushEvent(rushStep()); }
// 長押しハンドル（単押し＝1回転、押し続けると連続で回る）
function stopHold(lock) { holding = false; clearTimeout(holdTimer); clearInterval(holdTimer); holdTimer = null; if (lock) holdLock = true; document.querySelectorAll('.bHandle').forEach(b => b.classList.remove('active')); if (phase === 'NORMAL' && !autoMode) spinVisual(false); }
function holdTick() {
  if (!holding) return;
  if (phase === 'NORMAL') {
    const res = drawSpin();
    if (res.h || res.sb) { stopHold(true); present(res); return; }
    spinVisual(true); randomMiss(); $('stTitle').textContent = `${fmt(G.cur)} 回転`; $('stSub').textContent = '連続回転中';
  } else if (phase === 'RUSH') {
    const ev = rushStep(); if (ev !== 'MISS') { stopHold(true); rushEvent(ev); return; } spinVisual(true); randomMiss();
  } else stopHold(true);
}
function pressStart() {
  LySound.unlock();
  if (pushResolve) { pushResolve(); holdLock = true; return; }
  if (resultClose && !document.querySelector('.modal.open')) { resultClose(); holdLock = true; return; }
  if (modalOpen() || holdLock) return;
  if (phase !== 'NORMAL' && phase !== 'RUSH') return;
  stopAuto(); holding = true; document.querySelectorAll('.bHandle').forEach(b => b.classList.add('active'));
  if (phase === 'NORMAL') oneSpin(); else rushOne();
  holdTimer = setTimeout(() => { if (holding) holdTimer = setInterval(holdTick, 60); }, 260);
}
function pressEnd() { holdLock = false; if (holding) stopHold(false); }
const modalOpen = () => !!document.querySelector('.modal.open') || $('result').style.display === 'flex';
document.querySelectorAll('.bHandle').forEach(hb => {
  hb.addEventListener('pointerdown', (e) => { e.preventDefault(); pressStart(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => hb.addEventListener(ev, pressEnd));
  hb.addEventListener('contextmenu', (e) => e.preventDefault());
});
$('bAutoSb').addEventListener('click', () => { LySound.unlock(); if (autoMode === 'SAKIBARE') { stopAuto(); spinVisual(false); randomMiss(); return; } startAuto('SAKIBARE'); });
$('bAutoHit').addEventListener('click', () => { LySound.unlock(); if (autoMode === 'HIT') { stopAuto(); spinVisual(false); randomMiss(); return; } startAuto('HIT'); });
$('bRushAuto').addEventListener('click', () => { if (autoMode === 'RUSH') { stopAuto(); spinVisual(false); return; } startRushAuto(); });
$('bRushSkip').addEventListener('click', () => rushSkip());
// 液晶のどこをタップしても PUSH を押せる（液晶のボタンにもタッチが効く）
$('lcdFrame').addEventListener('pointerdown', (e) => { if (resultClose && !pushResolve) { e.preventDefault(); LySound.unlock(); resultClose(); holdLock = true; return; } if (!pushResolve) return; e.preventDefault(); LySound.unlock(); pushResolve(); holdLock = false; });
function lampCheck() { if (phase === 'RUSH' && RS.lampReady && !pushResolve) { setLampReady(false); lamp(S.pickLamp(RS.mode, rnd), 1600); return true; } return false; }
// ly1.7：ボタンを押した感覚（触ると沈む・ごく短い振動）
function pressFx(el) {
  let t0 = 0;
  const down = () => { t0 = performance.now(); el.classList.add('pressed'); Fx.vibe(8); };
  const up = () => { const d = Math.max(0, 90 - (performance.now() - t0)); setTimeout(() => el.classList.remove('pressed'), d); };
  el.addEventListener('pointerdown', down); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, up));
}
document.querySelectorAll('#dock .dg button').forEach(pressFx); pressFx($('btnWrap'));
$('lcdFrame').addEventListener('pointerdown', () => { if (pushResolve) Fx.vibe(8); });
$('btnWrap').addEventListener('click', () => { LySound.unlock(); if (pushResolve) { pushResolve(); return; } if (resultClose) { resultClose(); return; } lampCheck(); });
// ly3.1：左上の「‹ 🏠」。ホールにつながっている時は Hall.init が KA.leave につなぐ
$('bResetPlay').onclick = () => { location.href = '/'; };
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.code !== 'Space') return;
  e.preventDefault(); if (e.repeat) return; pressStart();
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') pressEnd(); });
window.addEventListener('blur', pressEnd);
document.addEventListener('pointerdown', () => LySound.unlock(), { once: true });

// =========================================================================
// 📊 台データ（履歴／直近／マイデータ／称号）
// =========================================================================
const DataView = (() => {
  let tab = 'hist', per = 'day', group = 'unit'; const last = { unit: 'hist', my: 'my' };   // ly2.5：台データ（unit）とマイデータ（my）
  const hm = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function recent() {
    const rs = R.data.rushes.slice(0, 30), lg = R.data.log;
    // ly2.5：内訳は色つきの札（750＝灰・3000＝金・UD＝虹）。種類と時刻は上の行の右に、切れないように
    const chips = (h) => (String(h || '').match(/UD [\d,]+|[\d,]+/g) || []).map(x => `<i class="rc ${/^UD/.test(x) ? 'ud' : +x.replace(/,/g, '') >= 3000 ? 'g' : ''}">${esc(x)}</i>`).join('');
    return `<div class="h4">RUSH履歴（直近30回）</div><div class="list rlist">${rs.length ? rs.map(r => `<div><div class="rt"><span><b class="num">${fmt(r.total)}</b>個　${r.bonus}連${r.ud ? `・<span class="udt">UD ${fmt(r.ud)}</span>` : ''}</span><span class="sub"><em class="rk">${esc(KIND[r.k] || '')}</em> ${hm(r.t)}</span></div>${r.hist ? `<div class="rcs">${chips(r.hist)}</div>` : ''}</div>`).join('') : '<div class="empty">まだRUSHの記録がありません</div>'}</div>
      <div class="h4">ログ</div><div class="list">${lg.length ? lg.map(x => `<div><span class="${esc(x.cls || '')}">${esc(x.txt)}</span><span class="sub">${hm(x.t)}</span></div>`).join('') : '<div class="empty">まだ記録がありません</div>'}</div>`;
  }
  // ly2.0：マイデータとランキングは records.js（LyRecords.mountMy・mountRank。ホールのチャットが管理）
  function ttl() {
    const best = R.data.life.all.maxTotal;
    const rows = TITLES.map(([n, name]) => { const got = best >= n && (n > 0 || R.data.life.all.rushes > 0); return `<div class="ttlRow ${got ? '' : 'lock'}"><span class="badge">${got ? esc(name) : '？？？'}</span><span class="cond">RUSHのTOTAL ${fmt(n)}以上${got ? '　✔' : ''}</span></div>`; }).join('');
    return `<p class="small" style="margin-top:0">RUSH 1回のTOTALで決まる称号です。いちばん良かったRUSH：<b class="num" style="color:#ffd54a">${fmt(best)}</b></p><div class="list">${rows}</div>`;
  }
  function render() {
    $('dataTitle').textContent = group === 'my' ? '💰 マイデータ' : '📊 台データ';
    // ly2.6：台データのいちばん上に「今日のこの台」（この端末で今日打った分。テスト中は出さない）
    //   ly2.7：ホールの台なら、その台番号の分だけ（台ごとに回転率が違うため）。ホールなしで開いた時はリコリコ全体
    if (group === 'unit' && !R.test) { const no = window.KA && KA.unit, d = (no && R.unitDay(no)) || R.today();
      $('unitBar').innerHTML = `<div class="ubH">🎰 今日の${no ? ` ${no}番台` : 'リコリコ'}（あなたが打った分）</div><div><i>総回転</i><b class="num">${fmt(d.spins || 0)}</b></div><div><i>大当たり</i><b class="num">${fmt(d.hits || 0)}</b><small>回</small></div><div><i>今のハマり</i><b class="num">${fmt(G.cur || 0)}</b></div>`; }
    else $('unitBar').innerHTML = '';
    document.querySelectorAll('#dataTabs button').forEach(b => { b.classList.toggle('gHide', (b.dataset.g || 'unit') !== group); b.classList.toggle('on', b.dataset.tab === tab); });
    if (tab === 'hall' && window.KA && KA.unit) { $('dataBody').innerHTML = '<div id="kaPane"></div>'; KA.mountHallPane($('kaPane')); return; }   // ly1.8
    if (tab === 'my') { R.mountMy($('dataBody')); return; }
    if (tab === 'rank') { R.mountRank($('dataBody')); return; }
    $('dataBody').innerHTML = tab === 'hist' ? `<div class="list">${histRows(R.data.hist.slice(0, 100))}</div>` : tab === 'recent' ? recent() : ttl();
  }
  $('dataTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = last[group] = b.dataset.tab; LySound.cursor(); render(); });
  $('dataBody').addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (!b) return; per = b.dataset.per; render(); });
  function open(g) { group = g; tab = last[g]; render(); }
  return { render, open };
})();

function openModal(id) { $(id).classList.add('open'); pressEnd(); }
function closeModal(el) { el.classList.remove('open'); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(m); }));
$('bHow').addEventListener('click', () => openModal('mHow'));   // ly1.6：遊び方
$('bData').addEventListener('click', () => { DataView.open('unit'); openModal('mData'); });
$('bMy').addEventListener('click', () => { DataView.open('my'); openModal('mData'); });
$('bSet').addEventListener('click', () => { paintSettings(); openModal('mSet'); });

// =========================================================================
// ⚙️ 設定
// =========================================================================
const SB_NOTE = { mix: 'いろいろなキャラが出ます（おすすめ）。クルミは当たり＋RUSH、千束&たきなは当たり', none: '先バレなし', chisato: '変動開始時に告知。信頼度 約40%（虹は大当り＋RUSH）', takina: '信頼度 約25%。当たればRUSH', mizuki: '信頼度 約15%。段階が上がるほど熱い', kurumi: 'RUSHになる当たりだけを派手に告知', robota: '信頼度 約15%。この変動の秒数を告知', majima: '信頼度 約40%。チャンスアップが出れば…', ct: '何かしらの大当りを告知' };
function buildSbSel() {
  const s = $('sbSel'); s.innerHTML = '';
  const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
  add('mix', 'ミックス（おすすめ）'); add('none', 'なし');
  Object.entries(S.SB).forEach(([k, c]) => { if (!c.hidden || R.data.set.secret) add(k, c.name + (c.hidden ? '（シークレット）' : '')); });
  if (!s.querySelector(`option[value="${R.data.set.sb}"]`)) R.data.set.sb = 'mix';
  s.value = R.data.set.sb; $('sbNote').textContent = SB_NOTE[R.data.set.sb] || '';
}
$('sbSel').addEventListener('change', () => { R.data.set.sb = $('sbSel').value; R.flush(); $('sbNote').textContent = SB_NOTE[R.data.set.sb] || ''; });
(() => {   // 隠し：「先バレキャラ」の見出しを10秒長押しで、真島・千束&たきなが選べる（実機の隠しコマンドと同じ）
  let t = null; const h = $('sbHead');
  h.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(() => { if (!R.data.set.secret) { R.data.set.secret = true; R.flush(); buildSbSel(); LySound.lamp('rainbow'); toast('シークレットキャラが選べるようになりました', 3000); } }, 10000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h.addEventListener(ev, () => clearTimeout(t)));
})();
function paintSettings() {
  buildSbSel();
  $('bMute').textContent = LySound.muted ? '🔇 全音：OFF（消音中）' : '🔊 全音：ON';
  $('slVol').value = Math.round(LySound.volume * 100); $('vVol').textContent = Math.round(LySound.volume * 100) + '%';
  [['seVol', 'slSe', 'vSe'], ['jgVol', 'slJg', 'vJg']].forEach(([k, sl, v]) => { const x = Math.round(LySound[k] * 100); $(sl).value = x; $(v).textContent = x + '%'; });   // ly2.5
  const g = AudioEQ.get(), f = (v) => (v > 0 ? '+' : '') + v + 'dB';
  [['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => { $(s).value = g[k]; $(v).textContent = f(g[k]); });
  $('bAutoBtn').textContent = autoBtnOn() ? '🤖 自動ボタン：ON' : '🤖 自動ボタン：OFF'; $('bAutoBtn').classList.toggle('on', autoBtnOn());
  $('bAutoPush').textContent = autoPush ? 'PUSH自動：ON' : 'PUSH自動：OFF'; $('bAutoPush').classList.toggle('on', autoPush);
  paintTestBox();
}
// 音量・イコライザーは −／＋ ボタン（スクロール中に指が触れて変わらないように）
['slVol', 'slSe', 'slJg', 'eqLow', 'eqMid', 'eqHigh'].forEach(id => {
  const r = $(id); r.style.display = 'none';
  const mk = (txt, d) => { const b = document.createElement('button'); b.className = 'btn step'; b.textContent = txt; b.type = 'button';
    b.addEventListener('click', () => { const st = +r.step || 1, v = Math.max(+r.min, Math.min(+r.max, +r.value + d * st)); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); });
    return b; };
  r.parentNode.insertBefore(mk('−', -1), r); r.parentNode.appendChild(mk('＋', 1));
});
$('bMute').addEventListener('click', () => { LySound.toggleMute(); paintSettings(); });
$('slVol').addEventListener('input', () => { LySound.setVolume($('slVol').value / 100); $('vVol').textContent = $('slVol').value + '%'; });
$('slVol').addEventListener('change', () => LySound.coin(4));
// ly2.5：音の詳細（効果音・演出音の割合、イコライザー）
$('bSndMore').addEventListener('click', () => { const o = $('sndMore').style.display === 'none'; $('sndMore').style.display = o ? 'block' : 'none'; $('bSndMore').textContent = o ? '🎚 音の詳細 ▲' : '🎚 音の詳細 ▼'; });
$('slSe').addEventListener('input', () => { LySound.setPart('se', $('slSe').value / 100); $('vSe').textContent = $('slSe').value + '%'; });
$('slSe').addEventListener('change', () => LySound.coin(4));
$('slJg').addEventListener('input', () => { LySound.setPart('jg', $('slJg').value / 100); $('vJg').textContent = $('slJg').value + '%'; });
$('slJg').addEventListener('change', () => LySound.jingle('chisato'));
[['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => $(s).addEventListener('input', () => { AudioEQ.set(k, +$(s).value); const x = +$(s).value; $(v).textContent = (x > 0 ? '+' : '') + x + 'dB'; }));
$('bSndReset').addEventListener('click', () => { ['low', 'mid', 'high'].forEach(k => AudioEQ.set(k, 0)); LySound.setVolume(0.8); LySound.setPart('se', 1); LySound.setPart('jg', 1); paintSettings(); LySound.hit(); });
$('bExport').addEventListener('click', () => {
  const txt = R.exportText(), d = R.dayOf().replace(/-/g, '');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = `lycoreco-records-${d}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('記録ファイルを書き出しました');
});
$('bImport').addEventListener('click', () => { if (phase !== 'NORMAL' || testMode) { toast('通常時の待機中（テスト以外）で読み込めます'); return; } $('fileIn').value = ''; $('fileIn').click(); });
$('fileIn').addEventListener('change', async () => {
  const f = $('fileIn').files[0]; if (!f) return;
  if (!confirm('今の記録を、このファイルの中身に置き換えます。よろしいですか？')) return;
  const r = R.importText(await f.text()); toast(r.msg, 3000);
  if (r.ok) { G = R.data.g; hallCall('reattach'); drawAll(); }
});
$('bReset').addEventListener('click', () => {
  if (phase !== 'NORMAL' || testMode) { toast('通常時の待機中（テスト以外）で消せます'); return; }
  const b = $('bReset'); if (b.dataset.armed) { R.resetAll().then(() => location.reload()); return; }
  b.dataset.armed = '1'; b.textContent = 'もう一度押すと全部消えます'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'データを消す'; }, 3000);
});

// ---- 🧪 演出を見る：押すとその演出がすぐ始まる（テスト中は記録しない）----
function setTest(on) {
  if (on === testMode) return true;
  if (phase !== 'NORMAL' && on) { toast('通常時の待機中だけテストを始められます'); return false; }
  if (!on && phase !== 'NORMAL') { toast('RUSHや演出が終わってから戻せます'); return false; }
  stopAuto(); testMode = on; R.setTest(on);
  if (on) G = JSON.parse(JSON.stringify(R.data.g));
  else { G = R.data.g; Object.assign(TF, { next: null, sb: undefined, stHit: false, st1: false, route: null, reveal: false, pre: null, hold: null, promo: null, wal2: false, sss: false, udTotsu: false, udDbl: false }); autoPush = false; }
  document.body.classList.toggle('testing', on);
  paintSettings(); drawAll(); toast(on ? '🧪 テスト中：記録しません' : 'テストを終わりました（元の状態に戻しました）');
  return true;
}
$('bTest').addEventListener('click', () => setTest(false));
$('bAutoPush').addEventListener('click', () => { autoPush = !autoPush; paintSettings(); });
$('bAutoBtn').addEventListener('click', () => { try { localStorage.setItem('dayan:autoBtn', autoBtnOn() ? '0' : '1'); } catch (e) {} paintSettings(); });
// テスト用：初当たりの演出を飛ばして、すぐRUSHに入る
async function enterTestRush() {
  rushGainSum = 0; firstGap = G.cur;
  rush(0, { k: 'FIRST', startMode: 'A', rush: true }, true).then(() => {
    phase = 'NORMAL'; Yaku.reset(); setBg('bg_normal'); lcdStatus('STANDBY', 'テスト中'); setControls(); drawStatus();
  });
  for (let i = 0; i < 50 && phase !== 'RUSH'; i++) await wait(60);
  await wait(200);
}
// =========================================================================
// 🧪 演出を見る（ly1.3：タブ分け・見たら ✓・タブを全部順番に再生・いつ押しても予約で動く）
// =========================================================================
const UDr = (loops = 1, route = 'direct') => ({ kind: 'UD', six: true, route, loops });
const B3 = (route3 = 'plain') => ({ kind: 'B3000', six: false, route3 });
const A7 = (route = 'plain') => ({ kind: 'A', route });
const TT = [
  { id: 'nm', name: '通常時', items: [
    ['先バレ 千束', { n: { k: 'MISS' }, sb: 'chisato' }], ['先バレ 千束（虹）', { n: { k: 'FIRST', startMode: 'B' }, sb: 'chisato_rb' }], ['先バレ たきな', { n: { k: 'LYCORIS', ok: true }, sb: 'takina' }],
    ['RUSHチャレンジ失敗→アローハ', { n: { k: 'LYCORIS', ok: true }, aloha: true }], ['ミズキ 緑', { n: { k: 'MISS' }, sb: 'mizuki_1' }], ['ミズキ 金', { n: { k: 'LYCORIS', ok: false }, sb: 'mizuki_2' }], ['ミズキ 虹', { n: { k: 'LYCORIS', ok: true }, sb: 'mizuki_4' }],
    ['クルミ', { n: { k: 'LYCORIS', ok: true }, sb: 'kurumi' }], ['ロボ太', { n: { k: 'MISS' }, sb: 'robota' }], ['真島SU', { n: { k: 'LYCORIS', ok: true }, sb: 'majima_su' }],
    ['千束&たきな（虹）', { n: { k: 'FIRST', startMode: 'B' }, sb: 'ct_rb' }], ['7テンパイ', { n: { k: 'FIRST', startMode: 'B' } }], ['真島強襲ZONE', { n: { k: 'FIRST', startMode: 'B' }, npre: 'zone' }],
    ['バランス予告', { n: { k: 'LYCORIS', ok: true }, npre: 'balance' }], ['画面破り予告', { n: { k: 'FIRST', startMode: 'B' }, npre: 'break' }], ['デイリーダイアリー保留', { n: { k: 'LYCORIS', ok: true }, hold: 'daily' }],
    ['赤保留', { n: { k: 'FIRST', startMode: 'A' }, hold: 'red' }], ['金保留', { n: { k: 'FIRST', startMode: 'A' }, hold: 'gold' }], ['パフェ保留', { n: { k: 'FIRST', startMode: 'A' }, hold: 'parfait' }],
    ['エピソード（さかな→チンアナゴ）', { n: { k: 'LYCORIS', ok: true }, ep: true }],
    ['目のアップ', { n: { k: 'LYCORIS', ok: true }, npre: 'eyes' }], ['4人集合', { n: { k: 'LYCORIS', ok: true }, npre: 'four' }], ['ネオン（リーチ）', { n: { k: 'FIRST', startMode: 'A' }, neon: true }],
    ['PUSHウーマン', { n: { k: 'LYCORIS', ok: true }, fin: 'pw' }], ['稲妻', { n: { k: 'LYCORIS', ok: true }, fin: 'light' }], ['おめでとうスマホ', { n: { k: 'LYCORIS', ok: true }, omd: true }],
    ['Premium', { n: { k: 'PREMIUM', startMode: 'B' } }], ['First（7揃い）', { n: { k: 'FIRST', startMode: 'B' } }], ['チャレンジ成功', { n: { k: 'LYCORIS', ok: true, startMode: 'A' } }], ['チャレンジ失敗', { n: { k: 'LYCORIS', ok: false } }],
  ] },
  { id: 'ch', name: 'チンアナゴ', items: [
    ['昇格（いきなり光る）', { n: { k: 'CHIN', up: true }, chin: 'eel' }], ['昇格（光る魚）', { n: { k: 'CHIN', up: true }, chin: 'fish' }], ['昇格（同じ魚しかいない）', { n: { k: 'CHIN', up: true }, chin: 'same' }], ['昇格（横顔）', { n: { k: 'CHIN', up: true }, chin: 'profile' }], ['昇格せず', { n: { k: 'CHIN', up: false } }],
  ] },
  { id: 'rh', name: 'RUSH当たり', items: [
    ['750', { r: A7() }], ['3000（役物の上に3000）', { r: B3() }], ['S揃い', { r: B3(), x: { sss: true } }], ['6が揃う', { r: B3(), x: { num6: true } }],
    ['偶数→7に昇格', { r: B3(), x: { upNum: 7 } }], ['偶数→Sに昇格', { r: B3(), x: { upNum: 'S' } }], ['エピソード（RUSH）', { r: B3(), x: { ep: true } }],
    ['キラキラ千束', { r: B3(), x: { ex: true } }], ['カウントダウン', { r: B3(), x: { pre: 'cd' } }], ['たきな突き破り', { r: UDr(1), x: { pre: 'break' } }], ['図柄ロック', { r: A7(), x: { pre: 'lock' } }],
    ['ST違和感', { r: B3(), x: { pre: 'iwakan' } }], ['ルーレット V', { r: A7(), x: { pre: 'roulette', rou: 'V' } }], ['ルーレット W', { r: B3(), x: { pre: 'roulette', rou: 'W' } }], ['ルーレット 外れ', { gaseRou: true }],
    ['スマホ先読み', { inj: { phone: true }, r: B3('six_ng') }], ['金保留', { inj: { show: 'gold', col: 'gold' }, r: B3() }], ['保留変化（赤）', { r: B3('judge_ng'), x: { hold: 'red' } }], ['ギンちゃん保留', { inj: { show: 'gin', col: 'gin' }, r: UDr(2) }],
    ['750→3000昇格', { r: B3(), x: { promo: '3000' } }], ['750→UD昇格', { r: UDr(1), x: { promo: 'ud' } }], ['ウォールナット 金（外れ）', { r: A7('walnut_ng'), x: { walTier: 'gold' } }], ['ウォールナット 緑（外れ）', { r: A7('walnut_ng'), x: { walTier: 'green' } }], ['ウォールナット 金→UD', { r: UDr(0, 'walnut'), x: { walTier: 'gold' } }],
    ['ウォールナット 緑→UD', { r: UDr(0, 'walnut'), x: { walTier: 'green' } }], ['ウォールナット 虹→UD', { r: UDr(0, 'walnut'), x: { walTier: 'rb' } }], ['最終回転（LAST）', { last: true }], ['最終回転で当たり（LAST→当たり）', { lastHit: B3() }],
  ] },
  { id: 'ju', name: '3000→UD', items: [
    ['3000（そのまま）', { r: B3() }], ['煽り→3000', { r: B3('six_ng') }], ['煽り→UD', { r: UDr(1, 'six_ok') }], ['煽り 6000or6000', { r: UDr(0, 'six_ok'), x: { both6: true } }],
    ['JUDGE→3000', { r: B3('judge_ng') }], ['JUDGE→UD', { r: UDr(1, 'judge_ok') }], ['JUDGE 6000or6000', { r: Object.assign(UDr(0, 'judge_ok'), { j66: true }) }], ['いきなりUD', { r: UDr(0) }], ['フリーズ→UD', { r: UDr(1, 'freeze') }],
  ] },
  { id: 'ud', name: 'UD中', items: [
    ['違和感（役物落下）', { r: UDr(1), x: { iwa: true } }], ['ボタン（金の銃弾）', { r: UDr(1), x: { btn: true } }], ['うわのせ（入賞の瞬間）', { r: UDr(1), x: { totsu: true, early: true } }], ['うわのせ（カウント中）', { r: UDr(1), x: { totsu: true } }],
    ['最初のラウンドで上乗せ予告', { r: UDr(1), x: { udPre: true, iwa: true } }], ['ラウンド中JUDGE（＋3000）', { r: UDr(1), x: { judge: true } }], ['ラウンド中JUDGE（＋6000）', { r: UDr(2), x: { judge: true, j6: true } }], ['2回上乗せ', { r: UDr(2) }],
    ...[['dango', '団子1個'], ['rbnum', '虹の数字'], ['silent', '無音＋停止'], ['lampoff', 'ランプ消灯'], ['walnut', 'ウォールナット虹'], ['smallbtn', '小さいボタン'], ['mini', 'ミニキャラ'], ['chira', '3000チラ見せ'], ['voice', 'カウント音'], ['air', 'エアー告知']]
      .map(([k, l]) => ['示唆：' + l, { r: UDr(1), x: { iwa: true, hint: k } }]),
  ] },
  { id: 'lt', name: '潜伏・復活', items: [
    ['3000に見せる→発覚3000', { lat: UDr(0, 'latent') }], ['3000に見せる→発覚6000', { lat: UDr(2, 'latent') }], ['UDのあと潜伏（1回）', { lat: UDr(1), x: { lat2: true } }], ['UDのあと潜伏（多め）', { lat: UDr(3), x: { lat2: true } }],
    ['実は当たり（リザルト）', { r: B3(), x: { revive: 'result' } }], ['ガセ→実は当たり', { r: B3(), x: { revive: 'gase', rv: 'jitsu' } }], ['ガセ→バランスが悪い', { r: B3('judge_ng'), x: { revive: 'gase', rv: 'balance' } }],
  ] },
  { id: 'ot', name: 'その他', items: [
    ['リザルト 1万未満', { tool: 'result', t: 2400 }], ['リザルト 1万〜', { tool: 'result', t: 14250 }], ['リザルト 2万〜', { tool: 'result', t: 23400 }], ['リザルト 3万〜', { tool: 'result', t: 36750 }], ['リザルト 5万〜', { tool: 'result', t: 52545 }], ['ランプ 青', { tool: 'lamp', c: 'blue' }], ['ランプ 緑', { tool: 'lamp', c: 'green' }], ['ランプ 赤', { tool: 'lamp', c: 'red' }], ['ランプ 虹', { tool: 'lamp', c: 'rainbow' }], ['役物落下', { tool: 'yaku' }],
  ] },
];
let testTab = 'nm', testQ = [], testRunning = false, playAll = null;
const SEEN_K = 'lycoreco:testSeen';
let testSeen = new Set(); try { testSeen = new Set(JSON.parse(localStorage.getItem(SEEN_K) || '[]')); } catch (e) {}
const saveSeen = () => { try { localStorage.setItem(SEEN_K, JSON.stringify([...testSeen])); } catch (e) {} };
const isIdle = () => (phase === 'NORMAL' || phase === 'RUSH') && !document.body.classList.contains('fxbusy');
async function waitIdle(max = 240000) { const t0 = performance.now(); while (!isIdle()) { if (performance.now() - t0 > max) return false; await wait(120); } return true; }
async function waitBusy(max = 4000) { const t0 = performance.now(); while (isIdle()) { if (performance.now() - t0 > max) return false; await wait(60); } return true; }
async function ensureNormalTest() {
  if (phase === 'RUSH') {
    if (!testMode) return false;
    RS.latent = null; TF.quietEnd = true; stopAuto(); phase = 'RPRESENT'; setControls(); await rushEnd(); await wait(200); await waitIdle();
  }
  if (!testMode && !setTest(true)) return false;
  return phase === 'NORMAL';
}
async function ensureRushTest() {
  if (phase === 'NORMAL') { if (!testMode && !setTest(true)) return false; await enterTestRush(); }
  if (phase !== 'RUSH' || !testMode) return false;
  if (RS.latent) { RS.latent = null; RS.q = []; fillQ(); drawHolds(); }
  return true;
}
function setRushFlags(r, x = {}) {
  Object.assign(TF, { pre: x.pre || null, hold: x.hold || null, promo: x.promo || null, wal2: !!x.wal2, sss: !!x.sss, udTotsu: !!x.totsu, udBtn: !!x.btn, udJudge: !!x.judge, udEarly: !!x.early, udIwa: !!x.iwa,
    udHint: x.hint || null, udJ6: !!x.j6, udPre: !!x.udPre, ep: !!x.ep, upNum: x.upNum || null, both6: !!x.both6, walTier: x.walTier || null, revive: x.revive || null, rvKind: x.rv || null, lat2: !!x.lat2, num6: !!x.num6, exChisato: !!x.ex, rouKind: x.rou || null });
  TF.route = Object.assign({}, r);
}
async function spinUntilHit(max = 8) { const b0 = RS.bonus; for (let i = 0; i < max && RS.bonus === b0 && phase === 'RUSH'; i++) { rushOne(); await wait(200); await waitIdle(); } }
async function execTest(item) {
  const [label, sp] = item; closeModal($('mSet'));
  if (!testMode && phase === 'RUSH') { toast('本番のRUSH中です。終わったらテストが始まります', 2600); while (phase !== 'NORMAL') await wait(500); }
  await waitIdle();
  if (sp.tool === 'lamp') { lamp(sp.c, 1600); await wait(1700); return '—'; }
  if (sp.tool === 'result') { if (phase === 'NORMAL') { phase = 'RPRESENT'; setControls(); await lcdResult({ total: sp.t || 52545, bonus: Math.max(1, Math.round((sp.t || 52545) / 3000)), udBest: (sp.t || 52545) >= 10000 ? 9000 : 0, best: (sp.t || 52545) >= 50000 }); phase = 'NORMAL'; setControls(); } return '—'; }
  if (sp.tool === 'yaku') { if (phase === 'NORMAL') { await Yaku.drop(false); await wait(800); Yaku.reset(); } return '—'; }
  if (sp.n) {
    if (!(await ensureNormalTest())) return null;
    TF.next = Object.assign({}, sp.n); TF.sb = sp.sb || 'none'; TF.npre = sp.npre || null; TF.hold = sp.hold || null; TF.chinPres = sp.chin || null; TF.ep = !!sp.ep; TF.neon = !!sp.neon; TF.fin = sp.fin || null; TF.omd = !!sp.omd; TF.aloha = !!sp.aloha;
    const g0 = RS.total; oneSpin(); await waitBusy(); await waitIdle();
    return phase === 'RUSH' ? 'RUSHへ' : (sp.n.k === 'MISS' ? 'ハズレ' : '通常へ');
  }
  if (!(await ensureRushTest())) return null;
  const t0 = RS.total;
  if (sp.last) { RS.st = 1; RS.q = [Object.assign(newEntry(), { hit: false, col: 'white', show: 'white', phone: false })]; drawHolds(); rushOne(); await waitBusy(); await waitIdle(); return 'RUSH終了'; }
  if (sp.lastHit) { setRushFlags(sp.lastHit, {}); RS.st = 1; RS.q = [Object.assign(newEntry(), { hit: true, col: 'white', show: 'white', phone: false })]; drawHolds(); rushOne(); await waitBusy(); await waitIdle(); return '+' + (RS.total - t0); }   // ly3.0
  if (sp.gaseRou) { TF.rouBlue = true; const en = Object.assign(newEntry(), { hit: false, col: 'red', show: 'white', phone: false }); RS.q = [en]; drawHolds(); rushOne(); await waitBusy(); await waitIdle(); return 'ハズレ'; }
  if (sp.inj) {
    TF.route = Object.assign({}, sp.r); const en = Object.assign({ hit: true, col: 'white', show: 'white', phone: false }, sp.inj);
    if (RS.q.length) RS.q[RS.q.length - 1] = en; else RS.q.push(en);
    RS.q.forEach((e, i) => { if (i < RS.q.length - 1) e.hit = false; });
    phase = 'RPRESENT'; setControls(); drawHolds(); await notice(en); phase = 'RUSH'; setControls();
    await spinUntilHit(); return '+' + (RS.total - t0);
  }
  if (sp.lat) {
    setRushFlags(sp.lat, sp.x); TF.stHit = true; rushOne(); await waitBusy(); await waitIdle();
    if (RS.latent) { await wait(900); TF.reveal = true; rushOne(); await waitBusy(); await waitIdle(); }
    return '+' + (RS.total - t0);
  }
  setRushFlags(sp.r, sp.x); TF.stHit = true; rushOne(); await waitBusy(); await waitIdle();
  return '+' + (RS.total - t0);
}
async function pumpTests() {
  if (testRunning) return; testRunning = true;
  try {
    while (testQ.length) {
      const [tab, i] = testQ.shift(); const tb = TT.find(t => t.id === tab), item = tb.items[i];
      if (playAll) paintTestBar(`▶ ${tb.name} ${playAll.n + 1}/${playAll.total}　${item[0]}`);
      let res = null; try { res = await execTest(item); } catch (e) { console.error(e); }
      if (res != null) { testSeen.add(`${tab}:${item[0]}`); saveSeen(); toast(`✓ ${item[0]}　${res}`, 2400); }
      if (playAll) { playAll.n++; await wait(700); }
    }
  } finally { testRunning = false; if (playAll) { autoPush = playAll.ap; playAll = null; paintSettings(); } paintTestBar(null); paintTestBox(); }
}
function queueTest(tab, i) { testQ.push([tab, i]); if (testRunning && !playAll) toast('予約しました（今の演出のあとに始まります）', 1800); pumpTests(); }
function paintTestBar(txt) {
  let b = $('testBar');
  if (!b) { b = document.createElement('div'); b.id = 'testBar'; b.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99;background:rgba(10,12,30,.92);color:#fff;border:1px solid #ffd88a;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:900;display:none;gap:10px;align-items:center;white-space:nowrap;max-width:94vw;overflow:hidden;';
    b.innerHTML = '<span class="t"></span><button class="btn" style="padding:3px 10px;font-size:11px">■ 止める</button>'; document.body.appendChild(b);
    b.querySelector('button').addEventListener('click', () => { testQ = []; toast('いまの演出のあとで止めます', 1800); }); }
  b.style.display = txt ? 'flex' : 'none'; if (txt) b.querySelector('.t').textContent = txt;
}
function paintTestBox() {
  const tabs = TT.map(t => { const n = t.items.filter(it => testSeen.has(`${t.id}:${it[0]}`)).length;
    return `<button class="btn ${t.id === testTab ? 'on' : ''}" data-ttab="${t.id}">${esc(t.name)} <small>${n}/${t.items.length}</small></button>`; }).join('');
  const tb = TT.find(t => t.id === testTab);
  const items = tb.items.map((it, i) => `<button class="btn ${testSeen.has(`${tb.id}:${it[0]}`) ? 'seen' : ''}" data-tt="${tb.id}:${i}">${testSeen.has(`${tb.id}:${it[0]}`) ? '✓ ' : ''}${esc(it[0])}</button>`).join('');
  $('testBox').innerHTML = `<div class="ttabs">${tabs}</div><div class="tg2">${items}</div>
    <div class="btns" style="margin-top:8px"><button class="btn gold" id="bPlayAll">▶ このタブを全部順番に再生</button><button class="btn" id="bSeenReset">✓ をリセット</button></div>`;
}
$('testBox').addEventListener('click', (e) => {
  const tb = e.target.closest('[data-ttab]'); if (tb) { testTab = tb.dataset.ttab; paintTestBox(); return; }
  const it = e.target.closest('[data-tt]'); if (it) { const [tab, i] = it.dataset.tt.split(':'); queueTest(tab, +i); return; }
  if (e.target.closest('#bSeenReset')) { testSeen = new Set(); saveSeen(); paintTestBox(); return; }
  if (e.target.closest('#bPlayAll')) {
    const t = TT.find(x => x.id === testTab); const list = t.items.map((_, i) => i).filter(i => !t.items[i][1].tool);
    playAll = { n: 0, total: list.length, ap: autoPush }; autoPush = true; paintSettings();
    list.forEach(i => testQ.push([t.id, i])); closeModal($('mSet')); pumpTests();
  }
});

// =========================================================================
// 📢 更新情報・新しいバージョンのお知らせ
// =========================================================================
function showUpdate() {
  $('updBody').innerHTML = CHANGELOG.map(c => `<div class="set"><h4>${esc(c.v)}（${esc(c.d)}）</h4><div class="small" style="color:#dfe5ff;font-size:12px">${c.items.map(i => '・' + esc(i)).join('<br>')}</div></div>`).join('');
  openModal('mUpd');
}
$('bUpd').addEventListener('click', () => { closeModal($('mSet')); showUpdate(); });
// 自動で出すのは、大きな更新の時だけ（その行に big: 1 を付ける）。小さい直しは書かなくてよい
try { const k = 'lycoreco:seenVer'; const v = CHANGELOG[0].v; if (CHANGELOG[0].big && localStorage.getItem(k) !== v) { localStorage.setItem(k, v); setTimeout(showUpdate, 900); } } catch (e) {}
(() => {
  const parse = (v) => String(v).replace(/^ly/, '').split('.').map(n => +n || 0);
  const newer = (a, b) => { const x = parse(a), y = parse(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  async function check() {
    if (location.protocol === 'file:') return;
    try { const r = await fetch('index.html?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const m = /<meta name="app-version" content="([^"]+)"/.exec(await r.text()); if (m && newer(m[1], APP_VERSION)) $('newVer').style.display = 'block'; } catch (e) {}
  }
  $('newVer').addEventListener('click', () => location.reload());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 5 * 60 * 1000); setTimeout(check, 20000);
})();

// =========================================================================
// 起動
// =========================================================================
function drawAll() { drawStatus(); Slump.draw(); setControls(); drawHistMini(); drawHolds(); }
$('verPill').textContent = APP_VERSION;
// ly2.2：テスト（演出を見る）は、パスワード 0218 を入れた時だけ出す（このページを開いている間）
$('bTpOk').addEventListener('click', () => { const i = $('tpIn'); if (i.value === '0218') { document.body.classList.add('tunlock'); i.value = ''; toast('🧪 テストを開きました'); } else { i.value = ''; toast('パスワードが違います'); } });
if (!G.pts) Object.assign(G, { spins: G.spins || 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0 });
if (!R.data.set.mixMig) { R.data.set.mixMig = true; if (R.data.set.sb === 'chisato') R.data.set.sb = 'mix'; R.flush(); }   // ly1.4：おすすめをミックスに（1回だけ）
setBg('bg_normal'); Yaku.set('on'); setDigits(7, 3, 7); lcdStatus('STANDBY', '長押しハンドル・オートで開始！'); drawAll();
setTimeout(() => {
  ['logo_spbig', 'rd0', 'rd1', 'rd5', 'rd7', 'dankon_img', 'bg_rb_burst', 'bg_aloha', 'ch_aloha', 't_aloha', 'sb_chisato', 'sb_chisato_rb', 'sb_takina', 'sb_mizuki', 'sb_kurumi', 'sb_robota', 'sb_majima', 'sb_ct', 'chin_title', 'chin_bg', 'chin_txt', 'chin_fish', 'bg_rush', 'rush_start_v', 'judge_chisato', 'judge_majima', 'bg_rainbow', 'bg_rb',
   'logo_rush', 'logo_first', 'logo_750', 'logo_777', 'logo_6000', 'logo_p3000', 'logo_3000', 'logo_ud', 'logo_udget', 'logo_challenge', 'logo_spbonus', 'badge_6000', 'yaku_off', 'yaku_rb', 'yaku_ct', 'ly_btn',
   'num3000_rb', 'bg_rb_party', 'bg_majima_rb', 'bg_majima_green', 'glass_hole', 'bullet_gold', 't_push2', 't_plus3000b', 'bg_sky_rainbow', 'char_dress', 'char_mizuki', 't_jitsuha', 't_balance', 'logo_majimazone', 'logo_majimazone2', 't_junbi', 'roulette', 'bg_roulette_wide', 'fish_clown', 'fish_blue', 'bg_shippai',
   'logo_ud', 'judge_chisato', 'ex_chisato', 't_start', 'char_yukata', 'bg_yukata', 'card_parfait_v', 'ep_congrats_takina_v', 'bg_neon_ct_v', 'chin_txt', 'dango_anko', 'dango_mitarashi', 'dango_sanshoku', 'icon_dango', 'air_kurumi', 'bg_roulette', 'ly_d6_new', 'kurumi_case', 'bg_gold_burst', 'fr_premia', 'bg_chin_water', 'bg_chin_profile', 't_lt30', 't_final', 't_get_pink', 't_get', 't_last', 'ch_walnut', 'p6000_choco', 'bg_aquarium', 'ep_sakana', 'ep_chinanago', 'ep_congrats_takina', 'ep_air_phone', 'rs_bg_xmas', 'rs_bg_kurumi', 'rs_bg_hawaii', 'rs_bg_kimono', 'rs_bg_majima', 'band_xmas', 'band_kurumi', 'band_hawaii', 'band_majima', 't_result', 't_rs_amazing', 't_rs_congrats', 't_rs_total', 't_rs_bonus', 't_rs_udmax', 't_hidariuchi', 'yoshi_a_wide', 'yoshi_b_wide', 'sb_mizuki_gold', 'sb_mizuki_rb', 'ch_pushwoman', 'bg_neon_ct', 'bg_lightning', 'cut_chisato_eye', 'cut_takina_eye', 'cut_kurumi_chisato', 'cut_takina_mizuki', 'phone_omedeto']
    .forEach(n => { const i = new Image(); i.src = n + '.webp'; });
  // ly1.7：よく出る画像は先に「表示できる形」にしておいて手元に持つ（初めて出す瞬間のカクつき対策）
  const HOT = ['bg_rainbow', 'logo_750', 'logo_3000', 'logo_6000', 'logo_rush', 'rush_start_v', 'bg_rush', 'bg_rb', 'logo_spbonus', 'logo_challenge', 'yaku_rb', 'yaku_ct', 'num3000_rb', 'bg_blue_target', 'logo_ud', 'rd_plus'];
  window.__hot = [];
  HOT.forEach((n, k) => setTimeout(() => { const i = new Image(); i.src = n + '.webp'; window.__hot.push(i); if (i.decode) i.decode().catch(() => {}); }, 400 + k * 120));
}, 1500);
R.ready.then(changed => { if (changed && !R.data.set.mixMig) { R.data.set.mixMig = true; if (R.data.set.sb === 'chisato') R.data.set.sb = 'mix'; R.flush(); } if (changed && phase === 'NORMAL' && !testMode) { G = R.data.g; hallCall('reattach'); drawAll(); toast('端末に残っていた記録から復元しました'); } });

// ly1.9：ホールとのつなぎ（財布・みんなのデータ・まとめ・リコリコのランキング・名前）は hall-link.js に移しました。
//   このファイルからは hallCall('名前', …) で呼ぶ。hall-link.js が無い時は何もしない（単体で動く）。
//   hall-link.js と records.js はホールのチャットだけが直します（約束ごと v5）。
function hallCall(fn, ...a) { try { if (typeof Hall !== 'undefined' && Hall[fn]) return Hall[fn](...a); } catch (e) { console.warn('hall-link', fn, e); } }
window.__ly = { S, R, get G() { return G; }, setTest, TF, queueTest, TT, get testBusy() { return testRunning || testQ.length > 0; }, get phase() { return phase; }, get RS() { return RS; }, get auto() { return autoMode; } };
