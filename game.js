// =========================================================================
// game.js (ly0.5) : リコリス・リコイル（仮版）
//   ・抽選は spec.js。ここは見せ方と操作だけ
//   ・ly0.4：操作と進行をリゼロv17.03と同じ形に
//       通常時：長押しハンドル／1回転／先バレオート／当りオート／リセット（何も起きない回転は一瞬、先バレと当たりだけじっくり見せる）
//       RUSH：長押しハンドル／ST 1回転／RUSHオート／スキップ（自分で打つ）
//       数値：現在/総回転・収支（持ち玉×4円−総投資）・総投資・持ち玉、直近セッションの差玉グラフ、大当たり履歴
//   ・ly0.5：見せる所（当たりと分かる瞬間・嬉しい所）は長く、よくある所はパッと。ボタン演出は液晶にボタンを出す
//       上乗せ潜伏（JUDGE で 3000 に見せて、次の右打ちで 1/25 の発覚抽選）・告知カスタム・リゼロの音（少し変えたもの）
// =========================================================================
'use strict';
const APP_VERSION = 'ly0.5';
const S = LySpec, SPEC = S.SPEC;
const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
const CHANGELOG = [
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
const TM = { sb: 1300, sbBig: 2000, reach: { 7: 3600, 3: 2500, 1: 2300, 5: 1900, 2: 1500, 4: 1500, 6: 1500 }, gasse: 450, drop: 1100, fig: 2300, rise: 700, align: 1100,
  l777: 2200, first: 2400, lyco: 1500, chal: 1400, ok: 2600, ng: 1500,
  chinTitle: 2300, chinRound: 1500, chinGlow: 2200, rushLogo: 2800, rushStart: 800, v: 400, dankon: 1000, rdrop: 650, rfig: 900, l750: 1000, l3000: 1800, g3000: 1700,
  six: 1400, judgeIn: 2600, roulette: 2600, judgeOk: 2600, judgeNg: 1700, ud: 3600, u6000: 3000, plus: 2800, plusNg: 1200, udget: 3600, end: 1400, walnut: 1200 };

const $ = (id) => document.getElementById(id);
const rnd = Math.random;
const R = LyRecords;
let G = R.data.g;
let testMode = false, autoPush = false;
const TF = { next: null, sb: undefined, stHit: false, st1: false, route: null, reveal: false };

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
const setDigit = (i, n) => { const img = reels[i].querySelector('img'); img.src = `ly_d${n}.webp`; img.alt = String(n); };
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
const CUT = { sb_chisato: { z: 1.28 }, sb_chisato_rb: { z: 1.28 }, sb_takina: { z: 1.24 }, sb_mizuki: { z: 1.75, y: 4 }, sb_kurumi: { z: 1.3 },
  sb_robota: { z: 1.22 }, sb_majima: { z: 1.15 }, sb_ct: { z: 1.3 }, chin_title: { z: 1.6 }, rush_start: { z: 1.35 }, judge_majima: { z: 1.6, y: 3 }, judge_chisato: { z: 1.6 } };
const LOGO = { logo_777: .94, logo_first: .86, logo_750: .8, logo_3000: .84, logo_6000: .92, logo_p3000: .92, logo_ud: .9, logo_udget: .94, logo_rush: .9, logo_challenge: .76, logo_spbonus: .8, badge_6000: .7, chin_fish: 1 };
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
  async drop(rush = false) {
    this.set('rb'); this.el.classList.add('drop'); $('cab').classList.add('hitrb');
    LySound.gashan(); flash(220); shake(10); Stage.burst(60);
    await wait(rush ? TM.rdrop : TM.drop);
    this.el.classList.add('up'); LySound.hit(rush); Stage.burst(40);
    await wait(rush ? TM.rfig : TM.fig);
  },
  async rise(bg) {
    this.el.classList.remove('drop', 'up'); await wait(420);
    if (bg) { setBg2(bg); flash(200); Stage.burst(50); }
    await wait(TM.rise - 420);
  },
  home() { this.el.classList.remove('drop', 'up'); this.set('on'); $('cab').classList.remove('hitrb'); },
  reset() { this.home(); setBg2(null); }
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
function pushWait(color = 'normal') {
  return new Promise(res => {
    const p = $('push'); p.className = color === 'normal' ? '' : color; p.style.display = 'block'; $('lcd').classList.add('pushing');
    $('btnWrap').classList.add('push'); LySound.pushWait(); if (color === 'rb') LySound.lamp('rainbow'); else if (color === 'gold') LySound.kyuin();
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
  dim(true); Yaku.set('off'); lcdStatus(null); await wait(250);
  const big = sb.rb || sb.su || sb.c === 'kurumi' || sb.c === 'ct' || (sb.c === 'mizuki' && sb.stage >= 3);
  const ms = big ? TM.sbBig : TM.sb;
  const key = sb.c === 'chisato' && sb.rb ? 'sb_chisato_rb' : SB_IMG[sb.c];
  LySound.jingle(sb.c === 'chisato' && sb.rb ? 'chisato_rb' : sb.c); flash(180); shake(6);
  if (sb.rb || sb.c === 'kurumi' || sb.c === 'ct') Stage.burst(50);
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
    lcdStatus(null);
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
    await Yaku.rise('bg_rainbow');
    reels[1].classList.remove('spin'); setDigit(1, ten); LySound.stop(true);
    reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 900);
    await wait(TM.align);
    await firstHit(h);
  } finally {
    spinVisual(false); hideCut(); hideBanner(); dim(false); Yaku.reset();
    if (phase === 'PRESENT') { phase = 'NORMAL'; lcdStatus(`${fmt(G.cur)} 回転`, h ? '大当たり終了' : '通常変動中'); }
    setControls(); drawStatus();
  }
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
    await cut('logo_first', TM.first, { bot: T('4R　600個 → RUSH', 'rdt'), fs: '6.5cqw' }); payFirst('FIRST'); start = SPEC.PAY.FIRST; toRush = true;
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
  if (ok) { LySound.pushOk(); lamp('rainbow', 1600); shake(10); setBg2('bg_rainbow'); Stage.burst(90); await cut('logo_spbonus', TM.ok); await banner('', 'RUSH突入!!', '', 'rbt', 1300); setBg2(null); }
  else { LySound.pushNg(); await banner('LycoReco RUSH CHALLENGE', '失敗…', '通常時へ', 'blt', TM.ng); }
  return ok;
}
// チンアナゴBONUS：ラウンド中にチンアナゴが光ればRUSH（告知：1R 9.3%・2R 28.7%・3R 54.6%・3R後 7.5%）
async function chinBonus(h) {
  LySound.kyuin(); flash(260); Stage.burst(40); await cut('chin_title', TM.chinTitle);
  setBg('chin_bg'); Yaku.set('off'); $('reels').style.opacity = 0; $('hudLeft').style.visibility = 'hidden';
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
  hideCut(); $('cab').classList.remove('hitrb'); $('reels').style.opacity = 1; $('hudLeft').style.visibility = '';
  if (lit) { LySound.pushOk(); setBg2('bg_rainbow'); await cut('logo_spbonus', TM.ok); await banner('', 'RUSH突入!!', '', 'rbt', 1300); setBg2(null); }
  else await banner('チンアナゴBONUS', '終了', '3R　310個', 'blt', 1600);
  return lit;
}

// =========================================================================
// RUSH：自分で打つ（ST 1回転／RUSHオート／スキップ／長押しハンドル）
// =========================================================================
const RS = { mode: 'A', st: 0, total: 0, net: 0, bonus: 1, reachedB: 0, udBest: 0, udN: 0, hist: [], lampReady: false, h: null, done: null };
function setLampReady(on) { RS.lampReady = on; $('btnWrap').classList.toggle('ready', on && phase === 'RUSH'); }
function payRush(disp, gain) {
  RS.total += disp; RS.net += gain; G.balls += gain; rushGainSum += gain; $('totalNum').textContent = fmt(RS.total);
  $('totalNum').animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420 }); LySound.coin(Math.min(12, 3 + disp / 750));
  afterChange(true);
}
function addHist(label, cls) { RS.hist.push({ label, cls }); const s = document.createElement('span'); s.textContent = label; if (cls) s.className = cls; $('hist').appendChild(s); }
function rush(startPay, h) {
  return new Promise(async (done) => {
    phase = 'RPRESENT'; R.add('rushes'); setControls();
    Object.assign(RS, { mode: h.startMode || 'A', total: startPay, net: rushGainSum, bonus: 1, udBest: 0, udN: 0, hist: [], h, done });
    RS.reachedB = RS.mode === 'B' ? 1 : 0; RS.latent = null; $('hist').innerHTML = ''; $('stNum').classList.remove('inf');
    LySound.rushStart(); LySound.j3000(); setBg2('bg_rainbow'); Stage.burst(90); await cut('logo_rush', TM.rushLogo); setBg2(null); await cut('rush_start', TM.rushStart);
    setBg('bg_rush'); Stage.set('rush'); $('cab').classList.add('rush'); lcdStatus(null);
    $('hudLeft').style.display = 'none'; $('hudSt').style.display = 'block'; $('rushBox').style.display = 'block'; $('hist').style.display = 'flex';
    $('statDash').style.display = 'none'; $('rushBar').style.display = 'grid';
    $('totalNum').textContent = fmt(RS.total); $('hudBonus').textContent = `BONUS ${RS.bonus}`;
    RS.st = SPEC.ST_N; $('stNum').textContent = RS.st;
    phase = 'RUSH'; setLampReady(true); setControls(); drawStatus();
  });
}
// ST 1回転ぶん：'MISS'・'HIT'・'END'
//   上乗せ潜伏中：見た目はふつうのRUSHのまま、1回転ごとに 1/25 で「発覚」だけを抽選（本当の当たりは引かない）。STが尽きたら ∞
function rushStep() {
  if (testMode && TF.st1) { TF.st1 = false; RS.st = 1; }
  if (RS.latent) {
    RS.latent.n++; if (RS.st > 0) RS.st--;
    const inf = RS.st <= 0; $('stNum').textContent = inf ? '∞' : RS.st; $('stNum').classList.toggle('inf', inf); $('hudSt').classList.toggle('last', !inf && RS.st < 10);
    const forced = testMode && TF.reveal; if (forced) TF.reveal = false;
    return forced || rnd() < SPEC.LATENT_REVEAL ? 'REVEAL' : 'MISS';
  }
  RS.st--; $('stNum').textContent = RS.st; $('hudSt').classList.toggle('last', RS.st < 10);
  const forced = testMode && TF.stHit; if (forced) TF.stHit = false;  // （潜伏中はここに来ない）
  if (forced || rnd() < SPEC.ST) return 'HIT';
  if (RS.st <= 0) return 'END';
  return 'MISS';
}
async function rushEvent(ev) {
  if (ev === 'MISS') { randomMiss(); if (RS.st < 10 && RS.st > 0) LySound.count10(); return; }
  const keepAuto = autoMode === 'RUSH'; clearInterval(autoTimer); autoTimer = null;
  stopHold(true); spinVisual(false);
  phase = 'RPRESENT'; setControls(); setLampReady(false);
  if (ev === 'HIT') {
    RS.bonus++; $('hudBonus').textContent = `BONUS ${RS.bonus}`; $('hudSt').classList.remove('last');
    const f = testMode ? TF.route : null; TF.route = null;
    let m = RS.mode; if (f && f.kind) m = f.kind === 'A' ? 'A' : 'B';
    const o = S.drawRushHit(m, rnd, f || {}, R.data.set.ud || 'def'); if (f && f.j66) o.judgeNum = '6or6';
    try { await rushHit(o); } finally { hideCut(); hideBanner(); dim(false); Yaku.reset(); drawTarget(null); drawDankon(null); }
    RS.mode = o.next; if (RS.mode === 'B') RS.reachedB++;
    if (o.route === 'latent') RS.latent = { loops: o.loops, n: 0 };            // ここから潜伏（画面はふつうのRUSHのまま）
    RS.st = SPEC.ST_N; $('stNum').textContent = RS.st; $('stNum').classList.remove('inf');
    G.maxChain = Math.max(G.maxChain || 0, RS.bonus); G.maxOne = Math.max(G.maxOne || 0, RS.total);
    afterChange(true);
    phase = 'RUSH'; setLampReady(true); setControls();
    if (keepAuto) startRushAuto();
    return;
  }
  if (ev === 'REVEAL') {
    try { await reveal(); } finally { hideCut(); hideBanner(); dim(false); Yaku.reset(); }
    RS.latent = null; RS.st = SPEC.ST_N; $('stNum').textContent = RS.st; $('stNum').classList.remove('inf'); $('hudSt').classList.remove('last');
    G.maxOne = Math.max(G.maxOne || 0, RS.total); afterChange(true);
    phase = 'RUSH'; setLampReady(true); setControls();
    if (keepAuto) startRushAuto();
    return;
  }
  await rushEnd();
}
async function rushEnd() {
  stopAuto(); setLampReady(false); LySound.end(); $('hudSt').classList.remove('last');
  await banner('LycoReco RUSH', '終了', `TOTAL ${fmt(RS.total)}`, '', TM.end);
  setBg('bg_normal'); Stage.set('normal'); $('cab').classList.remove('rush');
  $('hudLeft').style.display = ''; $('hudSt').style.display = 'none'; $('rushBox').style.display = 'none'; $('hist').style.display = 'none';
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
  phase = 'PRESENT';
  const d = RS.done; RS.done = null; if (d) d();
}
// RUSH中の当たり1回：V入賞 → 図柄揃い（役物） → 中身の見せ方
async function rushHit(o) {
  LySound.vin(); flash(180); await wait(TM.v);
  if (o.route === 'freeze') {                                   // チンアナゴフリーズ（UD濃厚）
    dim(true, '#000', true); LySound.freeze(); await wait(1800);
    showCut('chin_fish', { clear: true, y: 22 }); LySound.chinGlow(); Stage.burst(60);
    $('cut').querySelector('.cimg').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2) drop-shadow(0 0 30px #fff36b)' }], { duration: 500, iterations: 4, direction: 'alternate' });
    await wait(2200); hideCut(); dim(false); R.add('freeze');
  }
  drawDankon(o.dankon); if (o.dankon) { LySound.lamp(o.dankon === 'rb' ? 'rainbow' : 'blue'); await wait(TM.dankon); }
  setDigits(o.num, o.num, o.num); reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  LySound.stHit(); await Yaku.drop(true); drawDankon(null); await Yaku.rise(o.num === 7 ? 'bg_rb' : null); Yaku.home();
  let ud = 0;
  const goUD = async () => { ud = await ultimate(o); };
  if (o.kind === 'A' || o.route === 'walnut') {
    await cut('logo_750', TM.l750);
    if (o.route === 'walnut' || o.route === 'walnut_ng') {
      R.add('walnut'); drawTarget(false); dim(true, 'rgba(40,0,10,.55)');
      await banner('', 'ウォールナットを撃て!!', '', 'rdt', 0); await pushWait(o.route === 'walnut' && rnd() < 0.35 ? 'gold' : 'normal'); hideBanner();
      LySound.shot(1.2); shake(12); flash(200); await wait(TM.walnut);
      if (o.route === 'walnut') { drawTarget(true); Stage.burst(80); await banner('', '命中!!', '750 → ？？？', 'rbt', 1500); drawTarget(null); dim(false); await goUD(); }
      else { await banner('', '外れた…', '', 'blt', 1200); drawTarget(null); dim(false); }
    }
    if (!ud) { payRush(SPEC.PAY.A, SPEC.GAIN.A); addHist('750'); R.add('n750'); }
  } else if (o.route === 'direct' || o.route === 'freeze') {
    await goUD();
  } else {
    // 3000 から始まる（そのまま／6000煽り／JUDGE）
    await cut('logo_3000', TM.l3000);
    if (o.route === 'six_ok' || o.route === 'six_ng') {
      setBg2('bg_rb'); Stage.burst(40);
      showCut('logo_6000', { bot: T('6000 BONUS CHANCE!?', 'rbt'), fs: '7cqw', clear: true });
      $('cut').querySelector('.cimg').animate([{ transform: 'translate(-50%,-50%) rotate(-2deg)' }, { transform: 'translate(-50%,-50%) rotate(2deg)' }], { duration: 110, iterations: Infinity, direction: 'alternate' });
      await wait(TM.six); await pushWait(o.route === 'six_ok' ? (rnd() < 0.15 ? 'rb' : rnd() < 0.45 ? 'gold' : 'normal') : (rnd() < 0.15 ? 'gold' : 'normal')); hideCut();
      if (o.route === 'six_ok') { LySound.pushOk(); flash(320); await goUD(); }
      else { LySound.pushNg(); setBg2(null); await banner('', '3000', '6000ならず…', 'blt', TM.ng); }
      setBg2(null);
    } else if (o.route === 'judge_ok' || o.route === 'judge_ng' || o.route === 'latent') {
      const ok = await judge(o.route === 'judge_ok' ? 'ok' : o.route === 'latent' ? 'latent' : 'ng', o.judgeNum === '6or6');
      if (ok) { R.add('judgeOk'); await goUD(); }
      if (o.route === 'latent') R.add('latent');
    }
    if (!ud) { LySound.j3000(); Stage.burst(50); await cut('logo_3000', TM.g3000, { bot: T('3000個 獲得', 'rdt'), fs: '7cqw' }); payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); }
  }
  if (ud) { RS.udN++; RS.udBest = Math.max(RS.udBest, ud); R.pushLog(`ULTIMATE DRIVE ${fmt(ud)}個`, 'pos'); }
}
// ---- 真島強襲究極JUDGE：暗転 → 真島 → 3000と6000が交互に光って速くなる → ボタン → 結果 ----
//   kind：'ok'（UD）・'ng'（3000）・'latent'（潜伏：3000に見せる）。戻り値：UDに行くなら true
async function judge(kind, six6 = false) {
  R.add('judge'); Yaku.set('off'); setBg2(null);
  dim(true, '#000', true); LySound.puchun(); await wait(600);
  dim(true, 'rgba(24,0,44,.78)', true); LySound.judge(); shake(8);
  await cut('judge_majima', TM.judgeIn, { bot: T('真島強襲究極JUDGE', 'pur'), fs: '7.2cqw' });
  const cu = S.pickJudgeCU(kind, rnd);
  const NUMC = { white: 'wht', red: 'rdt', gold: '', rb: 'rbt' };
  const cls = six6 ? 'rbt' : NUMC[cu.num];
  await roulette('真島強襲究極JUDGE', six6 ? ['6000', '6000'] : ['3000', '6000'], cls, TM.roulette);
  await pushWait(six6 ? 'rb' : cu.btn);
  const ok = kind === 'ok';
  await rouletteLand(ok ? '6000' : '3000', cls);
  if (ok) { LySound.pushOk(); flash(320); Stage.burst(80); shake(10); await cut('judge_chisato', TM.judgeOk, { bot: T('6000!!', 'rbt'), fs: '10cqw' }); }
  else { LySound.pushNg(); await cut('sb_majima', TM.judgeNg, { bot: T('3000', 'wht'), fs: '9cqw' }); }
  hideBanner(); dim(false); Yaku.set('on');
  return ok;
}
// 2つの数字を交互に光らせ、だんだん速く（バナーの大きい数字）
async function roulette(title, pair, cls, ms) {
  await banner(title, pair[0], '', cls, 0);
  const t2 = $('banner').querySelector('.t2'); const t0 = performance.now(); let iv = 300, k = 0;
  while (performance.now() - t0 < ms) {
    k++; t2.textContent = pair[k % 2]; t2.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: Math.min(220, iv) });
    if (k % 2 === 0) LySound.heart(); else LySound.tick();
    await wait(iv); iv = Math.max(70, iv * 0.86);
  }
}
async function rouletteLand(val, cls) {
  const t2 = $('banner').querySelector('.t2'); const alt = val.startsWith('+') ? (val === '+3000' ? '+6000' : '+3000') : (val === '3000' ? '6000' : '3000');
  for (let i = 0; i < 9; i++) { t2.textContent = i % 2 ? val : alt; LySound.tick(); await wait(55 + i * 12); }
  t2.textContent = val; t2.className = 't2 ' + cls; t2.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.5,1)' });
  await wait(700);
}
// ULTIMATE DRIVE：背景を虹に。6000 → 上乗せ（+3000）を1回ずつボタンで判定（一撃入魂は最後にまとめて1回）
async function ultimate(o) {
  setBg2('bg_rainbow'); Stage.set('rush');
  LySound.ud(); lamp('rainbow', 2000); Stage.burst(120); shake(12); await cut('logo_ud', TM.ud);
  Stage.burst(80); await cut('logo_6000', TM.u6000, { clear: true }); payRush(SPEC.PAY.B6000, SPEC.GAIN.B6000);
  const sum = await udLoops(SPEC.PAY.B6000, o.loops);
  return sum;
}
async function udLoops(sum, loops) {
  if (R.data.set.ud === 'ikkei') {                        // 一撃入魂：最後に1回だけボタン。上乗せ分をまとめて告知
    await banner('ULTIMATE DRIVE', '一撃入魂', `いま ${fmt(sum)}個`, 'rbt', 1200);
    $('banner').style.display = 'flex'; await pushWait(loops >= 2 ? 'rb' : loops ? 'gold' : 'normal'); hideBanner();
    if (!loops) { LySound.pushNg(); await banner('ULTIMATE DRIVE', '上乗せなし', '', 'blt', TM.plusNg); }
    for (let i = 0; i < loops; i++) { flash(260); LySound.ud(); Stage.burst(90); shake(8); await cut('logo_p3000', i ? 1300 : TM.plus, { clear: true, bot: T(`×${i + 1}`, 'rbt'), fs: '10cqw' }); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD; }
  } else {
    for (let i = 0; ; i++) {
      await banner('ULTIMATE DRIVE', '上乗せJUDGE', `いま ${fmt(sum)}個`, 'rbt', 900);
      $('banner').style.display = 'flex';
      const win = i < loops;
      await pushWait(win ? (rnd() < 0.12 ? 'rb' : rnd() < 0.4 ? 'gold' : 'normal') : (rnd() < 0.12 ? 'gold' : 'normal')); hideBanner();
      if (win) { flash(300); LySound.ud(); Stage.burst(100); shake(8); await cut('logo_p3000', TM.plus, { clear: true }); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD; }
      else { LySound.pushNg(); await banner('ULTIMATE DRIVE', '上乗せ終了', '', 'blt', TM.plusNg); break; }
    }
  }
  Stage.burst(120); await cut('logo_udget', TM.udget, { bot: T(`${fmt(sum)}個`, 'rbt'), fs: '10cqw' });
  setBg2(null); addHist(`UD ${fmt(sum)}`, 'u');
  return sum;
}
// 上乗せ潜伏の発覚：暗転 → 真島 →「さっきの3000は6000だった!!」→ +3000（ここで終わり）or +6000（上乗せが続く）
async function reveal() {
  const L = RS.latent; spinVisual(false);
  Yaku.set('off'); dim(true, '#000', true); LySound.puchun(); await wait(1300);
  LySound.alarm(); shake(12); flash(200);
  await cut('judge_majima', 2600);                                              // 真島「始まりだ」
  LySound.crack(); flash(300);
  await banner('さっきの', '3000 は……', '', 'wht', 2000);
  setBg2('bg_rainbow'); dim(false); LySound.ud(); Stage.burst(140); shake(14); lamp('rainbow', 2600);
  await cut('logo_6000', 3000, { clear: true, bot: T('だった!!', 'rbt'), fs: '10cqw' });
  R.add('n3000', -1); RS.udN++;
  // +3000（隠していた残り）か +6000（残り＋上乗せ1回）
  const more = L.loops > 0;
  await roulette('真島強襲究極JUDGE', ['+3000', '+6000'], 'rbt', 2200);
  await pushWait(more ? (rnd() < 0.3 ? 'rb' : 'gold') : (rnd() < 0.3 ? 'gold' : 'normal'));
  await rouletteLand(more ? '+6000' : '+3000', 'rbt'); hideBanner();
  let sum = SPEC.PAY.B3000;
  flash(300); LySound.ud(); Stage.burst(110); shake(10);
  await cut('logo_p3000', TM.plus, { clear: true }); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD;     // 隠していた残り 3000
  if (more) {
    await cut('logo_p3000', TM.plus, { clear: true, bot: T('さらに上乗せ!!', 'rbt'), fs: '8cqw' }); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD;
    sum = await udLoops(sum, L.loops - 1);
  } else {
    await banner('ULTIMATE DRIVE', '上乗せ終了', '', 'blt', TM.plusNg);
    Stage.burst(120); await cut('logo_udget', TM.udget, { bot: T(`${fmt(sum)}個`, 'rbt'), fs: '10cqw' }); setBg2(null); addHist(`UD ${fmt(sum)}`, 'u');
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
  autoTimer = setInterval(() => { if (phase !== 'RUSH') return; const ev = rushStep(); if (ev !== 'MISS') { spinVisual(false); rushEvent(ev); } else setDigits(r7(), r7(), r7()); }, 55);
}
function rushSkip() {
  if (phase !== 'RUSH') return; stopAuto();
  let ev = 'MISS', guard = 0; while (ev === 'MISS' && guard++ < 3000) ev = rushStep();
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
  else { G = R.data.g; Object.assign(TF, { next: null, sb: undefined, stHit: false, st1: false, route: null, reveal: false }); autoPush = false; }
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
    ['6000煽り失敗', { kind: 'B3000', six: false, route3: 'six_ng' }], ['JUDGE失敗', { kind: 'B3000', six: false, route3: 'judge_ng' }], ['UD（そのまま）', { kind: 'UD', six: true, route: 'direct', loops: 1 }],
    ['6000煽り→UD', { kind: 'UD', six: true, route: 'six_ok', loops: 1 }], ['JUDGE→UD', { kind: 'UD', six: true, route: 'judge_ok', loops: 2 }], ['JUDGE 6000or6000', { kind: 'UD', six: true, route: 'judge_ok', j66: true, loops: 0 }],
    ['銃撃→UD', { kind: 'UD', six: true, route: 'walnut', loops: 1 }], ['フリーズ→UD', { kind: 'UD', six: true, route: 'freeze', loops: 3 }],
    ['潜伏（JUDGEで3000）→+3000', { kind: 'UD', six: true, route: 'latent', loops: 0 }], ['潜伏（JUDGEで3000）→+6000', { kind: 'UD', six: true, route: 'latent', loops: 2 }],
    ['潜伏中：次で発覚', 'reveal'], ['ST残り1にする', null]
  ]
};
function paintTestBox() {
  const g = (title, list, key) => `<div class="tsec">${title}</div><div class="tg">${list.map((t, i) => `<button class="btn" data-tk="${key}:${i}">${esc(t[0])}</button>`).join('')}</div>`;
  $('testBox').innerHTML = g('通常時（押すとすぐ回ります）', TESTS.normal, 'normal') + g('初当たり', TESTS.hit, 'hit') +
    g('RUSH中の当たり（RUSH中に押す）', TESTS.rush, 'rush') +
    `<div class="tsec">ランプ・役物</div><div class="tg"><button class="btn" data-lamp="blue">青</button><button class="btn" data-lamp="green">緑</button><button class="btn" data-lamp="red">赤</button><button class="btn" data-lamp="rainbow">虹</button><button class="btn" id="bYakuTest">役物落下</button></div>`;
}
$('testBox').addEventListener('click', async (e) => {
  const lb = e.target.closest('[data-lamp]'); if (lb) { lamp(lb.dataset.lamp, 1600); return; }
  if (e.target.closest('#bYakuTest')) { if (phase !== 'NORMAL') return; closeModal($('mSet')); await Yaku.drop(false); await wait(800); Yaku.reset(); return; }
  const b = e.target.closest('[data-tk]'); if (!b) return;
  const [grp, i] = b.dataset.tk.split(':'); const t = TESTS[grp][+i];
  if (grp === 'rush') {
    if (phase !== 'RUSH') { toast('RUSH中に押してください（先に「初当たり」でRUSHに入れます）', 2600); return; }
    closeModal($('mSet'));
    if (!t[1]) { TF.st1 = true; toast('次の回転でST残り1'); return; }
    if (t[1] === 'reveal') { if (!RS.latent) { toast('潜伏中だけ使えます（先に「潜伏」を押してください）', 2600); return; } TF.reveal = true; rushOne(); return; }
    if (RS.latent) { toast('潜伏中は当たりを引きません（「次で発覚」を押してください）', 2600); return; }
    TF.route = Object.assign({}, t[1]); TF.stHit = true; rushOne(); return;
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
function drawAll() { drawStatus(); Slump.draw(); setControls(); drawHistMini(); }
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
