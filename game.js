// =========================================================================
// game.js (ly0.7) : リコリス・リコイル（仮版）
//   ・抽選は spec.js。ここは見せ方と操作だけ
//   ・ly0.4：操作と進行をリゼロv17.03と同じ形に
//       通常時：長押しハンドル／1回転／先バレオート／当りオート／リセット（何も起きない回転は一瞬、先バレと当たりだけじっくり見せる）
//       RUSH：長押しハンドル／ST 1回転／RUSHオート／スキップ（自分で打つ）
//       数値：現在/総回転・収支（持ち玉×4円−総投資）・総投資・持ち玉、直近セッションの差玉グラフ、大当たり履歴
//   ・ly0.5：見せる所（当たりと分かる瞬間・嬉しい所）は長く、よくある所はパッと。ボタン演出は液晶にボタンを出す
//       上乗せ潜伏（JUDGE で 3000 に見せて、次の右打ちで 1/25 の発覚抽選）・告知カスタム・リゼロの音（少し変えたもの）
// =========================================================================
'use strict';
const APP_VERSION = 'ly0.9';
const S = LySpec, SPEC = S.SPEC;
const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
const CHANGELOG = [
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
  chinTitle: 1600, chinRound: 1100, chinGlow: 1700, rushLogo: 1800, rushStart: 700, v: 300, dankon: 700, rdrop: 800, rfig: 900, l750: 800, l3000: 1100, g3000: 1100,
  six: 1000, judgeIn: 1600, roulette: 2000, judgeOk: 1700, judgeNg: 1100, ud: 2200, u6000: 1600, plus: 1500, plusNg: 700, udget: 2200, end: 800, walnut: 900 };

const $ = (id) => document.getElementById(id);
const rnd = Math.random;
const R = LyRecords;
let G = R.data.g;
let testMode = false, autoPush = false;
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
  const CENTER = 16.2, MIN = 12.0, MAX = 23.0;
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
  }
  function onSpent(balls) { newDay(); acc += balls; while (acc >= 250) { acc -= 250; cur = clamp(base + (cur - base) * 0.55 + gauss(Math.random) * 1.0); } return cur; }
  return { onSpent, get current() { newDay(); return cur; } };
})();
function rotNow() { const s = R.data.set.rot; return s === 'day' ? RateEngine.current : (+s || 17); }

// =========================================================================
// 画面の部品
// =========================================================================
const reels = [0, 1, 2].map(i => $('r' + i));
const setDigit = (i, n) => { const img = reels[i].querySelector('img'); img.src = n === 'S' ? 'zu_S.webp' : `ly_d${n}.webp`; img.alt = String(n); };
const setDigits = (a, b, c) => { setDigit(0, a); setDigit(1, b); setDigit(2, c); };
const r7 = () => 1 + Math.floor(rnd() * 7);
const spinVisual = (on) => reels.forEach(r => r.classList.toggle('spin', on));
function randomMiss() { let a = r7(), b = r7(), c = r7(); if (a === c) c = (c % 7) + 1; setDigits(a, b, c); }

let phase = 'NORMAL';           // NORMAL・PRESENT（演出中）・RUSH・RPRESENT（RUSH中の演出）
let autoMode = null, autoTimer = null;
let holding = false, holdTimer = null, holdLock = false;

function flash(ms = 260) { $('flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: ms }); }
function shake(px = 6) { $('lcdFrame').animate([{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,-${px / 2}px)` }, { transform: `translate(-${px}px,${px / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 240 }); }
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
function setBg2(name) { const b = $('bg2'); if (name) b.style.backgroundImage = `url(${name}.webp)`; b.style.opacity = name ? 1 : 0; }
function lcdStatus(title, sub) { const s = $('lcdStatus'); if (title == null) { s.style.display = 'none'; return; } s.style.display = ''; $('stTitle').textContent = title; $('stSub').textContent = sub || ''; }

// ---- カットイン：画像ごとに表示の大きさを決める（文字が切れないぎりぎりまで大きく、余白は同じ絵をぼかして敷く）----
const CUT = { sb_chisato: { z: 1.42 }, sb_chisato_rb: { z: 1.42 }, sb_takina: { z: 1.42 }, sb_mizuki: { z: 1.9, y: 4 }, sb_kurumi: { z: 1.42 },
  sb_robota: { z: 1.4 }, sb_majima: { z: 1.35 }, sb_ct: { z: 1.42 }, chin_title: { z: 1.6 }, rush_start: { z: 1.35 }, judge_majima: { z: 1.6, y: 3 }, judge_chisato: { z: 1.6 } };
const LOGO = { kurumi_case: .5, logo_777: .94, logo_first: .86, logo_750: .8, logo_3000: .84, logo_6000: .92, logo_p3000: .92, logo_ud: .9, logo_udget: .94, logo_rush: .9, logo_challenge: .76, logo_spbonus: .8, badge_6000: .7, chin_fish: 1 };
function showCut(key, opt = {}) {
  hideBanner();
  const c = $('cut'), img = c.querySelector('.cimg'); const isLogo = key in LOGO;
  c.className = isLogo ? 'logo' : 'band';
  c.style.background = isLogo ? (opt.clear ? 'transparent' : 'rgba(2,3,12,.45)') : 'transparent';
  if (!isLogo) c.querySelector('.cbg').style.backgroundImage = `url(${key}.webp)`;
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
function hideCut() { const c = $('cut'); c.style.display = 'none'; c.querySelector('.cimg').getAnimations().forEach(a => a.cancel()); }
async function cut(key, ms, opt) { showCut(key, opt); await wait(ms); if (!(opt && opt.keep)) hideCut(); }
const T = (txt, cls = 'rdt') => `<span class="${cls}" style="filter:drop-shadow(0 3px 0 rgba(0,0,0,.7))">${txt}</span>`;

// ---- 役物：通常は上の枠で赤白青。暗い場面は消灯。当たりは毎回、液晶の真ん中より下まで落ちて虹＋千束＆たきながせり上がる ----
const Yaku = {
  el: $('yaku'), logo: $('yakuLogo'),
  set(s) { this.logo.src = `yaku_${s}.webp`; },
  //   ly0.5：落ちている間は背景を変えない（役物で見えないので）。上がってから背景を変える
  async drop(rush = false, bg) {
    this.set('rb'); this.el.classList.add('drop'); $('cab').classList.add('hitrb'); $('reels').style.opacity = 0; setBg2(bg || (rush ? 'bg_rb' : 'bg_rainbow'));   // ly0.9：落ちたらテンパイの図柄は消す。落ちた瞬間に背景を変える（RUSHの3000以上は青い照準）
    LySound.gashan(); flash(220); shake(10); Stage.burst(60);
    await wait(rush ? TM.rdrop : TM.drop);
    this.el.classList.add('up'); LySound.hit(rush); Stage.burst(40);
    await wait(rush ? TM.rfig : TM.fig);
  },
  async rise() { this.el.classList.remove('drop', 'up'); Stage.burst(40); await wait(TM.rise); },
  home() { this.el.classList.remove('drop', 'up'); this.set('on'); $('cab').classList.remove('hitrb'); },
  reset() { this.home(); setBg2(null); $('reels').style.opacity = 1; }
};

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
    p.querySelector('.pb img').src = color === 'takina' ? 'btn_takina.webp' : 't_push.webp';
    p.querySelector('.pb').animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    $('btnWrap').classList.add('push'); LySound.pushWait(); if (color === 'rb' || color === 'takina') { LySound.lamp('rainbow'); Fx.vibe(120); } else if (color === 'gold') LySound.kyuin();
    pushResolve = () => { pushResolve = null; p.style.display = 'none'; $('lcd').classList.remove('pushing'); $('btnWrap').classList.remove('push'); flash(160); setControls(); res(); };
    setControls();
    if (testMode && autoPush) setTimeout(() => { if (pushResolve) pushResolve(); }, 500);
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
const sessionDiff = () => Math.round(G.balls - G.invest * SPEC.BALLS_PER_1K / 1000);
const sessionYen = () => G.balls * SPEC.YEN_PER_BALL - G.invest;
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
    const pts = (G.pts && G.pts.length ? G.pts : [0]).slice(); const cur = sessionDiff();
    if (pts[pts.length - 1] !== cur) pts.push(cur);
    const peak = Math.max(0, ...pts), bottom = Math.min(0, ...pts);
    $('slDiff').textContent = `${cur >= 0 ? '+' : ''}${fmt(cur)}発`; $('slDiff').style.color = cur > 0 ? '#3ee69a' : cur < 0 ? '#ff6b8a' : '#fff';
    $('slPeak').textContent = `最高 ${peak >= 0 ? '+' : ''}${fmt(peak)} / 最低 ${fmt(bottom)}`;
    $('slTop').textContent = `最大 ${G.maxChain || 0}連 / ${fmt(G.maxOne || 0)}個`;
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
    const y = sessionYen(); $('dBal').textContent = yen(y); $('dBal').style.color = y > 0 ? '#3ee69a' : y < 0 ? '#ff6b8a' : '#fff';
    $('dInv').textContent = fmt(G.invest) + '円'; $('dBalls').textContent = fmt(Math.floor(G.balls)) + '発';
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
  if (G.balls < cost) { G.invest += 1000; G.balls += SPEC.BALLS_PER_1K; R.add('invest', 1000); }
  G.balls -= cost; R.add('used', cost);
  if (!testMode && R.data.set.rot === 'day') RateEngine.onSpent(cost);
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
  if (sb === undefined) sb = R.data.set.sb === 'none' ? null : S.drawSakibare(R.data.set.sb, h, rnd);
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
  if (sb.c !== 'kurumi') { LySound.jingle(sb.c === 'chisato' && sb.rb ? 'chisato_rb' : sb.c); flash(180); shake(6); }
  if (sb.rb || sb.c === 'ct') Stage.burst(50);
  if (sb.c === 'kurumi') {                                                      // 暗転 → スーツケースのクルミ →「ちょろいね」
    dim(true, '#000', true); LySound.puchun(); await wait(700);
    showCut('kurumi_case', { clear: true, filter: 'drop-shadow(0 0 18px rgba(255,213,74,.8))' }); LySound.jingle('kurumi'); Stage.burst(60);
    await wait(700); $('cut').querySelector('.ctxt.bot').innerHTML = T('ちょろいね', 'rbt'); LySound.lamp('rainbow');
    await wait(ms); hideCut(); dim(false); Yaku.set('on'); return;
  }
  if (sb.c === 'mizuki') {
    const col = ['', 'blt', 'rdt', 'rbt', 'rbt'];
    showCut(key, { bot: T('先バレ Lv.1', 'blt') });
    for (let i = 2; i <= sb.stage; i++) { await wait(500); $('cut').querySelector('.ctxt.bot').innerHTML = T(`先バレ Lv.${i}`, col[i]); LySound.lamp(i >= 3 ? 'red' : 'green'); flash(120); if (i >= 3) Stage.burst(30); }
    await wait(ms - 300);
  } else if (sb.c === 'robota') {
    showCut(key, { bot: `<span style="color:#fff;filter:drop-shadow(0 2px 0 #000)">この変動は</span> ${T(sb.sec + '秒', sb.sec >= 20 ? 'rbt' : 'rdt')}`, fs: '7.5cqw' });
    await wait(ms + 300);
  } else if (sb.su) {
    showCut(key); await wait(800); $('cut').querySelector('.ctxt.bot').innerHTML = T('CHANCE UP!!', 'rbt'); LySound.lamp('rainbow'); flash(140); Stage.burst(60); await wait(ms);
  } else {
    showCut(key, sb.rb && sb.c === 'ct' ? { bot: T('PREMIUM', 'rbt') } : {}); await wait(ms);
  }
  hideCut(); dim(false); Yaku.set('on');
}

// ---- 先バレ・当たりの回転だけ、じっくり見せる ----
async function present(res) {
  const { h, sb } = res;
  phase = 'PRESENT'; setControls(); stopHold(true);
  try {
    if (sb) { R.add('sb'); if (h) R.add('sbHit'); await showSakibare(sb); }
    if (!sb && !h) return;
    lcdStatus(null); document.body.classList.add('fxbusy');
    await normalHold(h);
    if (h && h.k === 'CHIN') {                                   // チンアナゴ：図柄はそろえない。そのままチンアナゴボーナス
      dim(true, '#000', true); Yaku.set('off'); LySound.puchun(); await wait(700); dim(false); await firstHit(h); return;
    }
    const ten = h ? h.tenpai : S.pickTenpai(null, rnd);
    spinVisual(true); const tk = setInterval(() => setDigits(r7(), r7(), r7()), 70);
    await wait(500); clearInterval(tk); reels[0].classList.remove('spin'); setDigit(0, ten); LySound.stop();
    await wait(260); reels[2].classList.remove('spin'); setDigit(2, ten); LySound.stop(true);
    if (ten === 7) { flash(200); LySound.kyuin(); LySound.lamp('rainbow'); Stage.burst(40); }        // 7テンパイは激アツ
    $('reachTxt').style.display = 'block'; $('reachTxt').className = ten === 7 ? 'rbt' : ten === 3 || ten === 1 ? 'rdt' : '';
    LySound.reach();
    const t2 = setInterval(() => setDigit(1, r7()), 90);
    await wait(TM.reach[ten] || 1800); clearInterval(t2); $('reachTxt').style.display = 'none';
    if (!h || h.k === 'CHIN') {
      reels[1].classList.remove('spin'); setDigit(1, (ten % 7) + 1); LySound.stop(); LySound.pushNg();
      if (!h) { await wait(TM.gasse); lcdStatus(`${fmt(G.cur)} 回転`, '通常変動中'); return; }
      // チンアナゴ：役物は落とさない。ハズレに見えた所から、暗転して突然始まる（チャージ）
      await wait(650); dim(true, '#000', true); Yaku.set('off'); LySound.puchun(); await wait(700);
      dim(false); await firstHit(h); return;
    }
    // 当たり：役物が落ちて千束&たきな（ここはじっくり）→ 役物が上がってから虹の背景 → 図柄が揃う
    await Yaku.drop(false);
    await Yaku.rise();
    reels[1].classList.remove('spin'); spinVisual(false); setDigits(ten, ten, ten);
    await bigZugara(ten, 1900); $('reels').style.opacity = 1;
    await firstHit(h);
  } finally {
    spinVisual(false); hideCut(); hideBanner(); dim(false); Yaku.reset(); Fx.clearAll(); document.body.classList.remove('fxbusy'); normHold = normSkin(); drawHolds();
    if (phase === 'PRESENT') { phase = 'NORMAL'; lcdStatus(`${fmt(G.cur)} 回転`, h ? '大当たり終了' : '通常変動中'); }
    setControls(); drawStatus();
  }
}

// 通常時の保留：ふだんは白いフクロウ。当たり・リーチの時だけ、たまに当該の保留が変わる（見せ方だけ）
async function normalHold(h) {
  const r = rnd(); let c = null;
  if (testMode && TF.hold) { c = TF.hold; TF.hold = null; }
  else if (h) { const toRush = h.k === 'PREMIUM' || h.k === 'FIRST' || (h.k === 'LYCORIS' && h.ok) || (h.k === 'CHIN' && h.up);
    c = r < 0.012 ? (toRush ? HOLD_SP[Math.floor(rnd() * 4)] : HOLD_SP[1 + Math.floor(rnd() * 3)]) : r < 0.132 ? 'gold' : r < 0.382 ? 'red' : r < 0.582 ? 'green' : null; }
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
    LySound.kyuin(); Stage.burst(80); await cut('logo_777', TM.l777);
    await banner('S図柄揃い', 'Premium LycoReco BONUS', '10R　1,500個 → RUSH', 'rbt', TM.first); payFirst('PREMIUM'); start = SPEC.PAY.PREMIUM; toRush = true;
  } else if (h.k === 'FIRST') {
    LySound.kyuin(); Stage.burst(70); await cut('logo_777', TM.l777);
    await cut('logo_first', TM.first); payFirst('FIRST'); start = SPEC.PAY.FIRST; toRush = true;
  } else if (h.k === 'LYCORIS') {
    Stage.burst(40); await banner('図柄揃い', 'Lycoris BONUS', '4R　600個', 'blt', TM.lyco); payFirst('LYCORIS'); start = SPEC.PAY.LYCORIS; setBg2(null);
    toRush = await challenge(h.ok); if (toRush) R.add('lycoOk');
  } else {
    payFirst('CHIN'); start = SPEC.PAY.CHIN;
    toRush = await chinBonus(h); if (toRush) R.add('chinUp');
  }
  setBg('bg_normal'); setBg2(null);
  R.pushLog(`初当たり ${fmt(gap)}回転　${KIND[h.k]}${toRush ? ' → RUSH' : ''}`, toRush ? 'pos' : '');
  afterChange(true); R.flush();
  if (toRush) await rush(start, h);
  else { R.pushHist({ spin: gap, kind: KIND[h.k], rush: false, chain: 0, disp: start, net: SPEC.GAIN[h.k] }); drawHistMini(); stopAuto(); }
}
// LycoReco RUSH CHALLENGE（たきな）：ボタンを押すまで待つ
async function challenge(ok) {
  showCut('logo_challenge', { bot: T('LycoReco RUSH CHALLENGE', 'blt'), fs: '6cqw' });
  await wait(TM.chal);
  await pushWait(ok && rnd() < 0.3 ? 'gold' : 'normal'); hideCut();
  if (ok) { LySound.pushOk(); lamp('rainbow', 1600); shake(10); setBg2('bg_rainbow'); Stage.burst(90); await cut('logo_spbonus', TM.ok); setBg2(null); }
  else { LySound.pushNg(); dim(true, '#000', true); await wait(TM.ng); dim(false); }
  return ok;
}
// チンアナゴBONUS：ラウンド中にチンアナゴが光ればRUSH（告知：1R 9.3%・2R 28.7%・3R 54.6%・3R後 7.5%）
async function chinBonus(h) {
  LySound.kyuin(); flash(260); Stage.burst(40); await cut('chin_title', TM.chinTitle);
  setBg('chin_bg'); document.body.classList.add('inChin'); Yaku.set('off'); $('reels').style.opacity = 0; $('hudLeft').style.visibility = 'hidden';
  const c = $('cut'); showCut('chin_fish', { clear: true, y: 22 });
  c.querySelector('.ctxt.top').innerHTML = `<img src="chin_txt.webp" alt="" style="width:100%">`;
  const fish = c.querySelector('.cimg');
  const glow = async () => {
    LySound.chinGlow(); $('cab').classList.add('hitrb'); flash(240); Stage.burst(70);
    fish.animate([{ filter: 'brightness(1) drop-shadow(0 0 0 #fff)' }, { filter: 'brightness(1.9) drop-shadow(0 0 26px #fff36b)' }, { filter: 'brightness(1.3) drop-shadow(0 0 32px #ff8af0)' }], { duration: 900, iterations: 3 });
    await wait(TM.chinGlow);
  };
  let lit = false;
  for (let r = 0; r < 3 && !lit; r++) {
    c.querySelector('.ctxt.bot').innerHTML = T(`${r + 1}R`, 'blt');
    LySound.coin(5); await wait(TM.chinRound);
    if (h.up && h.round === r) { await glow(); lit = true; }
  }
  if (!lit && h.up) { c.querySelector('.ctxt.bot').innerHTML = T('……', 'blt'); await wait(1200); await glow(); lit = true; }
  hideCut(); document.body.classList.remove('inChin'); $('cab').classList.remove('hitrb'); $('reels').style.opacity = 1; $('hudLeft').style.visibility = '';
  if (lit) { LySound.pushOk(); setBg2('bg_rainbow'); await cut('logo_spbonus', TM.ok); setBg2(null); }
  else { LySound.end(); await wait(600); }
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
function addHist(label, cls) { RS.hist.push({ label, cls }); const s = document.createElement('span'); s.textContent = label; if (cls) s.className = cls; $('hist').appendChild(s); }

// ---- 保留：通常はいちばん下の白いフクロウ。青＜緑＜赤＜金、特別な保留（ギンちゃん・彼岸花・パフェ・新メニュー）はめったに出ない激アツ ----
const HOLD_SP = ['gin', 'lycoris', 'parfait', 'menu'];
const HOLD_RANK = { white: 0, blue: 1, green: 2, red: 3, gold: 4 };
const holdRank = (c) => HOLD_SP.includes(c) ? 5 : HOLD_RANK[c] || 0;
const holdSrc = (c) => `h_${c}.webp`;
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
    el.className = 'hs' + (HOLD_SP.includes(c) ? ' sp' : '');
  });
  $('holdPhone').style.display = inRush && !RS.latent && RS.q.some(e => e.phone) ? 'block' : 'none';
}
// 1つ分の抽選（当たりは SPEC.ST のまま）。色・スマホは見せ方だけ
function newEntry() {
  const hit = rnd() < SPEC.ST, r = rnd(), e = { hit, col: 'white', show: 'white', phone: false, skin: holdSkin() };
  if (hit) e.col = r < 0.012 ? HOLD_SP[Math.floor(rnd() * 4)] : r < 0.112 ? 'gold' : r < 0.262 ? 'red' : r < 0.412 ? 'green' : r < 0.512 ? 'blue' : 'white';
  else e.col = r < 0.0005 ? 'green' : r < 0.0105 ? 'blue' : 'white';
  if (e.col !== 'white') e.show = HOLD_SP.includes(e.col) || rnd() < 0.55 ? e.col : 'white';   // 残りは消化する時に変わる
  e.phone = hit && rnd() < 0.20;                                                                  // スマホ先読み（ly0.8：ガセなし。出たら当たり）
  return e;
}
function fillQ() { const cap = Math.min(4, Math.max(0, RS.st)), added = []; while (RS.q.length < cap) { const e = newEntry(); RS.q.push(e); added.push(e); } return added; }
const notable = (list) => list.find(e => e.phone || holdRank(e.show) >= 2);

function rush(startPay, h, quick = false) {
  return new Promise(async (done) => {
    phase = 'RPRESENT'; R.add('rushes'); setControls();
    Object.assign(RS, { mode: h.startMode || 'A', total: startPay, net: rushGainSum, bonus: 1, udBest: 0, udN: 0, hist: [], h, done, q: [], cur: null });
    RS.reachedB = RS.mode === 'B' ? 1 : 0; RS.latent = null; $('hist').innerHTML = '';
    if (!quick) { LySound.rushStart(); LySound.j3000(); setBg2('bg_rainbow'); Stage.burst(90); await cut('logo_rush', TM.rushLogo); setBg2(null); await cut('rush_start', TM.rushStart); }
    setBg('bg_rush'); Stage.set('rush'); $('cab').classList.add('rush'); lcdStatus(null); document.body.classList.add('inRush');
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
  const e = RS.q.shift() || newEntry(); RS.st--;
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
  if (holdRank(e.show) >= 2 && el) {
    LySound.holdUp(holdRank(e.show) >= 5 ? 'sp' : e.show); flash(120);
    el.animate([{ transform: 'scale(2.2)', filter: 'brightness(2.4)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    if (holdRank(e.show) >= 4) { Stage.burst(50); shake(6); }
    await wait(700);
  }
}
// 当該の保留が変わる（大きく出してから）
async function holdChange(col) {
  const r = holdRank(col);
  if (r >= 5) {                                                                     // 特別な保留：暗転 → 虹の舞台に叩きつけ
    const d = await Fx.dark(700, { beam: true }); LySound.alarm();
    const sc = Fx.scene(holdSrc(col), { bg: 'rainbow', w: '48%', frame: 'rainbow' }); d.remove(); Fx.slam(sc.img, 560, 2.2); Fx.impact({ n: 120, px: 12 }); LySound.holdUp('sp'); Fx.vibe([80, 40, 80]);
    await wait(1500); await sc.out(200); return;
  }
  Fx.pop(holdSrc(col), { x: 50, y: 52, w: 30, ms: 700, glow: { blue: '#3fb5ff', green: '#2fe06a', red: '#ff3355', gold: '#ffd54a' }[col] || '#fff' });
  LySound.holdUp(col); flash(r >= 3 ? 200 : 120); if (r >= 3) { shake(8); Stage.burst(40); }
  await wait(r >= 3 ? 950 : 800);
}
// 熱い保留を消化したけどハズレ（リーチだけかかって外れる）
async function gase(e) {
  spinVisual(true);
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
  if (ev === 'MISS') { randomMiss(); if (RS.st < 10 && RS.st > 0) LySound.count10(); return; }
  const keepAuto = autoMode === 'RUSH'; clearInterval(autoTimer); autoTimer = null;
  stopHold(true); spinVisual(false);
  phase = 'RPRESENT'; setControls(); setLampReady(false);
  if (ev === 'HIT' || ev === 'REVEAL') document.body.classList.add('fxbusy');
  if (ev === 'NOTICE' || ev === 'GASE') {                                           // 予兆はRUSHオートを止めて見せる（続きは1回転・長押し）
    autoMode = null; randomMiss();
    try { if (ev === 'NOTICE') await notice(RS.notice); else await gase(RS.cur); } finally { spinVisual(false); $('reachTxt').style.display = 'none'; }
    RS.notice = null; phase = 'RUSH'; drawHolds(); setLampReady(true); setControls(); return;
  }
  if (ev === 'HIT') {
    RS.bonus++; hud('b');
    const f = testMode ? TF.route : null; TF.route = null;
    let m = RS.mode; if (f && f.kind) m = f.kind === 'A' ? 'A' : 'B';
    const o = S.drawRushHit(m, rnd, f || {}, R.data.set.ud || 'def'); o.test = !!f; if (f && f.j66) o.judgeNum = '6or6'; if (f && f.nextB) o.next = 'B';
    try { await rushHit(o, RS.cur || {}); } finally { Fx.clearAll(); hideCut(); hideBanner(); dim(false); Yaku.reset(); drawTarget(null); drawDankon(null); reels.forEach(r => r.classList.remove('lock')); document.body.classList.remove('fxbusy'); }
    RS.mode = o.next; if (RS.mode === 'B') RS.reachedB++;
    RS.st = SPEC.ST_N;
    let added = [];
    if (o.route === 'latent') { RS.latent = { loops: o.loops, n: 0 }; RS.q = []; RS.latSkin = null; }   // ここから潜伏（画面はふつうのRUSHのまま）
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
    RS.latent = null; RS.st = SPEC.ST_N; RS.q = []; fillQ(); hud(); drawHolds();
    G.maxOne = Math.max(G.maxOne || 0, RS.total); afterChange(true);
    phase = 'RUSH'; setLampReady(true); setControls();
    if (keepAuto) startRushAuto();
    return;
  }
  await rushEnd();
}
async function rushEnd() {
  stopAuto(); setLampReady(false); LySound.end();
  dim(true, '#000', true); await wait(TM.end); dim(false);
  setBg('bg_normal'); Stage.set('normal'); $('cab').classList.remove('rush'); document.body.classList.remove('inRush');
  $('hudLeft').style.display = ''; $('rHud').style.display = 'none'; $('hist').style.display = 'none';
  $('statDash').style.display = ''; $('rushBar').style.display = 'none';
  const total = RS.total, best = R.max('maxTotal', total), h = RS.h;
  G.maxChain = Math.max(G.maxChain || 0, RS.bonus); G.maxOne = Math.max(G.maxOne || 0, total);
  R.add('disp', total); R.add('bonus', RS.bonus); R.add('modeB', RS.reachedB); R.add('udN', RS.udN); R.max('udMax', RS.udBest);
  R.pushRush({ total, bonus: RS.bonus, b: RS.reachedB, ud: RS.udBest, k: h.k, hist: RS.hist.map(x => x.label).join(' ') });
  R.pushHist({ spin: firstGap, kind: KIND[h.k] + '→RUSH', rush: true, ud: RS.udN > 0, chain: RS.bonus, disp: total, net: rushGainSum });
  R.pushLog(`RUSH終了　TOTAL ${fmt(total)}（${RS.bonus}連）`, total >= 10000 ? 'pos' : '');
  afterChange(true); R.flush(); drawHistMini();
  phase = 'RPRESENT'; setControls();
  await showResult({ total, bonus: RS.bonus, reachedB: RS.reachedB, udBest: RS.udBest, best, gain: rushGainSum });
  phase = 'PRESENT'; RS.q = []; drawHolds();
  const d = RS.done; RS.done = null; if (d) d();
}

// ---- ly0.9：当たり演出は1場面ずつ長めに（ly0.8の1.6倍）----
const PACE = 1.6;
const W = (ms) => wait(ms * PACE);
// 図柄ドン：役物が上がった瞬間に、そろった図柄を画面いっぱいに（背景は役物が落ちた時のまま）
async function bigZugara(n, ms = 1800) {
  $('reels').style.opacity = 0;
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;right:0;top:60%;transform:translateY(-50%);display:flex;justify-content:center;gap:1%;pointer-events:none;';
  const src = n === 'S' ? 'zu_S.webp' : `ly_d${n}.webp`;
  box.innerHTML = [0, 1, 2].map(() => `<img src="${src}" alt="" style="width:31%;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))">`).join('');
  $('fx').appendChild(box);
  box.querySelectorAll('img').forEach((im, i) => im.animate([{ transform: 'scale(2.4)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(.94)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 420, delay: i * 110, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.2,1)' }));
  setTimeout(() => { Fx.impact({ n: 120, px: 12 }); LySound.kyuin(); Stage.burst(80); }, 640);
  await wait(ms);
  box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); await wait(180); box.remove();
}
// 数字だけでドパらせる：画面いっぱいの虹の数字＋回る光＋粒＋揺れ
function numFx(sc, str, { top = '66%', maxH = 30, set = 'rd', big = false } = {}) {
  const len = [...String(str)].reduce((a, c) => a + (/\d/.test(c) ? 0.8 : 0.5), 0);
  const h = Math.min(maxH, 94 / len);
  const ray = document.createElement('div'); ray.style.cssText = `position:absolute;left:50%;top:${top};width:200%;aspect-ratio:1;transform:translate(-50%,-50%);background:repeating-conic-gradient(rgba(255,255,255,.32) 0 5deg,transparent 5deg 15deg);mix-blend-mode:screen;animation:fxSpin 7s linear infinite;pointer-events:none;`;
  sc.el.appendChild(ray);
  const n = document.createElement('div'); n.style.cssText = `position:absolute;left:0;right:0;top:${top};transform:translateY(-50%);display:flex;justify-content:center;filter:drop-shadow(0 6px 14px rgba(0,0,0,.7));`;
  n.innerHTML = Fx.num(str, set, h); sc.el.appendChild(n);
  n.animate([{ transform: 'translateY(-50%) scale(2.4)', opacity: 0, filter: 'brightness(3)' }, { transform: 'translateY(-50%) scale(.95)', opacity: 1, offset: .6 }, { transform: 'translateY(-50%) scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.2,1)' });
  ray.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
  setTimeout(() => { Fx.impact({ n: big ? 170 : 110, px: big ? 15 : 10 }); Stage.burst(big ? 120 : 70); if (big) { lamp('rainbow', 2000); Fx.vibe([100, 50, 200]); } }, 320);
  return n;
}
// ---- 即当り（当たりの時だけ。見せ方だけ）：カウントダウン 6%・画面破り 5%・図柄ロック 3%・ST違和感 3% ----
function pickPre() { const r = rnd(); return r < 0.06 ? 'cd' : r < 0.11 ? 'break' : r < 0.14 ? 'lock' : r < 0.17 ? 'iwakan' : null; }
async function preHit(o, e, pre) {
  if (e.phone) { Fx.pop('phone_junbi.webp', { x: 50, y: 48, w: 36, ms: 800, glow: '#fff' }); LySound.kyuin(); flash(200); await W(850); }
  if (e.col && e.col !== e.show) await holdChange(e.col);
  else if (holdRank(e.show) >= 5) await holdChange(e.show);
  if (pre === 'cd') {                                                           // カウントダウン：3（クルミ）→2（たきな）→1（千束）→ 当り
    const d = await Fx.dark(260, { beam: false, fade: 80 });
    const sc = Fx.scene(null, { bgimg: 'bg_blue_target', bgf: 'brightness(.7)' }); d.remove();
    for (const [k, n] of [['cd3_kurumi', 3], ['cd2_takina', 2], ['cd1_chisato', 1]]) {
      const im = sc.add(k + '.webp', 'top:54%;width:80%;'); Fx.slam(im, 360, 1.6); LySound.beep(n === 1); flash(n === 1 ? 160 : 70); if (n === 1) shake(10);
      await W(n === 1 ? 720 : 560); im.remove();
    }
    sc.clear(); Fx.impact({ n: 110, px: 12 }); LySound.kyuin(); Fx.vibe(150);
  } else if (pre === 'break') {                                                 // 画面破り：銃痕 → 銃痕 → ガラスが割れてたきな
    for (let i = 0; i < 2; i++) { Fx.pop('dankon_img.webp', { x: 28 + rnd() * 44, y: 36 + rnd() * 30, w: 34, ms: 1300, glow: 'rgba(255,255,255,.6)' }); LySound.shot(1.1); shake(10); flash(90); await W(380); }
    await W(250);
    const sc = Fx.scene('break_takina.webp', { bgimg: 'bg_crystal_purple', w: '100%' }); Fx.slam(sc.img, 420, 1.3); LySound.crack(); Fx.impact({ color: '#f0d0ff', n: 100, px: 14 }); Fx.vibe([60, 30, 120]);
    await W(1250); await sc.out(160);
  } else if (pre === 'lock') {                                                  // 図柄ロック：3つとも金色に光って止まる
    spinVisual(true); await W(260);
    for (let i = 0; i < 3; i++) { const r = reels[[0, 2, 1][i]]; r.classList.remove('spin'); r.classList.add('lock'); setDigit([0, 2, 1][i], o.num); LySound.stop(true); flash(80); await W(260); }
    LySound.kyuin(); Stage.burst(60); await W(500);
  } else if (pre === 'iwakan') {                                                // ST違和感：残りGの数字が乱れる
    $('fNokori').classList.add('glitch'); LySound.crack(); Fx.vibe(80); await W(800); $('fNokori').classList.remove('glitch'); await W(150);
  }
}
// ---- 小さな示唆（ポンと出る）----
const hintNavi = () => { Fx.pop('navi_chisato.webp', { x: 80, y: 66, w: 28, ms: 1100, glow: '#ff9ab0' }); LySound.pokyun(false); };       // 右打ちナビがミニ千束：3000以上
const hintDango = () => { Fx.pop('icon_dango.webp', { x: 20, y: 66, w: 20, ms: 1100, glow: '#ffd6f0' }); LySound.tick(); };                // お団子：JUDGEの示唆

// ---- 決まった場面（ly0.8：背景はすべて用意してもらった絵）----
async function get3000() {                                             // 3000：青い照準の背景に、金のロゴを叩きつける
  const sc = Fx.scene('logo_3000.webp', { bgimg: 'bg_blue_target', w: '74%', halo: .35, sparkle: true }); Fx.slam(sc.img, 520, 1.9);
  Fx.impact({ color: '#dff6ff', n: 100, px: 10 }); LySound.j3000(); lamp('blue', 1200);
  await W(TM.g3000); await sc.out(160);
}
async function big6000() {                                             // 6000：画面いっぱいの「6000 神からのギフト ULTIMATE DRIVE」
  const sc = Fx.scene('logo_6000gift.webp', { bgimg: 'bg_rb_burst', w: '104%', y: '54%' }); Fx.slam(sc.img, 640, 2.5);
  Fx.impact({ n: 180, px: 16 }); LySound.fanfare(); lamp('rainbow', 2400); Fx.vibe([100, 50, 220]);
  setTimeout(() => { try { Stage.burst(100); } catch (e) {} }, 700);
  await W(TM.u6000 + 400); await sc.out(180);
}
async function hajimari(rb) {                                          //「始まりだ」：緑（発覚の入り）／虹（UD確定の後）
  const sc = Fx.scene('t_hajimarida.webp', { bgimg: rb ? 'bg_rb_party' : 'bg_green', w: '98%' });
  if (rb) sc.img.classList.add('hueAnim');
  Fx.slam(sc.img, 520, 1.8); LySound.slash(); Fx.impact({ color: rb ? '#fff' : '#7dffb0', n: rb ? 90 : 40, px: 8 });
  await W(1150); await sc.out(140);
}
async function udStartScene() {                                        // 右を狙え → START（演出発生で＋3000上乗せ!?）
  const s1 = Fx.scene('chisato_point.webp', { bgimg: 'bg_start', bgf: 'blur(6px) brightness(.5)', w: '96%', y: '58%' }); Fx.slide(s1.img, 380);
  const t = s1.add('t_migiwonerae.webp', 'top:24%;width:96%;'); Fx.slam(t, 420, 1.5); LySound.restart(); await W(1000); s1.clear();
  const s2 = Fx.scene(null, { wide: 'bg_start', wideTop: '42%' }); LySound.kyuin(); Fx.impact({ color: '#ffd9a0', n: 70, px: 8 });
  s2.el.querySelector('img').animate([{ transform: 'translateY(-50%) scale(1.5)', filter: 'brightness(2.4)' }, { transform: 'translateY(-50%) scale(1)', filter: 'brightness(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.2,1)' });
  const p = s2.add('t_plus3000.webp', 'top:80%;width:96%;'); await W(300); Fx.reveal(p, 500);
  await W(1100); await s2.out(150);
}
async function rotNum(n) {                                             // 虹の数字がぐるっと回って出る
  const sc = Fx.scene(null, { bgimg: 'bg_rb_party' });
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;right:0;top:56%;transform:translateY(-50%);display:flex;justify-content:center;perspective:600px;filter:drop-shadow(0 6px 12px rgba(0,0,0,.6));';
  box.innerHTML = Fx.num(n, 'rd', Math.min(34, 94 / (String(n).length * 0.8))); sc.el.appendChild(box);
  box.querySelectorAll('img').forEach((im, i) => im.animate([{ transform: 'rotateY(1080deg) scale(.3)', opacity: 0 }, { transform: 'rotateY(0) scale(1)', opacity: 1 }], { duration: 900, delay: i * 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  LySound.kyuin(); setTimeout(() => { Fx.impact({ n: 120, px: 10 }); LySound.ud(); }, 900 + 120 * 3);
  await W(2000); await sc.out(150);
}
async function udTotal(sum, hist = true) {                             // TOTAL：浴衣と花火
  const sc = Fx.scene(null, { wide: 'bg_matsuri', wideTop: '36%' });
  if (sum === 9000) { const t = sc.add('t_total9000.webp', 'top:80%;width:100%;'); Fx.slam(t, 520, 1.7); }
  else {
    const t = sc.add('t_total.webp', 'top:68%;width:56%;'); Fx.slam(t, 460, 1.6);
    numFx(sc, fmt(sum), { top: '86%', maxH: 22, big: sum >= 9000 });
  }
  Stage.burst(120); LySound.j3000(); Fx.impact({ n: 80, px: 6 });
  await W(TM.udget); await sc.out(200);
  setBg2(null); if (hist) addHist(`UD ${fmt(sum)}`, 'u');
}
// ---- 6000ジャッジ（シンプル）：3000と6000が交互に → 速くなって → 時が止まったようにゆっくり → 決まる ----
async function sixJudge(win) {
  R.add('six'); Fx.base();
  const d = await Fx.dark(300, { beam: false, fade: 80 });
  const sc = Fx.scene(null, { bgimg: 'bg_crystal_purple' }); d.remove();
  const WD = { logo_3000: '64%', logo_6000: '94%' };
  const im = sc.add('logo_3000.webp', 'top:56%;width:64%;filter:drop-shadow(0 0 16px rgba(255,255,255,.5));');
  const show = (n, ms) => { im.src = n + '.webp'; im.style.width = WD[n]; im.animate([{ transform: 'translate(-50%,-50%) scale(1.16)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: Math.min(220, ms) }); };
  let k = 0, iv = 320; const t0 = performance.now();
  while (performance.now() - t0 < 1700) { k++; show(k % 2 ? 'logo_6000' : 'logo_3000', iv); LySound.tick(); await W(iv); iv = Math.max(70, iv * 0.82); }
  for (const ms of [300, 480, 720]) { k++; show(k % 2 ? 'logo_6000' : 'logo_3000', ms); LySound.heart(); await W(ms); }
  if (win) { flash(200); sc.clear(); await big6000(); }
  else { show('logo_3000', 300); Fx.slam(im, 420, 1.5); LySound.pushNg(); await W(900); await sc.out(160); }
  return win;
}
// ---- 真島強襲究極JUDGE：タイトル → 吉松2枚が交互（速く→寄って→時が止まったように）→ ドデカ3000 or 6000 ----
async function judgeTitle() {
  const t = Fx.scene('t_judge.webp', { bgimg: 'bg_ranshya', bgf: 'brightness(.55) saturate(1.3) hue-rotate(-20deg)', w: '98%' });
  Fx.slam(t.img, 560, 2); Fx.impact({ color: '#ffd0a0', n: 100, px: 14 }); LySound.slash(); Fx.vibe(120);
  await W(1400); t.clear();
}
// 吉松2枚の交互あおり：右に吉松＝「6000 ULTIMATE DRIVE」、左に吉松＝「3000」。速くなって（紫のノイズ）→ 時が止まったようにゆっくり → 決まる
async function yoshiAlt(win) {
  const sc = Fx.scene(null, { bg: 'dark', rays: false, sparkle: false });
  const im = document.createElement('img'); im.alt = ''; im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;'; sc.el.appendChild(im);
  const lab = document.createElement('div'); lab.style.cssText = 'position:absolute;inset:0;pointer-events:none;'; sc.el.appendChild(lab);
  const noise = document.createElement('div'); noise.className = 'pnoise'; sc.el.appendChild(noise);
  const six = () => { im.src = 'yoshi_a.webp'; lab.innerHTML = '<img src="logo_6000gift.webp" alt="" style="position:absolute;left:2%;top:66%;width:62%;transform:translateY(-50%);filter:drop-shadow(0 4px 10px #000)">'; };
  const thr = () => { im.src = 'yoshi_b.webp'; lab.innerHTML = `<div style="position:absolute;right:3%;top:74%;transform:translateY(-50%);display:flex;filter:drop-shadow(0 4px 10px #000)">${Fx.num('3000', 'rd', 13)}</div>`; };
  im.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }], { duration: 7000, fill: 'forwards', easing: 'ease-in' });
  let k = 0, iv = 560; const t0 = performance.now(); LySound.heart();
  while (performance.now() - t0 < 3400) { k++; (k % 2 ? six : thr)(); LySound.tick(); noise.style.opacity = iv < 140 ? .6 : 0; await wait(iv); iv = Math.max(60, iv * 0.83); }
  noise.style.opacity = 0;
  const wal = win ? rnd() < 0.35 : rnd() < 0.04;                // ウォールナット（虹）：6000の期待大
  for (const [j, ms] of [[0, 750], [1, 1050], [2, 1450]]) {
    k++; (k % 2 ? six : thr)(); LySound.heart(); flash(60);
    if (wal && j === 1) { const w = document.createElement('img'); w.src = 'walnut_rb.webp'; w.alt = ''; w.style.cssText = 'position:absolute;right:4%;top:26%;width:22%;'; sc.el.appendChild(w); Fx.slam(w, 360, 1.8); LySound.lamp('rainbow'); }
    await wait(ms);
  }
  (win ? six : thr)(); sc.lab = lab;
  return sc;
}
async function judgeResult(win, sc) {
  if (win) { flash(260); Fx.impact({ n: 140, px: 14 }); LySound.kyuin(); await wait(700); sc.clear(); await big6000(); return; }
  sc.lab.innerHTML = ''; numFx(sc, '3000', { top: '74%', maxH: 28 }); LySound.j3000();
  await W(1100); await sc.out(160);
}
async function yoshiJudge(win) {                                       // 3000の払い出し中に起きる、ふつうのJUDGE
  R.add('judge'); Yaku.set('off'); Fx.base();
  const d = await Fx.dark(700, { beam: true }); LySound.judge();
  showCut('judge_majima'); await d.off(200); shake(8); await W(1000); hideCut();
  await judgeTitle();
  const sc = await yoshiAlt(win);
  await judgeResult(win, sc);
  Yaku.set('on'); return win;
}

// RUSH中の当たり1回：（保留・即当り）→ V入賞 → 暗転 → 750（そのまま・速く）／3000以上（役物落下・青く光る＝モードBが分かる瞬間）
async function rushHit(o, e) {
  const pre = o.test ? TF.pre : pickPre(); TF.pre = null;
  // 750→昇格（3000以上の「そのまま」の当たりの10%）：750に見せてから化ける。本当の750では出ない
  let promo = testMode && TF.promo ? TF.promo : null; TF.promo = null;
  if (!promo && !o.test && o.kind !== 'A' && (o.route === 'plain' || o.route === 'direct') && rnd() < 0.10) promo = o.kind === 'UD' ? 'ud' : '3000';
  if (promo) { o.num = [1, 2, 4, 6][Math.floor(rnd() * 4)]; o.dankon = null; }
  const big = o.kind !== 'A' && o.route !== 'walnut' && !promo;
  // SSS：3000以上でモードBへ行く当たりの一部（モードB濃厚）
  if (big && o.next === 'B' && (testMode && TF.sss ? true : !o.test && rnd() < 0.25)) o.num = 'S'; TF.sss = false;
  await preHit(o, e, pre);
  LySound.vin(); flash(160); await W(TM.v);
  if (big && rnd() < 0.08) { hintNavi(); await W(450); }
  if ((o.route === 'judge_ok' || o.route === 'judge_ng') ? rnd() < 0.25 : big && rnd() < 0.015) { hintDango(); await W(400); }
  if (o.route === 'freeze') {                                   // チンアナゴフリーズ（UD濃厚）
    const d = await Fx.dark(1600, { beam: true }); LySound.freeze();
    showCut('chin_fish', { clear: true, y: 22 }); await d.off(200); LySound.chinGlow(); Stage.burst(60);
    $('cut').querySelector('.cimg').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2) drop-shadow(0 0 30px #fff36b)' }], { duration: 500, iterations: 4, direction: 'alternate' });
    await W(2000); hideCut(); R.add('freeze');
  }
  // 当たり → 暗転（3000以上は少し長く溜める）
  const dk = await Fx.dark(big ? 460 : 200, { beam: false, fade: 80 }); LySound.puchun();
  spinVisual(false); setDigits(o.num, o.num, o.num); reels.forEach(r => r.classList.remove('lock')); dk.remove();
  reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  let ud = 0;
  const goUD = async (op) => { ud = await ultimate(o, op); };
  if (!big) {
    // ---- 750（＋ウォールナット・昇格）：テンポよく。虹の背景は付ける ----
    setBg2('bg_rainbow'); LySound.stHit(); Stage.burst(70); flash(140); lamp('green', 900);
    showCut('logo_750', { clear: true });
    const nw = testMode && TF.wal2 ? 2 : o.kind !== 'A' ? 0 : o.next === 'B' ? (rnd() < 0.40 ? 2 : rnd() < 0.33 ? 1 : 0) : (rnd() < 0.05 ? 1 : 0); TF.wal2 = false;
    await W(260);
    for (let i = 0; i < nw; i++) { Fx.pop('walnut_em.webp', { x: 82, y: 40, w: 22, ms: 420, glow: '#ffd54a' }); LySound.lamp('red'); await W(480); }
    await W(Math.max(0, TM.l750 - 260 - nw * 480));
    if (promo === '3000') {                                     // 銃痕 → 白チカ → 役物落下で3000
      Fx.pop('dankon_img.webp', { x: 50, y: 50, w: 46, ms: 600 }); LySound.shot(1.2); shake(12); await W(500);
      for (let i = 0; i < 2; i++) { flash(120); LySound.tick(); await W(170); }
      hideCut(); R.add('promo'); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home();
      await get3000(); payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); setBg2(null); return;
    } else if (promo === 'ud') {                                // 虹チカ → 虹のウォールナット → UD
      for (let i = 0; i < 3; i++) { Fx.impact({ color: ['#ff4f6e', '#59ff8a', '#33e1ff'][i], n: 30, px: 6 }); LySound.tick(); await W(170); }
      hideCut(); const sc = Fx.scene('walnut_rb.webp', { bgimg: 'bg_rb_burst', w: '60%' }); Fx.slam(sc.img, 500, 2); LySound.alarm(); Fx.vibe(200);
      await W(1300); sc.clear(); R.add('promo'); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home();
      await goUD();
    } else hideCut();
    if (o.route === 'walnut' || o.route === 'walnut_ng') {
      R.add('walnut'); const d = await Fx.dark(600, { beam: false }); LySound.puchun();       // 750 のあとに暗転 → ウォールナットを撃て
      const ws = Fx.scene('walnut_em.webp', { bgimg: 'bg_blue_target', bgf: 'brightness(.5)', w: '48%', y: '58%' }); d.remove(); Fx.slam(ws.img, 420, 1.8); shake(6);
      const tx = document.createElement('div'); tx.style.cssText = 'position:absolute;left:0;right:0;top:28%;text-align:center;font-size:8.5cqw;font-weight:900;'; tx.innerHTML = T('ウォールナットを撃て!!', 'rdt'); ws.el.appendChild(tx);
      await W(500); await pushWait(o.route === 'walnut' && rnd() < 0.35 ? 'gold' : 'normal');
      for (let i = 0; i < 3; i++) { LySound.shot(1.2); flash(110); shake(10); Fx.pop('dankon_img.webp', { x: 30 + rnd() * 40, y: 42 + rnd() * 30, w: 24, ms: 900 }); await wait(170); }
      if (o.route === 'walnut') {
        ws.img.src = 'walnut_rb.webp'; Fx.slam(ws.img, 420, 1.6); Fx.impact({ n: 120, px: 12 }); LySound.ud(); tx.innerHTML = T('命中!!', 'rbt');
        await W(1000); ws.clear(); await Yaku.drop(true, 'bg_blue_target'); await Yaku.rise(); Yaku.home(); await goUD();
      } else {
        ws.img.animate([{ transform: 'translate(-50%,-50%) rotate(-8deg)' }, { transform: 'translate(-50%,-50%) rotate(8deg)' }], { duration: 90, iterations: 6, direction: 'alternate' });
        LySound.pushNg(); tx.innerHTML = T('かわされた…', 'blt'); await W(800); await ws.out(160);
      }
    }
    if (!ud) { payRush(SPEC.PAY.A, SPEC.GAIN.A); addHist('750'); R.add('n750'); }
    setBg2(null);
  } else {
    // ---- 3000以上：役物が落ちて青く光る（ここでモードBが分かる）----
    LySound.stHit(); await Yaku.drop(true, 'bg_blue_target'); drawDankon(null); await Yaku.rise(); Yaku.home();
    if (o.num === 'S') {                                        // SSS：虹の背景＋図柄の上に Congratulations!（モードB濃厚）
      setBg2('bg_rb_party'); R.add('sss');
      setTimeout(() => { const c = document.createElement('img'); c.src = 't_congrats.webp'; c.alt = ''; c.style.cssText = 'position:absolute;left:50%;top:80%;width:98%;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.7));';
        $('fx').appendChild(c); Fx.slam(c, 520, 1.9); LySound.ud(); lamp('rainbow', 1800); setTimeout(() => c.remove(), 1900); }, 1000);
      await bigZugara('S', 3000);
    } else await bigZugara(o.num, 1700);                         // 役物が上がったら、そろった図柄をドン
    if (o.route === 'direct' || o.route === 'freeze') await goUD();          // 突発6000
    else if (o.route === 'plain') await get3000();
    else if (o.route === 'six_ok' || o.route === 'six_ng' || o.route === 'latent') {
      await cut('logo_3000', TM.l3000 * PACE, { clear: true });                    // 3000 → 発展して6000ジャッジ
      if (await sixJudge(o.route === 'six_ok')) await goUD({ six: false });
      if (o.route === 'latent') R.add('latent');
    } else if (o.route === 'judge_ok' || o.route === 'judge_ng') {
      await get3000();                                                       // 3000の払い出し中に、真島強襲究極JUDGE
      if (await yoshiJudge(o.route === 'judge_ok')) { R.add('judgeOk'); await goUD({ six: false }); }
    }
    if (!ud) { payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); }
  }
  if (ud) { RS.udN++; RS.udBest = Math.max(RS.udBest, ud); R.pushLog(`ULTIMATE DRIVE ${fmt(ud)}個`, 'pos'); }
}

// ---- ULTIMATE DRIVE：6000 → 虹の「始まりだ」→ 右を狙え → START → 上乗せジャッジ（ラウンド消化）----
//   op.six：6000（神からのギフト）を見せる（6000ジャッジ・JUDGEで見せ済みなら false）
async function ultimate(o, op = {}) {
  Fx.base(); setBg2('bg_rainbow'); Stage.set('rush');
  if (op.six !== false) await big6000();
  payRush(SPEC.PAY.B6000, SPEC.GAIN.B6000);
  const g = Fx.scene('logo_udget.webp', { bgimg: 'bg_rb_party', w: '96%' }); Fx.slam(g.img, 560, 2); Fx.impact({ n: 120, px: 10 }); LySound.ud();   //「始まりだ」は真島の上乗せだけ
  await W(1000); await g.out(150);
  await udStartScene();
  return udRounds(SPEC.PAY.B6000, o.loops);
}
// 上乗せジャッジ：残りラウンド（銃弾 or 団子）を一気に消化。テンポ重視で1ラウンド約0.23秒
//   ・違和感（虹に光る銃弾・団子）→ 役物落下＋虹背景で「＋3000」（＋6000＝上乗せ2回ぶんをまとめて）
//   ・入賞時の突発暗転 →「うわのせ」の看板 → たきなのパフェ「どうです!」→「3000 ボーナスです!」
//   ・何もなく駆け抜けたら → 暗転 → TOTAL（浴衣と花火）
//   出玉は今までどおり：上乗せ1回につき3000（loops 回）
async function udRounds(sum, loops) {
  const style = rnd() < 0.5 ? 'bullet' : 'dango', ICON = style === 'bullet' ? 'bullet' : 'dango_green';
  const sc = Fx.scene(null, { bgimg: 'bg_rb_burst', bgf: 'brightness(.4) saturate(1.1)' });
  const H = document.createElement('div'); H.className = 'udh'; sc.el.appendChild(H);
  H.innerHTML = `<div class="udLyco"><img src="fr_lyco.webp" alt=""><span class="n">${Fx.num(RS.bonus, 'gd', 5)}</span></div>
    <div class="udCnt"></div><div class="udTot"><img src="t_total.webp" alt=""><span class="n"></span></div>
    <div class="udIcons ${style}"></div><div class="udBig"></div><img class="udPlus" src="t_plus3000.webp" alt="">`;
  const q = (c) => H.querySelector(c);
  let target = sum, paid = sum - SPEC.PAY.UD;
  const setCnt = () => { q('.udCnt').innerHTML = Fx.num(`${paid}/${target}`, 'gd', 4.4); q('.udTot .n').innerHTML = Fx.num(fmt(RS.total), 'rd', 6); };
  const setBig = (n) => { const b = q('.udBig'); b.innerHTML = Fx.num(n, 'rd', 34); b.animate([{ transform: 'translate(-50%,-50%) scale(1.18)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 180 }); };
  const fill = () => { q('.udIcons').innerHTML = Array.from({ length: 10 }, () => `<img src="${ICON}.webp" alt="">`).join(''); };
  for (let i = 0; ; i++) {
    const win = i < loops;
    const dbl = win && loops - i >= 2 && (testMode && TF.udDbl ? true : rnd() < 0.3); TF.udDbl = false;
    const totsu = win && (testMode && TF.udTotsu ? true : rnd() < 0.35); TF.udTotsu = false;
    const at = 1 + Math.floor(rnd() * 5);                      // 何ラウンド目で起きるか（1〜5）
    const fire = totsu ? at + 2 : at + 2 + Math.floor(rnd() * 2);  // 違和感の2〜3ラウンド後に上乗せ
    fill(); let left = 10; setBig(left); setCnt(); paid = Math.max(paid, target - SPEC.PAY.UD);
    await W(i === 0 ? 600 : 350);
    let hit = false;
    for (let r = 0; r < 10; r++) {
      left--; paid = Math.min(target, paid + SPEC.PAY.UD / 10);
      const ic = q('.udIcons').children[r];
      if (ic) { if (style === 'dango') ic.src = 'dango_stick.webp'; else ic.classList.add('gone'); ic.classList.remove('iwa'); }
      setBig(left); setCnt(); LySound.tick();
      if (win && !totsu && r === at) {                            // 違和感：まだ残っている1本が虹に光る
        const k = Math.min(9, r + 1 + Math.floor(rnd() * Math.max(1, 9 - r))); const t = q('.udIcons').children[k]; if (t) t.classList.add('iwa');
        LySound.lamp('rainbow'); flash(90); await wait(650);     // 一瞬止めて光らせる
      }
      if (win && r === Math.min(9, fire)) { hit = true; break; }
      await wait(450);
    }
    if (!hit) break;
    const add = dbl ? 2 : 1, amt = SPEC.PAY.UD * add;
    if (totsu) await uwanose(amt); else await iwakanUp(amt);
    for (let j = 0; j < add; j++) payRush(SPEC.PAY.UD, SPEC.GAIN.UD);
    sum += amt; target += amt; i += add - 1; R.add('uwanose', add);
  }
  LySound.end(); const d = await Fx.dark(420, { beam: false, fade: 120 }); sc.clear(); d.remove();
  await udTotal(sum);
  return sum;
}
async function iwakanUp(amt) {                                         // 違和感 → 役物落下 ＋ 虹背景で上乗せ（数字で）
  LySound.kyuin(); await W(250);
  const p = Yaku.drop(true, 'bg_rb_burst');
  const sc = Fx.scene(null, { bgimg: 'bg_rb_burst' });
  await wait(300); numFx(sc, '+' + amt, { top: '62%', maxH: 30, big: amt > 3000 }); LySound.ud(); lamp('rainbow', 1600);
  await p; await W(500); await Yaku.rise(); Yaku.home(); await sc.out(150);
}
async function uwanose(amt) {                                          // 入賞時の突発暗転：うわのせ → パフェ「どうです!」→「3000 ボーナスです!」
  const d = await Fx.dark(520, { beam: false, fade: 40 }); LySound.puchun(); Fx.vibe(80);
  const s1 = Fx.scene(null, { bg: 'repeating-linear-gradient(90deg,#2a190d 0 60px,#3a2413 60px 120px),#2a190d', rays: false, sparkle: false }); d.remove();
  const sign = s1.add('sign_uwanose.webp', 'top:50%;width:100%;');
  sign.animate([{ transform: 'translate(-50%,-260%) rotate(-6deg)' }, { transform: 'translate(-50%,-44%) rotate(3deg)', offset: .6 }, { transform: 'translate(-50%,-52%) rotate(-1.5deg)', offset: .8 }, { transform: 'translate(-50%,-50%) rotate(0)' }], { duration: 760, easing: 'ease-out', fill: 'forwards' });
  LySound.gashan(); setTimeout(() => { shake(8); LySound.kyuin(); }, 450);
  await W(1400); s1.clear();
  const s2 = Fx.scene(null, { bgimg: 'bg_parfait' }); LySound.jingle('takina');
  const tt = s2.add('t_doudesu.webp', 'top:20%;width:96%;'); Fx.slam(tt, 440, 1.8); Fx.impact({ color: '#ffe7a0', n: 50, px: 6 });
  await W(700);
  const f1 = s2.add('fuki_hot.webp', 'top:55%;left:26%;width:50%;'); Fx.slam(f1, 300, 1.6); LySound.tick(); await W(320);
  const f2 = s2.add('fuki_premium.webp', 'top:53%;left:74%;width:50%;'); Fx.slam(f2, 300, 1.6); LySound.tick(); await W(450);
  numFx(s2, amt, { top: '73%', maxH: 24, big: amt > 3000 });
  const b = s2.add('t_bonusdesu.webp', 'top:90%;width:84%;'); Fx.slam(b, 420, 1.4);
  Fx.impact({ n: 120, px: 9 }); LySound.ud(); lamp('rainbow', 1600);
  await W(1700); await s2.out(150);
}

// 上乗せ潜伏の発覚（真島強襲究極JUDGE）
//   突然暗転 →「上乗せは…」→「まだ終わらねぇ…」→ 緑の「始まりだ」→ プチュン → 真島「さあ、心のままに撃て！」→ 役物落下＋銃弾乱射
//   → JUDGE → 吉松2枚の交互あおり → 3000（隠していた残りだけ）or 6000（残り3000＋上乗せ3000）→ 虹の「始まりだ」→ 9000 → TOTAL → 上乗せジャッジへ
async function reveal() {
  const L = RS.latent; spinVisual(false); Yaku.set('off');
  R.add('n3000', -1); R.add('judge'); RS.udN++;
  const d = await Fx.dark(650, { beam: false, fade: 40 }); Fx.base(); LySound.puchun(); Fx.vibe(100);
  const s1 = Fx.scene('t_uwanosewa.webp', { bgimg: 'bg_uzu', w: '92%' }); d.remove(); Fx.slam(s1.img, 440, 1.6); LySound.heart(); await W(1150); s1.clear();
  const s2 = Fx.scene('t_madaowaranee.webp', { bgimg: 'bg_uzu', w: '96%' }); Fx.slide(s2.img, 380); Fx.impact({ color: '#e9b8ff', n: 40, px: 8 }); LySound.alarm(); await W(1250); s2.clear();
  await hajimari(false);
  const d2 = await Fx.dark(900, { beam: false, fade: 30 }); LySound.puchun();
  const s3 = Fx.scene('majima_utte.webp', { bgimg: 'bg_ranshya', bgf: 'brightness(.35)', w: '100%' }); d2.remove(); Fx.slam(s3.img, 600, 1.6); Fx.impact({ color: '#ff4a1c', n: 90, px: 15 }); Fx.vibe([120, 60, 120]);
  await W(1500); s3.clear();
  // 役物落下（ビカビカ）＋ 銃弾乱射
  const s4 = Fx.scene(null, { bgimg: 'bg_ranshya' });
  Yaku.set('rb'); Yaku.el.classList.add('drop'); $('cab').classList.add('hitrb'); LySound.gashan(); lamp('rainbow', 2000);
  for (let i = 0; i < 9; i++) { LySound.shot(1 + rnd() * .3); flash(70); shake(7); if (i % 2) Fx.pop('dankon_img.webp', { x: 15 + rnd() * 70, y: 25 + rnd() * 55, w: 26, ms: 900 }); await W(140); }
  await W(450); await Yaku.rise(); Yaku.home(); Yaku.set('off'); s4.clear();
  await judgeTitle();
  const more = L.loops > 0;
  const sc = await yoshiAlt(more);
  let sum = SPEC.PAY.B3000;
  if (more) {
    flash(260); Fx.impact({ n: 140, px: 14 }); await wait(700); sc.clear(); await big6000();
    payRush(SPEC.PAY.UD * 2, SPEC.GAIN.UD * 2); sum += SPEC.PAY.UD * 2;          // 6000＝残り3000＋上乗せ3000
    setBg2('bg_rainbow'); await hajimari(true); await rotNum(sum); await udTotal(sum, false);
    sum = await udRounds(sum, L.loops - 1);
  } else {
    await judgeResult(false, sc); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD;   // 残り3000
    await udTotal(sum);
  }
  RS.udBest = Math.max(RS.udBest, sum); R.pushLog(`上乗せ潜伏 発覚（${L.n}回転目）ULTIMATE DRIVE ${fmt(sum)}個`, 'pos');
  Yaku.set('on');
}

function titleOf(total) { return TITLES.filter(t => total >= t[0]).pop()[1]; }
let resultClose = null;
function showResult(r) {
  return new Promise(res => {
    $('rsTotal').textContent = fmt(r.total); $('rsTtl').textContent = titleOf(r.total);
    $('rsBest').style.display = r.best ? 'block' : 'none'; $('rsBadge').style.display = r.udBest ? 'block' : 'none';
    $('rsHist').innerHTML = RS.hist.map(x => `<span class="${x.cls || ''}">${esc(x.label)}</span>`).join('');
    $('rsBonus').textContent = r.bonus + '回'; $('rsB').textContent = r.reachedB + '回'; $('rsUd').textContent = r.udBest ? fmt(r.udBest) + '個' : '-';
    $('rsNet').textContent = fmt(r.gain) + '玉';
    $('result').style.display = 'flex'; LySound.result();
    const close = () => { $('result').style.display = 'none'; $('rsClose').removeEventListener('click', close); resultClose = null; res(); };
    resultClose = close; $('rsClose').addEventListener('click', close);
    if (testMode && autoPush) setTimeout(() => { if (resultClose === close) close(); }, 1500);
  });
}

// =========================================================================
// 操作（リゼロと同じ：下のドックは常に表示）
// =========================================================================
function setControls() {
  const busy = phase === 'PRESENT' || phase === 'RPRESENT';
  $('normalControls').style.display = phase === 'NORMAL' ? 'grid' : 'none';
  $('rushControls').style.display = phase === 'RUSH' ? 'grid' : 'none';
  const bn = $('busyNotice'); bn.style.display = busy ? 'flex' : 'none';
  bn.classList.toggle('push', !!pushResolve); bn.textContent = pushResolve ? '👆 右のボタンを押せ!!' : '🔥 演出中…液晶にご注目ください！ 🔥';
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
    setDigits(r7(), r7(), r7()); $('stTitle').textContent = `${fmt(G.cur)} 回転`;
  }, 36);
}
function startRushAuto() {
  if (phase !== 'RUSH') return;
  clearInterval(autoTimer); autoMode = 'RUSH'; setControls(); spinVisual(true);
  autoTimer = setInterval(() => { if (phase !== 'RUSH') return; const ev = rushStep(); if (ev !== 'MISS') { spinVisual(false); rushEvent(ev); } else setDigits(r7(), r7(), r7()); }, 80);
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
    spinVisual(true); setDigits(r7(), r7(), r7()); $('stTitle').textContent = `${fmt(G.cur)} 回転`; $('stSub').textContent = '連続回転中';
  } else if (phase === 'RUSH') {
    const ev = rushStep(); if (ev !== 'MISS') { stopHold(true); rushEvent(ev); return; } spinVisual(true); setDigits(r7(), r7(), r7());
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
$('bOne').addEventListener('click', () => { LySound.unlock(); oneSpin(); });
$('bAutoSb').addEventListener('click', () => { LySound.unlock(); if (autoMode === 'SAKIBARE') { stopAuto(); spinVisual(false); randomMiss(); return; } startAuto('SAKIBARE'); });
$('bAutoHit').addEventListener('click', () => { LySound.unlock(); if (autoMode === 'HIT') { stopAuto(); spinVisual(false); randomMiss(); return; } startAuto('HIT'); });
$('bRush1').addEventListener('click', () => { LySound.unlock(); rushOne(); });
$('bRushAuto').addEventListener('click', () => { if (autoMode === 'RUSH') { stopAuto(); spinVisual(false); return; } startRushAuto(); });
$('bRushSkip').addEventListener('click', () => rushSkip());
// 液晶のどこをタップしても PUSH を押せる（液晶のボタンにもタッチが効く）
$('lcdFrame').addEventListener('pointerdown', (e) => { if (!pushResolve) return; e.preventDefault(); LySound.unlock(); pushResolve(); holdLock = false; });
function lampCheck() { if (phase === 'RUSH' && RS.lampReady && !pushResolve) { setLampReady(false); lamp(S.pickLamp(RS.mode, rnd), 1600); return true; } return false; }
$('btnWrap').addEventListener('click', () => { LySound.unlock(); if (pushResolve) { pushResolve(); return; } if (resultClose) { resultClose(); return; } lampCheck(); });
// リセット（誤タップ防止の2段階）：今回のセッションだけ0に戻す。通算の記録は残る
(() => {
  const b = $('bResetPlay'); let armed = 0, tm = null;
  b.addEventListener('click', () => {
    if (phase !== 'NORMAL') return;
    const now = Date.now();
    if (!armed) { armed = now; b.textContent = 'もう一度で実行'; b.classList.add('armed'); tm = setTimeout(() => { armed = 0; b.textContent = 'リセット'; b.classList.remove('armed'); }, 2500); return; }
    if (now - armed < 400) return;
    clearTimeout(tm); armed = 0; b.textContent = 'リセット'; b.classList.remove('armed');
    stopAuto(); R.sync(G);
    Object.assign(G, { balls: 0, invest: 0, cur: 0, spins: 0, lastV: 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0 });
    R.flush(); setDigits(7, 3, 7); lcdStatus('STANDBY', 'リセットしました'); drawAll(); toast('今回の分をリセットしました（通算の記録は残っています）');
  });
})();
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
  let tab = 'hist', per = 'day';
  const hm = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function recent() {
    const rs = R.data.rushes.slice(0, 30), lg = R.data.log;
    return `<div class="h4">RUSH履歴（直近30回）</div><div class="list">${rs.length ? rs.map(r => `<div><span><b class="num">${fmt(r.total)}</b>個　${r.bonus}連${r.ud ? `・UD ${fmt(r.ud)}` : ''}${r.hist ? `<br><span class="sub">${esc(r.hist)}</span>` : ''}</span><span class="sub">${esc(KIND[r.k] || '')}　${hm(r.t)}</span></div>`).join('') : '<div class="empty">まだRUSHの記録がありません</div>'}</div>
      <div class="h4">ログ</div><div class="list">${lg.length ? lg.map(x => `<div><span class="${esc(x.cls || '')}">${esc(x.txt)}</span><span class="sub">${hm(x.t)}</span></div>`).join('') : '<div class="empty">まだ記録がありません</div>'}</div>`;
  }
  function my() {
    const L = R.data.life, b = per === 'day' ? R.today() : per === 'month' ? R.month() : L.all;
    const c = (k, v, cls = '') => `<div class="cell"><i>${k}</i><b class="num ${cls}">${v}</b></div>`;
    const rate = b.used > 0 ? (b.spins / (b.used / 250)).toFixed(1) : '-';
    const cells = [
      c('総回転', fmt(b.spins)), c('初当たり', b.hits ? `${fmt(b.hits)}（1/${(b.spins / b.hits).toFixed(0)}）` : '0'), c('RUSH', fmt(b.rushes)),
      c('RUSH突入率', b.hits ? Math.round(b.rushes / b.hits * 100) + '%' : '-'), c('投資', fmt(b.invest) + '円'), c('収支（等価）', yen(b.profit), b.profit > 0 ? 'pos' : b.profit < 0 ? 'neg' : ''),
      c('実測回転率', rate), c('平均TOTAL', b.rushes ? fmt(b.disp / b.rushes) : '-'), c('最高TOTAL', fmt(b.maxTotal)),
      c('UD突入', fmt(b.udN)), c('UD最大', b.udMax ? fmt(b.udMax) : '-'), c('最大ハマり', fmt(b.maxHama)),
      c('先バレ', b.sb ? `${fmt(b.sb)}（当たり ${Math.round(b.sbHit / b.sb * 100)}%）` : '0'), c('750／3000', `${fmt(b.n750)}／${fmt(b.n3000)}`), c('JUDGE成功', b.judge ? `${fmt(b.judgeOk)}／${fmt(b.judge)}` : '0')
    ].join('');
    const days = Object.keys(L.days).sort().reverse().slice(0, 14);
    const dayRows = days.map(k => { const d = L.days[k]; return `<div><span>${k.slice(5).replace('-', '/')}　<span class="sub">${fmt(d.spins)}回転・RUSH ${d.rushes}</span></span><b class="num ${d.profit > 0 ? 'pos' : d.profit < 0 ? 'neg' : ''}">${yen(d.profit)}</b></div>`; }).join('');
    const seg = (k, t) => `<button data-per="${k}" class="${per === k ? 'on' : ''}">${t}</button>`;
    return `<div class="seg">${seg('day', '今日')}${seg('month', '今月')}${seg('all', '通算')}</div><div class="grid3">${cells}</div>
      <div class="h4">日別の収支（直近14日）</div><div class="list">${dayRows || '<div class="empty">まだ記録がありません</div>'}</div>
      <p class="small">初当たりの内訳：Premium ${fmt(b.prem)}／First ${fmt(b.first)}／Lycoris ${fmt(b.lyco)}（成功 ${fmt(b.lycoOk)}）／チンアナゴ ${fmt(b.chin)}（昇格 ${fmt(b.chinUp)}）</p>`;
  }
  function ttl() {
    const best = R.data.life.all.maxTotal;
    const rows = TITLES.map(([n, name]) => { const got = best >= n && (n > 0 || R.data.life.all.rushes > 0); return `<div class="ttlRow ${got ? '' : 'lock'}"><span class="badge">${got ? esc(name) : '？？？'}</span><span class="cond">RUSHのTOTAL ${fmt(n)}以上${got ? '　✔' : ''}</span></div>`; }).join('');
    return `<p class="small" style="margin-top:0">RUSH 1回のTOTALで決まる称号です。いちばん良かったRUSH：<b class="num" style="color:#ffd54a">${fmt(best)}</b></p><div class="list">${rows}</div>`;
  }
  function render() {
    document.querySelectorAll('#dataTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('dataBody').innerHTML = tab === 'hist' ? `<div class="list">${histRows(R.data.hist.slice(0, 100))}</div>` : tab === 'recent' ? recent() : tab === 'my' ? my() : ttl();
  }
  $('dataTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; LySound.cursor(); render(); });
  $('dataBody').addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (!b) return; per = b.dataset.per; render(); });
  return { render };
})();
$('dataTabs').insertAdjacentHTML('afterbegin', '<button data-tab="hist">📜 履歴</button>');
document.querySelector('#dataTabs [data-tab="recent"]').classList.remove('on');

function openModal(id) { $(id).classList.add('open'); pressEnd(); }
function closeModal(el) { el.classList.remove('open'); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(m); }));
$('bData').addEventListener('click', () => { DataView.render(); openModal('mData'); });
$('bSet').addEventListener('click', () => { paintSettings(); openModal('mSet'); });

// =========================================================================
// ⚙️ 設定
// =========================================================================
const SB_NOTE = { none: '先バレなし', chisato: '変動開始時に告知。信頼度 約40%（虹は大当り＋RUSH）', takina: '信頼度 約25%。当たればRUSH', mizuki: '信頼度 約15%。段階が上がるほど熱い', kurumi: 'RUSHになる当たりだけを派手に告知', robota: '信頼度 約15%。この変動の秒数を告知', majima: '信頼度 約40%。チャンスアップが出れば…', ct: '何かしらの大当りを告知' };
function buildSbSel() {
  const s = $('sbSel'); s.innerHTML = '';
  const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
  add('none', 'なし');
  Object.entries(S.SB).forEach(([k, c]) => { if (!c.hidden || R.data.set.secret) add(k, c.name + (c.hidden ? '（シークレット）' : '')); });
  if (!s.querySelector(`option[value="${R.data.set.sb}"]`)) R.data.set.sb = 'chisato';
  s.value = R.data.set.sb; $('sbNote').textContent = SB_NOTE[R.data.set.sb] || '';
}
const UD_OPT = [['def', 'デフォルト', 'いろいろな見せ方が出ます'], ['up', '告知アップ', '煽りが増えます（6000煽り・JUDGE・銃撃）'], ['quiet', 'ひっそり', '煽りが少なく、いきなり告知が多め'],
  ['ikkei', '一撃入魂', 'ULTIMATE DRIVE の上乗せを最後に1回でまとめて告知'], ['majima', '究極真島', 'モードBの当たりはほぼ毎回 真島強襲究極JUDGE。何かが起きやすい…？']];
function buildUdSel() {
  const s = $('udSel'); s.innerHTML = UD_OPT.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  s.value = R.data.set.ud || 'def'; $('udNote').textContent = (UD_OPT.find(x => x[0] === s.value) || UD_OPT[0])[2];
}
$('udSel').addEventListener('change', () => { R.data.set.ud = $('udSel').value; R.flush(); buildUdSel(); });
$('sbSel').addEventListener('change', () => { R.data.set.sb = $('sbSel').value; R.flush(); $('sbNote').textContent = SB_NOTE[R.data.set.sb] || ''; });
(() => {   // 隠し：「先バレキャラ」の見出しを10秒長押しで、真島・千束&たきなが選べる（実機の隠しコマンドと同じ）
  let t = null; const h = $('sbHead');
  h.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(() => { if (!R.data.set.secret) { R.data.set.secret = true; R.flush(); buildSbSel(); LySound.lamp('rainbow'); toast('シークレットキャラが選べるようになりました', 3000); } }, 10000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h.addEventListener(ev, () => clearTimeout(t)));
})();
function paintSettings() {
  buildSbSel(); buildUdSel();
  $('bMute').textContent = LySound.muted ? '🔇 全音：OFF（消音中）' : '🔊 全音：ON';
  $('slVol').value = Math.round(LySound.volume * 100); $('vVol').textContent = Math.round(LySound.volume * 100) + '%';
  const g = AudioEQ.get(), f = (v) => (v > 0 ? '+' : '') + v + 'dB';
  [['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => { $(s).value = g[k]; $(v).textContent = f(g[k]); });
  $('rotSel').value = R.data.set.rot;
  $('bAutoPush').textContent = autoPush ? 'PUSH自動：ON' : 'PUSH自動：OFF'; $('bAutoPush').classList.toggle('on', autoPush);
  paintTestBox();
}
// 音量・イコライザーは −／＋ ボタン（スクロール中に指が触れて変わらないように）
['slVol', 'eqLow', 'eqMid', 'eqHigh'].forEach(id => {
  const r = $(id); r.style.display = 'none';
  const mk = (txt, d) => { const b = document.createElement('button'); b.className = 'btn step'; b.textContent = txt; b.type = 'button';
    b.addEventListener('click', () => { const st = +r.step || 1, v = Math.max(+r.min, Math.min(+r.max, +r.value + d * st)); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); });
    return b; };
  r.parentNode.insertBefore(mk('−', -1), r); r.parentNode.appendChild(mk('＋', 1));
});
$('bMute').addEventListener('click', () => { LySound.toggleMute(); paintSettings(); });
$('slVol').addEventListener('input', () => { LySound.setVolume($('slVol').value / 100); $('vVol').textContent = $('slVol').value + '%'; });
$('slVol').addEventListener('change', () => LySound.coin(4));
[['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => $(s).addEventListener('input', () => { AudioEQ.set(k, +$(s).value); const x = +$(s).value; $(v).textContent = (x > 0 ? '+' : '') + x + 'dB'; }));
$('bSndReset').addEventListener('click', () => { ['low', 'mid', 'high'].forEach(k => AudioEQ.set(k, 0)); LySound.setVolume(0.8); paintSettings(); LySound.hit(); });
(() => {
  const s = $('rotSel'), add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
  add('day', '日替わり（おすすめ）'); for (let v = 13; v <= 21; v++) add(String(v), `固定 ${v}回`);
  s.addEventListener('change', () => { R.data.set.rot = s.value; R.flush(); toast(s.value === 'day' ? '回転率：日替わり' : `回転率：固定 ${s.value}回`); });
})();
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
  if (r.ok) { G = R.data.g; drawAll(); }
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
const TESTS = {
  normal: [
    ['先バレ 千束', { k: 'MISS' }, 'chisato'], ['先バレ 千束（虹）', { k: 'FIRST', startMode: 'B' }, 'chisato_rb'], ['先バレ たきな', { k: 'LYCORIS', ok: true }, 'takina'],
    ['先バレ ミズキLv4', { k: 'LYCORIS', ok: true }, 'mizuki_4'], ['先バレ クルミ', { k: 'LYCORIS', ok: true }, 'kurumi'], ['先バレ ロボ太', { k: 'MISS' }, 'robota'],
    ['先バレ 真島SU', { k: 'LYCORIS', ok: true }, 'majima_su'], ['千束&たきな（虹）', { k: 'FIRST', startMode: 'B' }, 'ct_rb'], ['7テンパイ', { k: 'FIRST', startMode: 'B' }, 'none']
  ],
  hit: [
    ['Premium', { k: 'PREMIUM', startMode: 'B' }], ['First（7揃い）', { k: 'FIRST', startMode: 'B' }], ['チャレンジ成功（A）', { k: 'LYCORIS', ok: true, startMode: 'A' }],
    ['チャレンジ成功（B）', { k: 'LYCORIS', ok: true, startMode: 'B' }], ['チャレンジ失敗', { k: 'LYCORIS', ok: false }], ['チンアナゴ昇格', { k: 'CHIN', up: true }], ['チンアナゴ昇格せず', { k: 'CHIN', up: false }]
  ],
  rush: [
    ['750', { kind: 'A', route: 'plain' }], ['750→銃撃ハズレ', { kind: 'A', route: 'walnut_ng' }], ['3000', { kind: 'B3000', six: false, route3: 'plain' }],
    ['6000ジャッジ→3000', { kind: 'B3000', six: false, route3: 'six_ng' }], ['JUDGE（吉松）→3000', { kind: 'B3000', six: false, route3: 'judge_ng' }], ['UD（突発6000）', { kind: 'UD', six: true, route: 'direct', loops: 1 }],
    ['6000ジャッジ→UD', { kind: 'UD', six: true, route: 'six_ok', loops: 1 }], ['JUDGE→UD', { kind: 'UD', six: true, route: 'judge_ok', loops: 2 }], ['JUDGE 6000or6000', { kind: 'UD', six: true, route: 'judge_ok', j66: true, loops: 0 }],
    ['銃撃→UD', { kind: 'UD', six: true, route: 'walnut', loops: 1 }], ['フリーズ→UD', { kind: 'UD', six: true, route: 'freeze', loops: 3 }], ['RUSHを終わらせる', null]
  ],
  yokoku: [
    ['カウントダウン即当り', { kind: 'B3000', six: false, route3: 'plain' }, { pre: 'cd' }], ['画面破り即当り', { kind: 'UD', six: true, route: 'direct', loops: 1 }, { pre: 'break' }],
    ['図柄ロック', { kind: 'A', route: 'plain' }, { pre: 'lock' }], ['ST違和感', { kind: 'B3000', six: false, route3: 'plain' }, { pre: 'iwakan' }],
    ['スマホ先読み→当り', { kind: 'B3000', six: false, route3: 'six_ng' }, { inject: { phone: true } }], ['金保留→当り', { kind: 'A', route: 'plain' }, { inject: { show: 'gold', col: 'gold' } }],
    ['保留変化（赤）→当り', { kind: 'B3000', six: false, route3: 'judge_ng' }, { hold: 'red' }], ['ギンちゃん保留', { kind: 'UD', six: true, route: 'direct', loops: 2 }, { inject: { show: 'gin', col: 'gin' } }],
    ['750→3000昇格', { kind: 'B3000', six: false, route3: 'plain' }, { promo: '3000' }], ['750→UD昇格', { kind: 'UD', six: true, route: 'direct', loops: 1 }, { promo: 'ud' }],
    ['ウォールナット2回（モードB示唆）', { kind: 'A', route: 'plain', nextB: true }, { wal2: true }], ['SSS（モードB濃厚）', { kind: 'B3000', six: false, route3: 'plain', nextB: true }, { sss: true }],
    ['UD 上乗せ（違和感）', { kind: 'UD', six: true, route: 'direct', loops: 1 }, {}], ['UD 上乗せ（突発うわのせ）', { kind: 'UD', six: true, route: 'direct', loops: 1 }, { totsu: true }],
    ['UD ＋6000（2回ぶん）', { kind: 'UD', six: true, route: 'direct', loops: 2 }, { dbl: true }]
  ],
  latent: [
    ['潜伏→発覚で3000', { kind: 'UD', six: true, route: 'latent', loops: 0 }], ['潜伏→発覚で6000', { kind: 'UD', six: true, route: 'latent', loops: 2 }], ['潜伏中：次で発覚', 'reveal']
  ]
};
// テスト用：初当たりの演出を飛ばして、すぐRUSHに入る
async function enterTestRush() {
  rushGainSum = 0; firstGap = G.cur;
  rush(0, { k: 'FIRST', startMode: 'A', rush: true }, true).then(() => {
    phase = 'NORMAL'; Yaku.reset(); setBg('bg_normal'); lcdStatus('STANDBY', 'テスト中'); setControls(); drawStatus();
  });
  for (let i = 0; i < 50 && phase !== 'RUSH'; i++) await wait(60);
  await wait(200);
}
function paintTestBox() {
  const g = (title, list, key) => `<div class="tsec">${title}</div><div class="tg">${list.map((t, i) => `<button class="btn" data-tk="${key}:${i}">${esc(t[0])}</button>`).join('')}</div>`;
  $('testBox').innerHTML = g('通常時（押すとすぐ回ります）', TESTS.normal, 'normal') + g('初当たり', TESTS.hit, 'hit') +
    g('RUSH中の当たり（通常時に押すとRUSHに入ってから始まります）', TESTS.rush, 'rush') + g('RUSH中の予兆・即当り・昇格', TESTS.yokoku, 'yokoku') + g('上乗せ潜伏', TESTS.latent, 'latent') +
    `<div class="tsec">通常時の保留</div><div class="tg"><button class="btn" data-nh="red">赤保留→当り</button><button class="btn" data-nh="gold">金保留→当り</button><button class="btn" data-nh="parfait">パフェ保留→当り</button></div>` +
    `<div class="tsec">ランプ・役物</div><div class="tg"><button class="btn" data-lamp="blue">青</button><button class="btn" data-lamp="green">緑</button><button class="btn" data-lamp="red">赤</button><button class="btn" data-lamp="rainbow">虹</button><button class="btn" id="bYakuTest">役物落下</button></div>`;
}
$('testBox').addEventListener('click', async (e) => {
  const lb = e.target.closest('[data-lamp]'); if (lb) { lamp(lb.dataset.lamp, 1600); return; }
  if (e.target.closest('#bYakuTest')) { if (phase !== 'NORMAL') return; closeModal($('mSet')); await Yaku.drop(false); await wait(800); Yaku.reset(); return; }
  const nh = e.target.closest('[data-nh]');
  if (nh) { if (phase !== 'NORMAL') { toast('通常時の待機中に押してください', 2200); return; } if (!setTest(true)) return; closeModal($('mSet')); TF.hold = nh.dataset.nh; TF.next = { k: 'FIRST', startMode: 'A' }; TF.sb = 'none'; oneSpin(); return; }
  const b = e.target.closest('[data-tk]'); if (!b) return;
  const [grp, i] = b.dataset.tk.split(':'); const t = TESTS[grp][+i];
  if (grp === 'rush' || grp === 'latent' || grp === 'yokoku') {
    if (phase !== 'RUSH' && phase !== 'NORMAL') { toast('演出が終わってから押してください', 2200); return; }
    if (t[1] === 'reveal' && !RS.latent) { toast('潜伏中だけ使えます（先に「潜伏→発覚で…」を押してください）', 2600); return; }
    if (!t[1] && phase !== 'RUSH') { toast('RUSH中だけ使えます', 2000); return; }
    closeModal($('mSet'));
    if (phase === 'NORMAL') { if (!setTest(true)) return; await enterTestRush(); }
    if (!t[1]) { TF.st1 = true; rushSkip(); return; }
    if (t[1] === 'reveal') { TF.reveal = true; rushOne(); return; }
    if (RS.latent) { toast('潜伏中は当たりを引きません（「次で発覚」を押してください）', 2600); return; }
    TF.route = Object.assign({}, t[1]);
    const x = t[2] || {};
    if (x.inject) {                                                     // 保留に入れて、入った時の予兆を見せる（数回転で当たる）
      const en = Object.assign({ hit: true, col: 'white', show: 'white', phone: false }, x.inject);
      if (RS.q.length) RS.q[RS.q.length - 1] = en; else RS.q.push(en);
      phase = 'RPRESENT'; setControls(); drawHolds(); await notice(en); phase = 'RUSH'; setControls();
      toast('1回転ずつ回すと、この保留で当たります', 2400); return;
    }
    TF.pre = x.pre || null; TF.hold = x.hold || null; TF.promo = x.promo || null; TF.wal2 = !!x.wal2; TF.sss = !!x.sss; TF.udTotsu = !!x.totsu; TF.udDbl = !!x.dbl;
    TF.stHit = true; rushOne(); return;
  }
  if (phase !== 'NORMAL') { toast('通常時の待機中に押してください', 2200); return; }
  if (!setTest(true)) return;
  closeModal($('mSet'));
  TF.next = Object.assign({}, t[1]); TF.sb = t[2] || (grp === 'hit' ? 'none' : undefined);
  oneSpin();
});

// =========================================================================
// 📢 更新情報・新しいバージョンのお知らせ
// =========================================================================
function showUpdate() {
  $('updBody').innerHTML = CHANGELOG.map(c => `<div class="set"><h4>${esc(c.v)}（${esc(c.d)}）</h4><div class="small" style="color:#dfe5ff;font-size:12px">${c.items.map(i => '・' + esc(i)).join('<br>')}</div></div>`).join('');
  openModal('mUpd');
}
$('bUpd').addEventListener('click', () => { closeModal($('mSet')); showUpdate(); });
try { const k = 'lycoreco:seenVer'; if (localStorage.getItem(k) !== APP_VERSION) { localStorage.setItem(k, APP_VERSION); setTimeout(showUpdate, 900); } } catch (e) {}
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
$('verPill').textContent = '仮版 ' + APP_VERSION;
if (!G.pts) Object.assign(G, { spins: G.spins || 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0 });
setBg('bg_normal'); Yaku.set('on'); setDigits(7, 3, 7); lcdStatus('STANDBY', '長押しハンドル・オートで開始！'); drawAll();
setTimeout(() => {
  ['sb_chisato', 'sb_chisato_rb', 'sb_takina', 'sb_mizuki', 'sb_kurumi', 'sb_robota', 'sb_majima', 'sb_ct', 'chin_title', 'chin_bg', 'chin_txt', 'chin_fish', 'bg_rush', 'rush_start', 'judge_chisato', 'judge_majima', 'bg_rainbow', 'bg_rb',
   'logo_rush', 'logo_first', 'logo_750', 'logo_777', 'logo_6000', 'logo_p3000', 'logo_3000', 'logo_ud', 'logo_udget', 'logo_challenge', 'logo_spbonus', 'badge_6000', 'yaku_off', 'yaku_rb', 'yaku_ct', 'ly_btn']
    .forEach(n => { const i = new Image(); i.src = n + '.webp'; });
}, 1500);
R.ready.then(changed => { if (changed && phase === 'NORMAL' && !testMode) { G = R.data.g; drawAll(); toast('端末に残っていた記録から復元しました'); } });
window.__ly = { S, R, get G() { return G; }, setTest, TF, get phase() { return phase; }, get RS() { return RS; }, get auto() { return autoMode; } };
