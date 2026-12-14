// =========================================================================
// game.js (ly0.3) : リコリス・リコイル（仮版）
//   ・抽選は spec.js（実機の振り分け・解析の信頼度）。ここは見せ方と操作だけ
//   ・ly0.3：実機どおりのスペック／オート1つ（当たったら止まる）／ボタン演出は押すまで待つ／先バレカスタム／
//            役物（毎回の当たりで落下・虹）／チンアナゴBONUS／RUSH一式（6000煽り・真島強襲究極JUDGE・ウォールナット銃撃・チンアナゴフリーズ・UD上乗せ）
// =========================================================================
'use strict';
const APP_VERSION = 'ly0.3';
const S = LySpec, SPEC = S.SPEC;
const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
const CHANGELOG = [
  { v: 'ly0.3', d: '2026-12-15', items: [
    '実機どおりのスペックにしました（振り分け・モードB開始・持ち玉は実獲得）',
    'オートは1つに。当たったら止まり、ボタン演出は自分で押します',
    'RUSH中はボタンを押すとランプでモードを示唆（当たりの間に1回）',
    '先バレキャラを設定で選べます（キャラごとに信頼度と音が違います）',
    'チンアナゴBONUS・役物・RUSHの演出を素材で作りました',
    '3000や750から化けることも……？',
    '筐体を白にして、液晶を縦長にしました'
  ] },
  { v: 'ly0.2', d: '2026-12-14', items: ['筐体・効果音・長押し・データ画面・差玉グラフ・日替わり回転率・保存の強化・テストモード'] }
];

const $ = (id) => document.getElementById(id);
const rnd = Math.random;
const R = LyRecords;
let G = R.data.g;
let testMode = false, autoPush = false;
const TF = { next: null, startB: false, stHit: false, st1: false };

const fmt = (n) => Math.round(n).toLocaleString();
const yen = (n) => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString() + '円';
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
let autoOn = false, busy = false, phase = 'NORMAL';
let holding = false, holdLock = false;
const spd = () => R.data.set.speed === 'fast' ? 0.35 : 1;
const wait = (ms) => new Promise(r => setTimeout(r, Math.max(15, ms * spd())));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function flash(ms = 260) { $('flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: ms * spd() }); }
function shake(px = 6) { $('lcdFrame').animate([{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,-${px / 2}px)` }, { transform: `translate(-${px}px,${px / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 220 }); }
async function banner(t1, t2, t3 = '', cls = '', ms = 1400) {
  const b = $('banner'); b.querySelector('.t1').textContent = t1; const e2 = b.querySelector('.t2'); e2.textContent = t2; e2.className = 't2 ' + cls; b.querySelector('.t3').innerHTML = t3;
  b.style.display = 'flex'; b.animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 180 });
  if (ms) { await wait(ms); b.style.display = 'none'; }
}
const hideBanner = () => { $('banner').style.display = 'none'; };
let toastTimer = null;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, ms); }
const dim = (on) => $('dim').classList.toggle('on', on);
function setBg(name) { $('bg').style.backgroundImage = name ? `url(${name}.webp)` : 'none'; }
function setBg2(name) { const b = $('bg2'); if (name) b.style.backgroundImage = `url(${name}.webp)`; b.style.opacity = name ? 1 : 0; }

// ---- カットイン：画像ごとに表示の大きさを決める（文字が切れないぎりぎりまで大きく、余白は同じ絵をぼかして敷く）----
const CUT = {   // z＝横幅の倍率（1＝液晶の横幅ぴったり）、y＝上下のずらし(%)
  sb_chisato: { z: 1.28 }, sb_chisato_rb: { z: 1.28 }, sb_takina: { z: 1.24 }, sb_mizuki: { z: 1.75, y: 4 }, sb_kurumi: { z: 1.3 },
  sb_robota: { z: 1.22 }, sb_majima: { z: 1.15 }, sb_ct: { z: 1.3 }, chin_title: { z: 1.6 }, rush_start: { z: 1.35 },
  judge_majima: { z: 1.6, y: 3 }, judge_chisato: { z: 1.6 }
};
const LOGO = { logo_777: .94, logo_first: .86, logo_750: .8, logo_3000: .84, logo_6000: .92, logo_p3000: .92, logo_ud: .9, logo_udget: .94, logo_rush: .9, logo_challenge: .76, logo_spbonus: .78, badge_6000: .7, chin_fish: 1 };
function showCut(key, opt = {}) {
  const c = $('cut'), img = c.querySelector('.cimg');
  const isLogo = key in LOGO;
  c.className = isLogo ? 'logo' : 'band';
  c.style.background = isLogo ? (opt.clear ? 'transparent' : 'rgba(2,3,12,.5)') : 'transparent';
  if (!isLogo) c.querySelector('.cbg').style.backgroundImage = `url(${key}.webp)`;
  img.src = key + '.webp';
  const cfg = isLogo ? { z: LOGO[key] } : (CUT[key] || { z: 1 });
  img.style.width = (cfg.z * 100) + '%';
  img.style.top = `calc(50% + ${(isLogo ? 6 : 9) + (cfg.y || 0) + (opt.y || 0)}%)`;   // 上の役物に隠れないよう、少し下に
  img.style.filter = opt.filter || '';
  c.querySelector('.ctxt.top').innerHTML = opt.top || ''; c.querySelector('.ctxt.bot').innerHTML = opt.bot || '';
  c.querySelectorAll('.ctxt').forEach(t => { t.style.fontSize = opt.fs || '8cqw'; });
  c.style.display = 'block';
  img.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.18)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,1.4,.5,1)' });
  return img;
}
function hideCut() { $('cut').style.display = 'none'; $('cut').querySelector('.cimg').getAnimations().forEach(a => a.cancel()); }
async function cut(key, ms, opt) { showCut(key, opt); await wait(ms); if (!(opt && opt.keep)) hideCut(); }
const T = (txt, cls = 'rdt') => `<span class="${cls}" style="filter:drop-shadow(0 3px 0 rgba(0,0,0,.7))">${txt}</span>`;

// ---- 役物：通常は上の枠で赤白青に点灯。暗い場面は消灯。当たりは毎回、真ん中に落ちて虹＋千束＆たきながせり上がる ----
const Yaku = {
  el: $('yaku'), logo: $('yakuLogo'),
  set(s) { this.logo.src = `yaku_${s}.webp`; },
  async drop(fig = true, short = false) {
    this.set('rb'); this.el.classList.add('drop'); $('cab').classList.add('hitrb'); setBg2(short ? 'bg_rb' : 'bg_rainbow');
    LySound.gashan(); flash(200); shake(8);
    await wait(short ? 260 : 420);
    if (fig) { this.el.classList.add('up'); LySound.hit(false); }
    await wait(short ? 600 : 1100);
  },
  reset() { this.el.classList.remove('drop', 'up'); this.set('on'); $('cab').classList.remove('hitrb'); setBg2(null); }
};

// ---- ボタンのランプ（モードの示唆）：青＜緑＜赤＜虹。左右のLEDも同じ色に ----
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

// ---- ボタン演出：押すまで待つ（ボタン画像・1回転ボタン・Space のどれでも）----
let pushResolve = null;
function pushWait(sub = 'ボタンを押せ') {
  return new Promise(res => {
    const p = $('push'); p.querySelector('small').textContent = sub; p.style.display = 'block';
    $('btnWrap').classList.add('push'); $('bHandle').classList.add('pushmode'); LySound.pushWait();
    pushResolve = () => { pushResolve = null; p.style.display = 'none'; $('btnWrap').classList.remove('push'); $('bHandle').classList.remove('pushmode'); flash(140); updateBtns(); res(); };
    updateBtns();
    if (testMode && autoPush) setTimeout(() => { if (pushResolve) pushResolve(); }, 450);
  });
}

// ---- 図：弾痕ランプとターゲット（コードで描く）----
function drawDankon(kind) {
  const s = $('dankon'); if (!kind) { s.style.display = 'none'; return; }
  const col = kind === 'rb' ? 'url(#dkrb)' : '#ffffff';
  let rays = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, r1 = 14, r2 = 30 + (i % 3) * 10; rays += `<line x1="${50 + r1 * Math.cos(a)}" y1="${50 + r1 * Math.sin(a)}" x2="${50 + r2 * Math.cos(a)}" y2="${50 + r2 * Math.sin(a)}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`; }
  s.innerHTML = `<defs><linearGradient id="dkrb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ff4f6e"/><stop offset=".25" stop-color="#ffd54a"/><stop offset=".5" stop-color="#59ff8a"/><stop offset=".75" stop-color="#33e1ff"/><stop offset="1" stop-color="#b46bff"/></linearGradient>
    <filter id="dkg"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g filter="url(#dkg)">${rays}<circle cx="50" cy="50" r="12" fill="#111" stroke="${col}" stroke-width="4"/></g>`;
  s.style.display = 'block'; s.animate([{ transform: 'scale(2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 200 });
}
function drawTarget(hit) {
  const s = $('target'); if (hit == null) { s.style.display = 'none'; return; }
  s.innerHTML = `<g fill="none" stroke="${hit ? '#ffd54a' : '#ff4d63'}" stroke-width="2.2"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="10"/>
    <line x1="50" y1="2" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="98"/><line x1="2" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="98" y2="50"/></g>
    <rect x="38" y="40" width="24" height="20" rx="3" fill="#2a2f45" stroke="#9fb3ff"/><text x="50" y="55" font-size="11" font-weight="900" text-anchor="middle" fill="#9fffe0">W</text>`;
  s.style.display = 'block';
}

// =========================================================================
// 液晶の背景の上に流す光（コードで描く花びら）。裏画面では止める
// =========================================================================
const Stage = (() => {
  const cv = $('stage'), c = cv.getContext('2d');
  let W = 0, H = 0, P = [], mode = 'normal', last = 0;
  function size() { const r = cv.getBoundingClientRect(); if (r.width < 10) return; const dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const spawn = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : -20, s: 4 + Math.random() * 7, vy: 12 + Math.random() * 18, vx: -6 + Math.random() * 12, a: Math.random() * 6.28, va: -1 + Math.random() * 2, ph: Math.random() * 6.28 });
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 40) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!W) size(); if (!W) return;
    const want = mode === 'rush' ? 18 : 8;
    while (P.length < want) P.push(spawn(true)); if (P.length > want) P.length = want;
    c.clearRect(0, 0, W, H); const t = now / 1000;
    P.forEach((p, i) => {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.ph) * 10) * dt; p.a += p.va * dt;
      if (p.y > H + 24) P[i] = spawn(false);
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = mode === 'rush' ? 'rgba(255,90,110,.7)' : 'rgba(255,140,160,.45)';
      c.beginPath(); c.moveTo(0, -p.s * 1.6); c.bezierCurveTo(p.s * .55, -p.s * .6, p.s * .35, p.s * .9, 0, p.s * 1.6); c.bezierCurveTo(-p.s * .2, p.s * .6, -p.s * .45, -p.s * .7, 0, -p.s * 1.6); c.fill(); c.restore();
    });
  }
  window.addEventListener('resize', size);
  requestAnimationFrame((n) => { last = n; size(); frame(n); });
  return { set(m) { mode = m; } };
})();

// =========================================================================
// 今日の差玉グラフ
// =========================================================================
const Slump = (() => {
  const cv = $('slump'); let q = false, lastMs = 0;
  function draw() {
    lastMs = performance.now();
    const gr = R.data.graph, day = R.dayOf();
    const pts = gr.day === day && gr.a.length ? gr.a.slice() : [0];
    const cur = Math.round(R.today().profit / 4);
    if (pts[pts.length - 1] !== cur) pts.push(cur);
    const peak = Math.max(0, ...pts), bottom = Math.min(0, ...pts);
    $('slDiff').textContent = `${cur >= 0 ? '+' : ''}${fmt(cur)}発`; $('slDiff').style.color = cur > 0 ? '#3ee69a' : cur < 0 ? '#ff6b8a' : '#fff';
    $('slPeak').textContent = `最高 ${peak >= 0 ? '+' : ''}${fmt(peak)} / 最低 ${fmt(bottom)}`;
    $('slTop').textContent = `今日の最高TOTAL ${fmt(R.today().maxTotal)}`;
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
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; x.beginPath(); x.moveTo(toX(i - 1), toY(a)); x.lineTo(toX(i), toY(b)); x.strokeStyle = (a >= 0 && b >= 0) ? '#5aa2ff' : (a < 0 && b < 0) ? '#ff4d63' : '#c48cff'; x.stroke(); }
    x.fillStyle = cur >= 0 ? '#bcd8ff' : '#ffb3be'; x.beginPath(); x.arc(toX(pts.length - 1), toY(cur), 3, 0, Math.PI * 2); x.fill();
  }
  function schedule() { if (performance.now() - lastMs < 200) { if (!q) { q = true; setTimeout(() => { q = false; draw(); }, 210); } return; } draw(); }
  window.addEventListener('resize', schedule);
  return { draw, schedule };
})();

function drawStatus() {
  const t = R.today();
  $('stBalls').textContent = fmt(Math.floor(G.balls));
  $('stInv').textContent = fmt(t.invest) + '円';
  $('stBal').textContent = yen(t.profit); $('stBal').className = 'num ' + (t.profit > 0 ? 'pos' : t.profit < 0 ? 'neg' : '');
  $('stSpins').textContent = fmt(t.spins);
  $('hudSpin').textContent = fmt(G.cur);
}
function afterChange(force = false) { R.sync(G); R.graphSample(force); drawStatus(); Slump.schedule(); }

// =========================================================================
// 通常時
// =========================================================================
function useBall() {
  const cost = SPEC.BALLS_PER_1K / rotNow();
  if (G.balls < cost) { G.invest += 1000; G.balls += SPEC.BALLS_PER_1K; R.add('invest', 1000); }
  G.balls -= cost; R.add('used', cost);
  if (!testMode && R.data.set.rot === 'day') RateEngine.onSpent(cost);
}
const pickFrom = (a) => a[Math.floor(rnd() * a.length)];

// ---- 先バレのカットイン ----
const SB_IMG = { chisato: 'sb_chisato', takina: 'sb_takina', mizuki: 'sb_mizuki', kurumi: 'sb_kurumi', robota: 'sb_robota', majima: 'sb_majima', ct: 'sb_ct' };
async function showSakibare(sb) {
  dim(true); Yaku.set('off'); await wait(260);
  const key = sb.c === 'chisato' && sb.rb ? 'sb_chisato_rb' : SB_IMG[sb.c];
  LySound.jingle(sb.c === 'chisato' && sb.rb ? 'chisato_rb' : sb.c); flash(160);
  if (sb.c === 'mizuki') {
    const col = ['', 'blt', 'rdt', 'rbt', 'rbt'];
    showCut(key, { top: T('先バレ Lv.1', 'blt') });
    for (let i = 2; i <= sb.stage; i++) { await wait(420); $('cut').querySelector('.ctxt.top').innerHTML = T(`先バレ Lv.${i}`, col[i]); LySound.lamp(i >= 3 ? 'red' : 'green'); flash(100); }
    await wait(800);
  } else if (sb.c === 'robota') {
    showCut(key, { bot: `<span style="color:#fff;filter:drop-shadow(0 2px 0 #000)">この変動は</span> ${T(sb.sec + '秒', sb.sec >= 20 ? 'rbt' : 'rdt')}`, fs: '7.5cqw' });
    await wait(1300);
  } else {
    showCut(key, sb.rb && sb.c === 'ct' ? { top: T('PREMIUM', 'rbt') } : {});
    if (sb.su) { await wait(600); $('cut').querySelector('.ctxt.top').innerHTML = T('CHANCE UP!!', 'rbt'); LySound.lamp('rainbow'); flash(120); await wait(700); }
    else await wait(1150);
  }
  hideCut(); dim(false); Yaku.set('on');
}

async function spinReels(final, reach, hit) {
  const k = holding && !reach ? 0.45 : 1;
  reels.forEach(r => r.classList.add('spin'));
  const tick = setInterval(() => setDigits(r7(), r7(), r7()), 70);
  await wait(650 * k);
  clearInterval(tick); reels[0].classList.remove('spin'); setDigit(0, final[0]); LySound.stop();
  await wait(220 * k);
  reels[2].classList.remove('spin'); setDigit(2, final[2]); LySound.stop();
  if (reach) {
    $('reachTxt').style.display = 'block'; LySound.reach();
    const t2 = setInterval(() => setDigit(1, r7()), 90);
    await wait(2000); clearInterval(t2); $('reachTxt').style.display = 'none';
    if (hit) { await Yaku.drop(true); await cut('sb_ct', 1100); }      // 当たりは毎回：役物が落ちて虹 → 千束&たきな
  } else await wait(200 * k);
  reels[1].classList.remove('spin'); setDigit(1, final[1]); LySound.stop(reach);
}

function parseTestSb(v) {
  if (!v) return undefined; if (v === 'none') return null;
  const [c, x] = v.split('_'); const s = { c };
  if (x === 'rb') s.rb = true; if (x === 'su') s.su = true;
  if (c === 'mizuki') s.stage = 3; if (c === 'robota') s.sec = 30;
  return s;
}
async function normalSpin() {
  useBall(); G.cur++; R.add('spins');
  let h = null;
  if (testMode && TF.next) { const f = TF.next; TF.next = null; if (f.k !== 'MISS') h = S.finishHit(Object.assign({}, f), rnd); }
  else if (rnd() < SPEC.NORMAL) h = S.drawHit(rnd);
  if (h) { holding = false; holdLock = true; setHandleVisual(false); if (autoOn) { autoOn = false; updateBtns(); } }   // オートは当たったら止まる
  let sb = testMode ? parseTestSb($('tSb').value) : undefined;
  if (testMode) $('tSb').value = '';
  if (sb === undefined) sb = R.data.set.sb === 'none' ? null : S.drawSakibare(R.data.set.sb, h, rnd);
  drawStatus();
  if (sb) { R.add('sb'); if (h) R.add('sbHit'); await showSakibare(sb); }
  let final, reach = false;
  if (!h) {
    reach = !!sb || rnd() < 0.06;
    const a = r7(), c = reach ? a : r7();
    let b = r7(); if (a === c && b === a) b = (b % 7) + 1;
    final = [a, b, c];
  } else {
    reach = true;
    const n = h.k === 'PREMIUM' || h.k === 'FIRST' ? 7 : pickFrom([1, 2, 3, 4, 5, 6]);
    final = h.k === 'CHIN' ? [pickFrom([1, 3, 5]), pickFrom([2, 4, 6]), pickFrom([1, 3, 5])] : [n, n, n];
  }
  await spinReels(final, reach, h);
  afterChange();
  if (!h) return false;
  await firstHit(h);
  return true;
}

let rushGainSum = 0;
function payFirst(k) { G.balls += SPEC.GAIN[k]; rushGainSum = SPEC.GAIN[k]; LySound.coin(6); }
async function firstHit(h) {
  const gap = G.cur; G.cur = 0;
  Yaku.reset();
  R.add('hits'); R.max('maxHama', gap);
  R.add({ PREMIUM: 'prem', FIRST: 'first', LYCORIS: 'lyco', CHIN: 'chin' }[h.k]);
  reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  let toRush = false, start = 0;
  if (h.k === 'PREMIUM') {
    LySound.hit(true); await cut('logo_777', 1300, { top: T('PREMIUM', 'rbt') });
    await banner('S図柄揃い', 'Premium LycoReco BONUS', '10R　1,500個 → RUSH', 'rbt', 1800); payFirst('PREMIUM'); start = SPEC.PAY.PREMIUM; toRush = true;
  } else if (h.k === 'FIRST') {
    LySound.hit(true); await cut('logo_777', 1200);
    await cut('logo_first', 1500, { bot: T('4R　600個 → RUSH', 'rdt'), fs: '6.5cqw' }); payFirst('FIRST'); start = SPEC.PAY.FIRST; toRush = true;
  } else if (h.k === 'LYCORIS') {
    LySound.hit(); await banner('図柄揃い', 'Lycoris BONUS', '4R　600個', 'blt', 1300); payFirst('LYCORIS'); start = SPEC.PAY.LYCORIS;
    toRush = await challenge(h.ok); if (toRush) R.add('lycoOk');
  } else {
    payFirst('CHIN'); start = SPEC.PAY.CHIN;
    toRush = await chinBonus(h); if (toRush) R.add('chinUp');
  }
  Yaku.reset(); setBg('bg_normal'); hideBanner();
  const name = { PREMIUM: 'Premium', FIRST: 'First Lycoris', LYCORIS: 'Lycoris', CHIN: 'チンアナゴ' }[h.k];
  R.pushLog(`初当たり ${fmt(gap)}回転　${name}${toRush ? ' → RUSH' : ''}`, toRush ? 'pos' : '');
  afterChange(true); R.flush();
  if (toRush) await rush(start, h);
}
// LycoReco RUSH CHALLENGE（たきな）：ボタンを押すまで待つ
async function challenge(ok) {
  showCut('logo_challenge', { top: T('LycoReco RUSH CHALLENGE', 'blt'), fs: '6cqw' });
  await wait(900);
  await pushWait('ボタンでRUSHをつかめ!!');
  if (ok) { LySound.pushOk(); lamp('rainbow', 1400); shake(8); await cut('logo_spbonus', 1600, { top: T('RUSH突入!!', 'rbt'), fs: '10cqw' }); }
  else { hideCut(); LySound.pushNg(); await banner('LycoReco RUSH CHALLENGE', '失敗…', '通常時へ', 'blt', 1600); }
  hideCut(); return ok;
}
// チンアナゴBONUS：ラウンド中にチンアナゴが光ればRUSH（告知は 1R 9.3%・2R 28.7%・3R 54.6%・3R後 7.5%）
async function chinBonus(h) {
  LySound.hit(); await cut('chin_title', 1700);
  setBg('chin_bg'); Yaku.set('off'); $('reels').style.opacity = 0; $('hudLeft').style.visibility = 'hidden';
  const c = $('cut'); showCut('chin_fish', { clear: true, y: 22 });
  c.querySelector('.ctxt.top').innerHTML = `<img src="chin_txt.webp" alt="" style="width:100%">`;
  const fish = c.querySelector('.cimg');
  const glow = async () => {
    LySound.chinGlow(); $('cab').classList.add('hitrb'); flash(200);
    fish.animate([{ filter: 'brightness(1) drop-shadow(0 0 0 #fff)' }, { filter: 'brightness(1.8) drop-shadow(0 0 24px #fff36b)' }, { filter: 'brightness(1.3) drop-shadow(0 0 30px #ff8af0)' }], { duration: 900, iterations: 2 });
    await wait(1700);
  };
  let lit = false;
  for (let r = 0; r < 3 && !lit; r++) {
    c.querySelector('.ctxt.bot').innerHTML = T(`${r + 1}R`, 'blt');
    LySound.coin(5); await wait(1300);
    if (h.up && h.round === r) { await glow(); lit = true; }
  }
  if (!lit && h.up) { c.querySelector('.ctxt.bot').innerHTML = T('……', 'blt'); await wait(900); await glow(); lit = true; }   // 3R後の告知
  hideCut(); $('cab').classList.remove('hitrb'); $('reels').style.opacity = 1; $('hudLeft').style.visibility = '';
  if (lit) { LySound.pushOk(); await cut('logo_spbonus', 1600, { top: T('RUSH突入!!', 'rbt'), fs: '10cqw' }); }
  else { await banner('チンアナゴBONUS', '終了', '3R　310個', 'blt', 1400); }
  return lit;
}

// =========================================================================
// RUSH
// =========================================================================
const RS = { mode: 'A', lampReady: false, total: 0, hist: [] };
function setLampReady(on) { RS.lampReady = on; $('btnWrap').classList.toggle('ready', on && phase === 'RUSH'); }
function payRush(disp, gain) {
  RS.total += disp; G.balls += gain; rushGainSum += gain; $('totalNum').textContent = fmt(RS.total);
  $('totalNum').animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 380 }); LySound.coin(Math.min(12, 3 + disp / 750));
}
function addHist(label, cls) { RS.hist.push({ label, cls }); const s = document.createElement('span'); s.textContent = label; if (cls) s.className = cls; $('hist').appendChild(s); }
function testRouteForce() {
  if (!testMode) return null;
  const v = $('tRoute').value; $('tRoute').value = ''; const loops = $('udSel').value;
  if (!v) return loops !== '' ? { loops: +loops } : null;
  const [kind, route] = v.split(':'); const f = { kind };
  if (kind === 'A') f.route = route;
  if (kind === 'B3000') { f.six = false; f.route3 = route; }
  if (kind === 'UD') { f.six = true; f.route = route === 'judge66' ? 'judge_ok' : route; f.j66 = route === 'judge66'; }
  if (loops !== '') f.loops = +loops;
  return f;
}
async function rush(startPay, h) {
  phase = 'RUSH'; R.add('rushes'); updateBtns();
  let mode = h.startMode; if (testMode && TF.startB) { TF.startB = false; mode = 'B'; }
  RS.mode = mode; RS.total = startPay; RS.hist = []; $('hist').innerHTML = '';
  let bonus = 1, reachedB = mode === 'B' ? 1 : 0, udBest = 0, udN = 0;
  LySound.rushStart(); await cut('logo_rush', 1500); await cut('rush_start', 1300);
  setBg('bg_rush'); Stage.set('rush'); $('cab').classList.add('rush');
  $('hudLeft').style.display = 'none'; $('hudSt').style.display = 'block'; $('rushBox').style.display = 'block'; $('hist').style.display = 'flex';
  $('totalNum').textContent = fmt(RS.total); $('hudBonus').textContent = `BONUS ${bonus}`;
  setLampReady(true); updateBtns();
  for (;;) {
    let st = SPEC.ST_N, hit = false;
    $('stNum').textContent = st; $('hudSt').classList.remove('last');
    while (st > 0) {
      if (testMode && TF.st1) { TF.st1 = false; st = 1; }
      st--; $('stNum').textContent = st;
      if (st < 10) { $('hudSt').classList.add('last'); LySound.count10(); }
      reels.forEach(r => r.classList.add('spin'));
      await sleep(Math.max(25, 140 * spd()));
      reels.forEach(r => r.classList.remove('spin'));
      const forced = testMode && TF.stHit; if (forced) TF.stHit = false;
      if (forced || rnd() < SPEC.ST) { hit = true; break; }
      setDigits(r7(), r7(), r7());
    }
    if (!hit) break;
    setLampReady(false); $('hudSt').classList.remove('last');
    bonus++; $('hudBonus').textContent = `BONUS ${bonus}`;
    const f = testRouteForce();
    let m = RS.mode; if (f && f.kind) m = f.kind === 'A' ? 'A' : 'B';
    const o = S.drawRushHit(m, rnd, f || {}); if (f && f.j66) o.judgeNum = '6or6';
    const r = await rushHit(o);
    if (r.ud) { udN++; udBest = Math.max(udBest, r.ud); }
    RS.mode = o.next; if (RS.mode === 'B') reachedB++;
    afterChange(true);
    setLampReady(true);
  }
  // 終了
  setLampReady(false); LySound.end();
  await banner('LycoReco RUSH', '終了', `TOTAL ${fmt(RS.total)}`, '', 1400);
  setBg('bg_normal'); Stage.set('normal'); $('cab').classList.remove('rush');
  $('hudLeft').style.display = ''; $('hudSt').style.display = 'none'; $('rushBox').style.display = 'none'; $('hist').style.display = 'none';
  phase = 'NORMAL';
  const total = RS.total, best = R.max('maxTotal', total);
  R.add('disp', total); R.add('bonus', bonus); R.add('modeB', reachedB); R.add('udN', udN); R.max('udMax', udBest);
  R.pushRush({ total, bonus, b: reachedB, ud: udBest, k: h.k, hist: RS.hist.map(x => x.label).join(' ') });
  R.pushLog(`RUSH終了　TOTAL ${fmt(total)}（BONUS×${bonus}）`, total >= 10000 ? 'pos' : '');
  afterChange(true); R.flush(); updateBtns();
  await showResult({ total, bonus, reachedB, udBest, best, gain: rushGainSum });
}
// RUSH中の当たり1回：V入賞 → 図柄揃い（役物） → 中身の見せ方
async function rushHit(o) {
  LySound.vin(); flash(160);
  if (o.route === 'freeze') {                                   // チンアナゴフリーズ（UD濃厚）
    dim(true); LySound.freeze(); await sleep(1500 * Math.max(.6, spd()));
    showCut('chin_fish', { clear: true, y: 22 }); LySound.chinGlow(); $('cut').querySelector('.cimg').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2) drop-shadow(0 0 30px #fff36b)' }], { duration: 500, iterations: 3, direction: 'alternate' });
    await wait(1600); hideCut(); dim(false);
  }
  drawDankon(o.dankon); if (o.dankon) { LySound.lamp(o.dankon === 'rb' ? 'rainbow' : 'blue'); await wait(900); }
  setDigits(o.num, o.num, o.num); reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  LySound.stHit(); await Yaku.drop(true, true); Yaku.reset(); drawDankon(null);
  let ud = 0;
  const goUD = async () => { ud = await ultimate(o); };
  if (o.kind === 'A' || o.route === 'walnut') {
    await cut('logo_750', 1100, { keep: o.route === 'walnut' || o.route === 'walnut_ng' });
    if (o.route === 'walnut' || o.route === 'walnut_ng') {
      hideCut(); R.add('walnut'); drawTarget(false);
      await banner('', 'ウォールナットを撃て!!', '', 'rdt', 0); await pushWait('ボタンで撃て!!'); hideBanner();
      LySound.shot(1.2); shake(10);
      if (o.route === 'walnut') { drawTarget(true); flash(300); await banner('', '命中!!', '', 'rbt', 900); drawTarget(null); Yaku.reset(); await goUD(); }
      else { await banner('', '外れた…', '', 'blt', 900); drawTarget(null); }
    }
    if (!ud) { payRush(SPEC.PAY.A, SPEC.GAIN.A); addHist('750'); R.add('n750'); }
  } else if (o.route === 'direct' || o.route === 'freeze') {
    await goUD();
  } else {
    // 3000 から始まる（そのまま／6000煽り／JUDGE）
    await cut('logo_3000', 1300, { keep: o.route !== 'plain' });
    if (o.route === 'six_ok' || o.route === 'six_ng') {
      showCut('logo_6000', { top: T('6000 BONUS CHANCE!?', 'rbt'), fs: '7cqw' });
      const img = $('cut').querySelector('.cimg'); img.animate([{ transform: 'translate(-50%,-50%) rotate(-2deg)' }, { transform: 'translate(-50%,-50%) rotate(2deg)' }], { duration: 120, iterations: Infinity, direction: 'alternate' });
      await pushWait('ボタンで6000をつかめ!!'); hideCut();
      if (o.route === 'six_ok') { LySound.pushOk(); flash(300); Yaku.reset(); await goUD(); }
      else { LySound.pushNg(); }
    } else if (o.route === 'judge_ok' || o.route === 'judge_ng') {
      R.add('judge'); hideCut(); dim(true); Yaku.set('off');
      LySound.judge(); await cut('judge_majima', 1800, { top: T('真島強襲究極JUDGE', 'pur'), fs: '7.2cqw' });
      const six6 = o.judgeNum === '6or6';
      await banner('真島強襲究極JUDGE', six6 ? '6000 or 6000' : '3000 or 6000', '', six6 ? 'rbt' : 'pur', 0);
      await pushWait('ボタンで決めろ!!'); hideBanner();
      if (o.route === 'judge_ok') { R.add('judgeOk'); LySound.pushOk(); await cut('judge_chisato', 1300); dim(false); Yaku.reset(); await goUD(); }
      else { LySound.pushNg(); await cut('sb_majima', 1300); dim(false); Yaku.set('on'); }
    }
    if (!ud) { await cut('logo_3000', 900, { bot: T('3000個 獲得', 'rdt'), fs: '7cqw' }); payRush(SPEC.PAY.B3000, SPEC.GAIN.B3000); addHist('3000', 'b'); R.add('n3000'); }
  }
  if (o.route === 'freeze') R.add('freeze');
  Yaku.reset(); hideCut(); hideBanner(); drawTarget(null);
  if (ud) R.pushLog(`ULTIMATE DRIVE ${fmt(ud)}個`, 'pos');
  return { ud };
}
// ULTIMATE DRIVE：6000 → 上乗せ（+3000）を1回ずつボタンで判定
async function ultimate(o) {
  LySound.ud(); lamp('rainbow', 1600); await cut('logo_ud', 1700);
  await cut('logo_6000', 1100); payRush(SPEC.PAY.B6000, SPEC.GAIN.B6000);
  let sum = SPEC.PAY.B6000;
  for (let i = 0; ; i++) {
    await banner('ULTIMATE DRIVE', '上乗せJUDGE', `いま ${fmt(sum)}個`, 'rbt', 0);
    await pushWait('ボタンで上乗せ!!'); hideBanner();
    if (i < o.loops) { flash(260); LySound.ud(); await cut('logo_p3000', 1100); payRush(SPEC.PAY.UD, SPEC.GAIN.UD); sum += SPEC.PAY.UD; }
    else { LySound.pushNg(); await banner('ULTIMATE DRIVE', '上乗せ終了', '', 'blt', 800); break; }
  }
  await cut('logo_udget', 1700, { bot: T(`${fmt(sum)}個`, 'rbt'), fs: '10cqw' });
  addHist(`UD ${fmt(sum)}`, 'u');
  return sum;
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
// 操作（1回転ボタン：単押し1回転・長押し連続／オート／ボタン画像／Space）
// =========================================================================
function updateBtns() {
  $('bAuto').classList.toggle('on', autoOn); $('bAuto').textContent = autoOn ? 'オート中（当たったら止まる）' : 'オート（当たるまで）';
  $('bAuto').disabled = phase === 'RUSH';
  const t = $('bHandleTxt'), s = $('bHandleSub');
  if (pushResolve) { t.textContent = 'PUSH!!'; s.textContent = 'ボタン演出'; }
  else if (phase === 'RUSH') { t.textContent = '右打ち中'; s.textContent = RS.lampReady ? 'ボタンでモード示唆（1回）' : '自動で回ります'; }
  else { t.textContent = '1回転'; s.textContent = '長押しで連続'; }
}
function setHandleVisual(on) { $('bHandle').classList.toggle('active', on); }
const modalOpen = () => !!document.querySelector('.modal.open') || $('result').style.display === 'flex';
async function loop() {
  if (busy) return; busy = true; updateBtns();
  try { do { await normalSpin(); } while ((autoOn || holding) && !modalOpen()); }
  finally { busy = false; updateBtns(); }
}
function lampCheck() { if (phase === 'RUSH' && RS.lampReady && !pushResolve) { setLampReady(false); lamp(S.pickLamp(RS.mode, rnd), 1500); updateBtns(); return true; } return false; }
function pressStart() {
  LySound.unlock();
  if (pushResolve) { pushResolve(); holdLock = true; return; }
  if (modalOpen() || holdLock) return;
  if (phase === 'RUSH') { lampCheck(); holdLock = true; return; }
  holding = true; setHandleVisual(true);
  if (!busy) loop();
}
function pressEnd() { holding = false; holdLock = false; setHandleVisual(false); }
const hb = $('bHandle');
hb.addEventListener('pointerdown', (e) => { e.preventDefault(); pressStart(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => hb.addEventListener(ev, pressEnd));
hb.addEventListener('contextmenu', (e) => e.preventDefault());
$('btnWrap').addEventListener('click', () => { LySound.unlock(); if (pushResolve) { pushResolve(); return; } lampCheck(); });
$('bAuto').addEventListener('click', () => { LySound.unlock(); if (phase === 'RUSH') return; autoOn = !autoOn; updateBtns(); if (autoOn) loop(); });
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.code !== 'Space') return;
  e.preventDefault(); if (e.repeat) return;
  if (pushResolve) { pushResolve(); holdLock = true; return; }
  if (resultClose && !document.querySelector('.modal.open')) { resultClose(); holdLock = true; return; }
  pressStart();
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') pressEnd(); });
window.addEventListener('blur', pressEnd);
document.addEventListener('pointerdown', () => LySound.unlock(), { once: true });

// =========================================================================
// 📊 データ（直近／マイデータ／称号）
// =========================================================================
const DataView = (() => {
  let tab = 'recent', per = 'day';
  const hm = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const KIND = { PREMIUM: 'Premium', FIRST: 'First', LYCORIS: 'Lycoris', CHIN: 'チンアナゴ' };
  function recent() {
    const rs = R.data.rushes.slice(0, 30), lg = R.data.log;
    return `<div class="h4">RUSH履歴（直近30回）</div><div class="list">${rs.length ? rs.map(r => `<div><span><b class="num">${fmt(r.total)}</b>個　BONUS ${r.bonus}${r.ud ? `・UD ${fmt(r.ud)}` : ''}${r.hist ? `<br><span class="sub">${esc(r.hist)}</span>` : ''}</span><span class="sub">${esc(KIND[r.k] || '')}　${hm(r.t)}</span></div>`).join('') : '<div class="empty">まだRUSHの記録がありません</div>'}</div>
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
      c('先バレ', b.sb ? `${fmt(b.sb)}（当たり ${b.sb ? Math.round(b.sbHit / b.sb * 100) : 0}%）` : '0'), c('750／3000', `${fmt(b.n750)}／${fmt(b.n3000)}`), c('JUDGE', b.judge ? `${fmt(b.judgeOk)}／${fmt(b.judge)}` : '0')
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
  function render() { document.querySelectorAll('#dataTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('dataBody').innerHTML = tab === 'recent' ? recent() : tab === 'my' ? my() : ttl(); }
  $('dataTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; LySound.cursor(); render(); });
  $('dataBody').addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (!b) return; per = b.dataset.per; render(); });
  return { render };
})();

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
$('sbSel').addEventListener('change', () => { R.data.set.sb = $('sbSel').value; R.flush(); $('sbNote').textContent = SB_NOTE[R.data.set.sb] || ''; });
(() => {   // 隠し：「先バレキャラ」の見出しを10秒長押しで、真島・千束&たきなが選べる（実機の隠しコマンドと同じ）
  let t = null; const h = $('sbHead');
  h.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(() => { if (!R.data.set.secret) { R.data.set.secret = true; R.flush(); buildSbSel(); LySound.lamp('rainbow'); toast('シークレットキャラが選べるようになりました', 3000); } }, 10000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h.addEventListener(ev, () => clearTimeout(t)));
})();
$('spdSel').addEventListener('change', () => { R.data.set.speed = $('spdSel').value; R.flush(); });
function paintSettings() {
  buildSbSel(); $('spdSel').value = R.data.set.speed;
  $('bMute').textContent = LySound.muted ? '🔇 全音：OFF（消音中）' : '🔊 全音：ON';
  $('slVol').value = Math.round(LySound.volume * 100); $('vVol').textContent = Math.round(LySound.volume * 100) + '%';
  const g = AudioEQ.get(), f = (v) => (v > 0 ? '+' : '') + v + 'dB';
  [['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => { $(s).value = g[k]; $(v).textContent = f(g[k]); });
  $('rotSel').value = R.data.set.rot;
  $('bTest').textContent = testMode ? '✅ テストモードを終わる（元に戻す）' : '🧪 テストモードに入る';
  $('bAutoPush').textContent = autoPush ? 'PUSH自動：ON' : 'PUSH自動：OFF'; $('bAutoPush').classList.toggle('on', autoPush);
}
$('bMute').addEventListener('click', () => { LySound.toggleMute(); paintSettings(); });
$('slVol').addEventListener('input', () => { LySound.setVolume($('slVol').value / 100); paintSettings(); });
$('slVol').addEventListener('change', () => LySound.coin(4));
[['low', 'eqLow'], ['mid', 'eqMid'], ['high', 'eqHigh']].forEach(([k, s]) => $(s).addEventListener('input', () => { AudioEQ.set(k, +$(s).value); paintSettings(); }));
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
$('bImport').addEventListener('click', () => { if (busy || testMode) { toast('待機中（テストモード以外）で読み込めます'); return; } $('fileIn').value = ''; $('fileIn').click(); });
$('fileIn').addEventListener('change', async () => {
  const f = $('fileIn').files[0]; if (!f) return;
  if (!confirm('今の記録を、このファイルの中身に置き換えます。よろしいですか？')) return;
  const r = R.importText(await f.text()); toast(r.msg, 3000);
  if (r.ok) { G = R.data.g; drawAll(); }
});
$('bReset').addEventListener('click', () => {
  if (busy || testMode) { toast('待機中（テストモード以外）で消せます'); return; }
  const b = $('bReset'); if (b.dataset.armed) { R.resetAll().then(() => location.reload()); return; }
  b.dataset.armed = '1'; b.textContent = 'もう一度押すと全部消えます'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'データを消す'; }, 3000);
});

// ---- 🧪 テストモード ----
function setTest(on) {
  if (on === testMode) return;
  if (busy || phase !== 'NORMAL') { toast('通常時の待機中だけ切り替えられます'); return; }
  testMode = on; R.setTest(on);
  if (on) G = JSON.parse(JSON.stringify(R.data.g));
  else { G = R.data.g; Object.assign(TF, { next: null, startB: false, stHit: false, st1: false }); $('udSel').value = ''; $('tRoute').value = ''; $('tSb').value = ''; autoPush = false; }
  document.body.classList.toggle('testing', on);
  paintSettings(); drawAll(); toast(on ? '🧪 テストモード：記録しません' : 'テストモードを終わりました（元の状態に戻しました）');
}
$('bTest').addEventListener('click', () => setTest(!testMode));
$('bAutoPush').addEventListener('click', () => { autoPush = !autoPush; paintSettings(); });
document.querySelectorAll('[data-force]').forEach(b => b.addEventListener('click', () => {
  const [k, f] = b.dataset.force.split(':'); TF.next = { k }; if (k === 'LYCORIS') TF.next.ok = f === '1'; if (k === 'CHIN') { TF.next.up = f === '1'; }
  toast(`次の回転で ${b.textContent}`); closeModal($('mSet'));
}));
document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.t; if (k === 'st1' && phase !== 'RUSH') { toast('RUSH中に使えます'); return; }
  TF[k] = true; toast(b.textContent + '（指定しました）'); closeModal($('mSet'));
}));
document.querySelectorAll('[data-lamp]').forEach(b => b.addEventListener('click', () => lamp(b.dataset.lamp, 1600)));
$('bYakuTest').addEventListener('click', async () => { if (busy) return; closeModal($('mSet')); await Yaku.drop(true); await wait(600); Yaku.reset(); });
(() => {
  const list = [['カッ', () => LySound.stop()], ['銃声', () => LySound.shot()], ['リーチ', () => LySound.reach()], ['当たり', () => LySound.hit()], ['ガシャン', () => LySound.gashan()],
    ['千束', () => LySound.jingle('chisato')], ['千束虹', () => LySound.jingle('chisato_rb')], ['たきな', () => LySound.jingle('takina')], ['ミズキ', () => LySound.jingle('mizuki')], ['クルミ', () => LySound.jingle('kurumi')], ['ロボ太', () => LySound.jingle('robota')], ['真島', () => LySound.jingle('majima')], ['千束&たきな', () => LySound.jingle('ct')],
    ['PUSH', () => LySound.pushWait()], ['成功', () => LySound.pushOk()], ['失敗', () => LySound.pushNg()], ['RUSH突入', () => LySound.rushStart()], ['V入賞', () => LySound.vin()], ['ST当たり', () => LySound.stHit()],
    ['JUDGE', () => LySound.judge()], ['フリーズ', () => LySound.freeze()], ['チンアナゴ', () => LySound.chinGlow()], ['UD', () => LySound.ud()], ['リザルト', () => LySound.result()]];
  list.forEach(([n, fn]) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = n; b.addEventListener('click', () => { LySound.unlock(); fn(); }); $('sndTest').appendChild(b); });
})();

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
function drawAll() { drawStatus(); Slump.draw(); updateBtns(); }
$('verPill').textContent = '仮版 ' + APP_VERSION;
setBg('bg_normal'); Yaku.set('on'); setDigits(7, 7, 7); drawAll();
// 演出の画像は先に読み込んでおく（初回の当たりで表示が遅れないように）
setTimeout(() => {
  ['sb_chisato', 'sb_chisato_rb', 'sb_takina', 'sb_mizuki', 'sb_kurumi', 'sb_robota', 'sb_majima', 'sb_ct', 'chin_title', 'chin_bg', 'chin_txt', 'chin_fish', 'bg_rush', 'rush_start', 'judge_chisato', 'judge_majima', 'bg_rainbow',
   'logo_rush', 'logo_first', 'logo_750', 'logo_777', 'logo_6000', 'logo_p3000', 'logo_3000', 'logo_ud', 'logo_udget', 'logo_challenge', 'logo_spbonus', 'badge_6000', 'yaku_off', 'yaku_rb', 'yaku_ct']
    .forEach(n => { const i = new Image(); i.src = n + '.webp'; });
}, 1500);
R.ready.then(changed => { if (changed && !busy && !testMode) { G = R.data.g; drawAll(); toast('端末に残っていた記録から復元しました'); } });
window.__ly = { S, R, get G() { return G; }, RateEngine, setTest, TF, get phase() { return phase; }, get RS() { return RS; }, force: (h) => { TF.next = h; } };
