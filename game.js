// =========================================================================
// game.js (ly0.2) : リコリス・リコイル（仮版）
//   通常時 1/259.7 → RUSH（ST132回転・1/97.1）。RUSH中はモードA／Bで当たりの中身が変わる
//   ・ly0.2：リゼロv17.03の土台（記録・データ画面・差玉グラフ・回転率エンジン・設定・イコライザー・
//            効果音・長押しハンドル・テストモード・更新情報）を移植。確率と払出は ly0.1 から一切変えていない
//   素材：ボタン画像（ly_btn.webp）と図柄1〜7（ly_d1〜7.webp）だけ。ほかはコードで描いている
// =========================================================================
'use strict';
const APP_VERSION = 'ly0.2';
const SPEC = {
  NORMAL: 1 / 259.7, ST: 1 / 97.1, ST_N: 132,
  // 通常時の当たり（RUSH突入は合計50%・図柄揃い約60%・チンアナゴ20%に合わせた仮の振り分け）
  ZOROI: 0.75, PREMIUM_IN_ZOROI: 0.04, ODD_IN_ZOROI: 0.46,      // 残り0.50が偶数（RUSHチャレンジ）
  CHALLENGE_OK: 0.20, CHIN_UP: 0.20,
  START_B: 0.30, A_TO_B: 0.50, B_STAY: 0.10, B_6000: 0.50, UD_LOOP: 0.50,
  PAY: { PREMIUM: 1500, FIRST: 600, LYCORIS: 600, CHIN: 300, A: 750, B3000: 3000, B6000: 6000, UD: 3000 },
  BALLS_PER_1K: 250, YEN_PER_BALL: 4
};
const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
const CHANGELOG = [
  { v: 'ly0.2', d: '2026-12-14', items: [
    '筐体の見た目を作り直しました（左右のLEDもモードの示唆に連動）',
    '効果音が付きました（設定で音量・イコライザーを変えられます）',
    '「1回転」ボタンを長押しすると連続で回ります（PCはSpace長押し）',
    '📊 データ：直近の履歴・マイデータ（今日／今月／通算）・称号',
    '📈 今日の差玉グラフ',
    '回転率が「日替わり」になりました（設定で固定にもできます）',
    '記録の保存を強くしました（二重保存・書き出し／読み込み）',
    '🧪 テストモード（記録されない別枠）'
  ] }
];

const $ = (id) => document.getElementById(id);
const rnd = Math.random;
const R = LyRecords;
let G = R.data.g;               // 持ち玉・投資・現在ハマり（テスト中は複製を使う）
let testMode = false;
const TF = { next: null, startB: false, stHit: false, b6000: false, st1: false };   // テスト用の指定（テスト中だけ効く）

const fmt = (n) => Math.round(n).toLocaleString();
const yen = (n) => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString() + '円';
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// =========================================================================
// 回転率エンジン（リゼロと同じしくみ）：端末ごと×日替わりの基準を中心に、1,000円（=250玉）ごとに前後する
//   ・回転率は玉の減る速さだけに関わり、当選確率には一切関与しない。基準は画面に出さない
//   ・ふつうの日はボーダー（約15.2）のわずか下、ゾロ目の日／7のつく日は全員共通で少し回る
// =========================================================================
const RateEngine = (() => {
  const CENTER = 15.0, MIN = 11.0, MAX = 22.0;
  const hash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const clamp = (v) => Math.min(MAX, Math.max(MIN, v));
  let dayKey = '', base = CENTER, cur = CENTER, acc = 0;
  function jst() { const d = new Date(Date.now() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function bonusOf(t) { const zoro = t.m === t.d || t.d === 11 || t.d === 22, seven = t.d % 10 === 7; return zoro && seven ? 2.5 : (zoro || seven) ? 1.5 : 0; }
  function newDay() {
    const t = jst(), key = `${t.y}${t.m}${t.d}`;
    if (key === dayKey) return;
    dayKey = key;
    const r = rng(hash(`${R.data.pid}:${key}`)), wide = r() < 0.06;
    base = clamp(CENTER + gauss(r) * (wide ? 3.4 : 1.4) + bonusOf(t));
    cur = base; acc = 0;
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
let skip = false, autoHit = false, autoRush = false, busy = false, phase = 'NORMAL';
let holding = false, holdLock = false;
const wait = (ms) => new Promise(r => setTimeout(r, skip ? Math.max(15, ms * 0.12) : ms));

function flash(ms = 260) { $('flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: skip ? 90 : ms }); }
function shake(px = 6) { if (skip) return; $('lcdFrame').animate([{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,-${px / 2}px)` }, { transform: `translate(-${px}px,${px / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 220 }); }
async function banner(t1, t2, t3 = '', cls = '', ms = 1400) {
  const b = $('banner'); b.querySelector('.t1').textContent = t1; const e2 = b.querySelector('.t2'); e2.textContent = t2; e2.className = 't2 ' + cls; b.querySelector('.t3').textContent = t3;
  b.style.display = 'flex'; if (!skip) b.animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 180 });
  await wait(ms); b.style.display = 'none';
}
let toastTimer = null;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, ms); }

// ---- ボタンのランプ（モードの示唆）：青＜緑＜赤＜虹。左右のLEDも同じ色に ----
const LAMP = { blue: '#2f7bff', green: '#2fe06a', red: '#ff3355', rainbow: 'rb' };
function pickLamp(mode) {
  const r = rnd();
  if (mode === 'B') return r < 0.07 ? 'rainbow' : r < 0.35 ? 'red' : r < 0.70 ? 'green' : 'blue';
  return r < 0.08 ? 'red' : r < 0.30 ? 'green' : 'blue';
}
let lampTimer = null, lampOff = null;
function lamp(color, ms = 1400) {
  const h = $('halo'), cab = $('cab'); clearInterval(lampTimer); clearTimeout(lampOff);
  cab.classList.remove('lp-blue', 'lp-green', 'lp-red', 'lp-rb');
  if (!color) { h.style.opacity = 0; return; }
  if (color === 'rainbow') { let k = 0; const C = ['#ff4f6e', '#ffd54a', '#59ff8a', '#33e1ff', '#b46bff']; lampTimer = setInterval(() => { h.style.boxShadow = `0 0 26px 14px ${C[k++ % 5]}`; }, 90); }
  else h.style.boxShadow = `0 0 26px 14px ${LAMP[color]}`;
  h.style.opacity = 1; cab.classList.add('lp-' + (color === 'rainbow' ? 'rb' : color));
  LySound.lamp(color);
  lampOff = setTimeout(() => { clearInterval(lampTimer); h.style.opacity = 0; cab.classList.remove('lp-blue', 'lp-green', 'lp-red', 'lp-rb'); }, skip ? Math.max(350, ms * 0.35) : ms);
}

// =========================================================================
// 液晶の背景（コードで描く彼岸花の花びら・光）。裏画面では止める
// =========================================================================
const Stage = (() => {
  const cv = $('stage'), c = cv.getContext('2d');
  let W = 0, H = 0, P = [], mode = 'normal', last = 0, t0 = performance.now();
  function size() { const r = cv.getBoundingClientRect(); if (r.width < 10) return; const dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function spawn(init) { return { x: Math.random() * W, y: init ? Math.random() * H : -20, s: 5 + Math.random() * 9, vy: 10 + Math.random() * 18, vx: -6 + Math.random() * 12, a: Math.random() * 6.28, va: -1 + Math.random() * 2, ph: Math.random() * 6.28 }; }
  function petal(p, rush) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.a);
    const s = p.s, al = rush ? 0.75 : 0.32;
    c.fillStyle = rush ? `rgba(255,${50 + (p.s * 6 | 0)},${70 + (p.s * 4 | 0)},${al})` : `rgba(255,120,140,${al})`;
    c.beginPath(); c.moveTo(0, -s * 1.6); c.bezierCurveTo(s * 0.55, -s * 0.6, s * 0.35, s * 0.9, 0, s * 1.6); c.bezierCurveTo(-s * 0.2, s * 0.6, -s * 0.45, -s * 0.7, 0, -s * 1.6); c.fill();
    c.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 33) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!W) size(); if (!W) return;
    const rush = mode === 'rush', want = rush ? 26 : 12;
    while (P.length < want) P.push(spawn(true)); if (P.length > want) P.length = want;
    c.clearRect(0, 0, W, H);
    // ゆっくり回る光の筋
    const t = (now - t0) / 1000, cx = W / 2, cy = H * 0.42;
    c.save(); c.translate(cx, cy); c.rotate(t * (rush ? 0.35 : 0.08));
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); const g = c.createLinearGradient(0, 0, W * 0.8, 0); g.addColorStop(0, rush ? 'rgba(255,80,100,.16)' : 'rgba(120,160,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, -W * 0.08); c.lineTo(W, W * 0.08); c.fill(); }
    c.restore();
    const sp = rush ? 1.8 : 1;
    P.forEach((p, i) => { p.y += p.vy * dt * sp; p.x += (p.vx + Math.sin(t + p.ph) * 10) * dt; p.a += p.va * dt * sp; if (p.y > H + 24 || p.x < -30 || p.x > W + 30) P[i] = spawn(false); petal(p, rush); });
  }
  window.addEventListener('resize', size);
  requestAnimationFrame((n) => { last = n; size(); frame(n); });
  return { set(m) { mode = m; } };
})();

// =========================================================================
// 今日の差玉グラフ（リゼロのリアルタイム差玉グラフと同じ描き方）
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

// ---- 固定枠（今日の数字）と液晶のHUD ----
function drawStatus() {
  const t = R.today();
  $('stBalls').textContent = fmt(Math.floor(G.balls));
  $('stInv').textContent = fmt(t.invest) + '円';
  $('stBal').textContent = yen(t.profit); $('stBal').className = 'num ' + (t.profit > 0 ? 'pos' : t.profit < 0 ? 'neg' : '');
  $('stSpins').textContent = fmt(t.spins);
  const hs = $('hudSpin'); if (hs) hs.textContent = fmt(G.cur);     // RUSH中は液晶の左上が「LycoReco RUSH」になるので無い
}
function afterChange(force = false) { R.sync(G); R.graphSample(force); drawStatus(); Slump.schedule(); }

// =========================================================================
// 通常時
// =========================================================================
function drawNormal() {
  if (testMode && TF.next) { const f = TF.next; TF.next = null; return f; }
  if (rnd() >= SPEC.NORMAL) return null;
  if (rnd() < SPEC.ZOROI) {
    const r = rnd();
    if (r < SPEC.PREMIUM_IN_ZOROI) return { k: 'PREMIUM' };
    if (r < SPEC.PREMIUM_IN_ZOROI + SPEC.ODD_IN_ZOROI) return { k: 'FIRST' };
    return { k: 'LYCORIS', ok: rnd() < SPEC.CHALLENGE_OK };
  }
  return { k: 'CHIN', up: rnd() < SPEC.CHIN_UP };
}
function pay(n) { G.balls += n; LySound.coin(Math.min(12, 3 + Math.round(n / 600))); }
function useBall() {
  const cost = SPEC.BALLS_PER_1K / rotNow();
  if (G.balls < cost) { G.invest += 1000; G.balls += SPEC.BALLS_PER_1K; R.add('invest', 1000); }
  G.balls -= cost; R.add('used', cost);
  if (!testMode && R.data.set.rot === 'day') RateEngine.onSpent(cost);
}
const odd = [1, 3, 5, 7], even = [2, 4, 6];
const pickFrom = (a) => a[Math.floor(rnd() * a.length)];
async function spinReels(final, reach) {
  const k = holding && !reach && !skip ? 0.45 : 1;     // 長押しの連続回転中は少し速く
  reels.forEach(r => r.classList.add('spin'));
  const tick = setInterval(() => setDigits(r7(), r7(), r7()), 70);
  await wait(skip ? 120 : 650 * k);
  clearInterval(tick); reels[0].classList.remove('spin'); setDigit(0, final[0]); if (!skip) LySound.stop();
  await wait(skip ? 40 : 220 * k);
  reels[2].classList.remove('spin'); setDigit(2, final[2]); if (!skip) LySound.stop();
  if (reach) {
    $('reachTxt').style.display = 'block'; $('reachTxt').textContent = 'リーチ'; LySound.reach();
    const t2 = setInterval(() => setDigit(1, r7()), 90);
    await wait(skip ? 300 : 2200); clearInterval(t2); $('reachTxt').style.display = 'none';
  } else await wait(skip ? 30 : 200 * k);
  reels[1].classList.remove('spin'); setDigit(1, final[1]); if (!skip) LySound.stop(reach);
}
async function normalSpin() {
  useBall(); G.cur++; R.add('spins');
  const h = drawNormal();
  if (h) { holding = false; holdLock = true; setHandleVisual(false); }    // 当たったら長押しは離すまで止める
  let final, reach = false;
  if (!h) {
    reach = rnd() < 0.06;
    const a = r7(), c = reach ? a : r7();
    let b = r7(); if (a === c && b === a) b = (b % 7) + 1;
    final = [a, b, c];
  } else {
    reach = true;
    const n = h.k === 'PREMIUM' ? 7 : h.k === 'FIRST' ? pickFrom([1, 3, 5]) : h.k === 'LYCORIS' ? pickFrom(even) : 0;
    final = h.k === 'CHIN' ? [pickFrom(odd), pickFrom(even), pickFrom(odd)] : [n, n, n];
  }
  drawStatus();
  await spinReels(final, reach);
  afterChange();
  if (!h) return false;
  await firstHit(h, final);
  return true;
}
async function firstHit(h) {
  const gap = G.cur; G.cur = 0;
  R.add('hits'); R.max('maxHama', gap);
  R.add({ PREMIUM: 'prem', FIRST: 'first', LYCORIS: 'lyco', CHIN: 'chin' }[h.k]);
  reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  flash(); shake(); LySound.hit(h.k === 'PREMIUM');
  let toRush = false, start = 0;
  if (h.k === 'PREMIUM') {
    await banner('S図柄揃い', 'Premium LycoReco BONUS', '10R　1,500個 → RUSH', 'rb', 1800); pay(SPEC.PAY.PREMIUM); start = SPEC.PAY.PREMIUM; toRush = true;
  } else if (h.k === 'FIRST') {
    await banner('奇数図柄揃い', 'First Lycoris BONUS', '4R　600個 → RUSH', '', 1500); pay(SPEC.PAY.FIRST); start = SPEC.PAY.FIRST; toRush = true;
  } else if (h.k === 'LYCORIS') {
    await banner('偶数図柄揃い', 'Lycoris BONUS', '4R　600個', 'blue', 1300); pay(SPEC.PAY.LYCORIS); start = SPEC.PAY.LYCORIS;
    toRush = await pushChance('LycoReco RUSH CHALLENGE', h.ok, '成功!! RUSH突入', '失敗…通常時へ');
    if (toRush) R.add('lycoOk');
  } else {
    await banner('ラウンド中に昇格すればRUSH', 'チンアナゴBONUS', '3R　300個', 'blue', 1300); pay(SPEC.PAY.CHIN); start = SPEC.PAY.CHIN;
    toRush = await pushChance('昇格チャンス', h.up, '昇格!! RUSH突入', '昇格ならず…');
    if (toRush) R.add('chinUp');
  }
  const name = { PREMIUM: 'Premium', FIRST: 'First Lycoris', LYCORIS: 'Lycoris', CHIN: 'チンアナゴ' }[h.k];
  log(`初当たり ${fmt(gap)}回転　${name}${toRush ? ' → RUSH' : ''}`, toRush ? 'pos' : '');
  afterChange(true); R.flush();
  if (toRush) await rush(start, h.k);
}
// ボタンを押す見せ場（オート・スキップ中は自動で押す）。ボタン画像・1回転ボタン・Space のどれでも押せる
let pushGo = null;
function pushChance(title, ok, okTxt, ngTxt) {
  return new Promise((res) => {
    const b = $('banner'); b.querySelector('.t1').textContent = title; const e2 = b.querySelector('.t2'); e2.textContent = 'ボタンを押せ!!'; e2.className = 't2 red'; b.querySelector('.t3').textContent = '';
    b.style.display = 'flex'; const bw = $('btnWrap'); bw.classList.add('push'); LySound.chance();
    let done = false;
    const go = async () => {
      if (done) return; done = true; pushGo = null; bw.classList.remove('push');
      flash(); e2.textContent = ok ? okTxt : ngTxt; e2.className = 't2 ' + (ok ? 'rb' : 'blue');
      if (ok) { lamp('rainbow', 1200); LySound.pushOk(); shake(8); } else LySound.pushNg();
      await wait(1300); b.style.display = 'none'; res(ok);
    };
    pushGo = go; updateBtns();
    if (autoHit || autoRush || skip) setTimeout(go, skip ? 250 : 1600);
  });
}
function log(txt, cls = '') { R.pushLog(txt, cls); }

// =========================================================================
// RUSH
// =========================================================================
async function rush(startPay, firstKind) {
  phase = 'RUSH'; R.add('rushes'); updateBtns();
  $('lcd').classList.add('rush'); $('cab').classList.add('rush'); Stage.set('rush');
  $('hudSt').style.display = 'block'; $('total').style.display = 'block'; $('hudLeft').textContent = 'LycoReco RUSH';
  let mode;
  if (testMode && TF.startB) { TF.startB = false; mode = 'B'; } else mode = rnd() < SPEC.START_B ? 'B' : 'A';
  let total = startPay, bonus = 1, reachedB = mode === 'B' ? 1 : 0, udBest = 0, udN = 0;
  const setTotal = (v) => { $('totalNum').textContent = fmt(v); };
  const setBonus = () => { $('hudBonus').textContent = `BONUS ${bonus}`; };
  setTotal(total); setBonus();
  LySound.rushStart();
  await banner('右打ち', 'LycoReco RUSH', 'ST132回転　継続率 約74%', 'rb', 1500);
  lamp(pickLamp(mode), 1600);
  for (;;) {
    let st = SPEC.ST_N, hit = false;
    $('stNum').textContent = st;
    while (st > 0) {
      if (!autoRush && !autoHit && !holding) await waitManual();
      if (testMode && TF.st1) { TF.st1 = false; st = 1; }
      st--; $('stNum').textContent = st;
      reels.forEach(r => r.classList.add('spin')); if (!skip) LySound.tick();
      await wait(skip ? 8 : 140);
      reels.forEach(r => r.classList.remove('spin'));
      const forced = testMode && TF.stHit; if (forced) TF.stHit = false;
      if (forced || rnd() < SPEC.ST) { hit = true; break; }
      setDigits(r7(), r7(), r7());
    }
    if (!hit) break;
    holding = false; holdLock = true; setHandleVisual(false);
    bonus++; setBonus();
    const n = mode === 'A' ? pickFrom([1, 2, 3, 4, 5, 6]) : 7; setDigits(n, n, n); flash(); shake(); LySound.stHit();
    if (mode === 'A') {
      await banner('モードA', 'LycoReco BONUS', '5R　750個', '', 1100); pay(SPEC.PAY.A); total += SPEC.PAY.A; setTotal(total);
      mode = rnd() < SPEC.A_TO_B ? 'B' : 'A'; if (mode === 'B') reachedB++;
    } else {
      let six; if (testMode && TF.b6000) { TF.b6000 = false; six = true; } else six = rnd() < SPEC.B_6000;
      if (six) {
        LySound.ud();
        await banner('モードB', 'ULTIMATE DRIVE', '6,000個 獲得!!', 'rb', 1600); pay(SPEC.PAY.B6000); total += SPEC.PAY.B6000; setTotal(total);
        let ud = SPEC.PAY.B6000;
        const fixed = testMode && $('udSel').value !== '' ? +$('udSel').value : null;
        for (let i = 0; fixed != null ? i < fixed : rnd() < SPEC.UD_LOOP; i++) {
          flash(); lamp('rainbow', 800); pay(SPEC.PAY.UD); total += SPEC.PAY.UD; ud += SPEC.PAY.UD; setTotal(total); udN++;
          $('totalNum').animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: skip ? 120 : 420 });
          await banner('ULTIMATE DRIVE', `+3,000（${fmt(ud)}）`, 'ループ!!', 'rb', 900);
        }
        await banner('ULTIMATE DRIVE', `${fmt(ud)}個 獲得`, '', 'rb', 1000);
        udBest = Math.max(udBest, ud); log(`ULTIMATE DRIVE ${fmt(ud)}個`, 'pos');
      } else {
        await banner('モードB', 'SPECIAL LycoReco BONUS', '3,000個', 'rb', 1400); pay(SPEC.PAY.B3000); total += SPEC.PAY.B3000; setTotal(total);
      }
      mode = rnd() < SPEC.B_STAY ? 'B' : 'A'; if (mode === 'B') reachedB++;
    }
    afterChange(true);
    lamp(pickLamp(mode), 1400);
  }
  // 終了
  LySound.end();
  $('lcd').classList.remove('rush'); $('cab').classList.remove('rush'); Stage.set('normal');
  $('hudSt').style.display = 'none'; $('total').style.display = 'none';
  $('hudLeft').innerHTML = '<span class="num" id="hudSpin">0</span> 回転'; phase = 'NORMAL';
  const best = R.max('maxTotal', total);
  R.add('disp', total); R.add('bonus', bonus); R.add('modeB', reachedB); R.add('udN', udN); R.max('udMax', udBest);
  R.pushRush({ total, bonus, b: reachedB, ud: udBest, k: firstKind });
  log(`RUSH終了　TOTAL ${fmt(total)}（BONUS×${bonus}）`, total >= 10000 ? 'pos' : '');
  afterChange(true); R.flush(); updateBtns();
  await showResult({ total, bonus, reachedB, udBest, best });
}
// 手動の時：1回転ボタン・ボタン画像・Space で1回ずつ進む（長押しで連続）
let manualResolve = null;
function waitManual() { return new Promise(r => { manualResolve = r; updateBtns(); }); }
function releaseManual() { if (manualResolve) { const r = manualResolve; manualResolve = null; r(); updateBtns(); return true; } return false; }

function titleOf(total) { return TITLES.filter(t => total >= t[0]).pop()[1]; }
function showResult(r) {
  return new Promise(res => {
    $('rsTotal').textContent = fmt(r.total);
    $('rsTtl').textContent = titleOf(r.total);
    $('rsBest').style.display = r.best ? 'block' : 'none';
    $('rsBonus').textContent = r.bonus + '回'; $('rsB').textContent = r.reachedB + '回'; $('rsUd').textContent = r.udBest ? fmt(r.udBest) + '個' : '-';
    $('rsNet').textContent = fmt(r.total) + '個';
    $('result').style.display = 'flex'; LySound.result();
    const close = () => { $('result').style.display = 'none'; $('rsClose').removeEventListener('click', close); resultClose = null; res(); };
    resultClose = close;
    $('rsClose').addEventListener('click', close);
    if (autoRush && skip) setTimeout(() => { if (resultClose === close) close(); }, 2500);
  });
}
let resultClose = null;

// =========================================================================
// 操作（長押しハンドル・オート・スキップ・ボタン画像・キーボード）
// =========================================================================
function updateBtns() {
  $('bAuto').classList.toggle('on', autoHit); $('bRush').classList.toggle('on', autoRush);
  $('bSkip').classList.toggle('on', skip); $('bSkip').textContent = skip ? 'スキップ：ON' : 'スキップ：OFF';
  $('bHandleTxt').textContent = pushGo ? 'ボタンを押す' : phase === 'RUSH' ? 'ST 1回転' : '1回転';
}
function setHandleVisual(on) { $('bHandle').classList.toggle('active', on); }
const modalOpen = () => !!document.querySelector('.modal.open') || $('result').style.display === 'flex';
async function loop() {
  if (busy) return; busy = true; updateBtns();
  try {
    do { const hit = await normalSpin(); if (hit && autoHit) autoHit = false; } while ((autoHit || holding) && !modalOpen());
  } finally { busy = false; updateBtns(); }
}
function pressStart() {
  LySound.unlock();
  if (pushGo) { pushGo(); holdLock = true; return; }
  if (modalOpen() || holdLock) return;
  holding = true; setHandleVisual(true);
  if (releaseManual()) return;
  if (!busy && phase === 'NORMAL') loop();
}
function pressEnd() { holding = false; holdLock = false; setHandleVisual(false); }
const hb = $('bHandle');
hb.addEventListener('pointerdown', (e) => { e.preventDefault(); pressStart(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => hb.addEventListener(ev, pressEnd));
hb.addEventListener('contextmenu', (e) => e.preventDefault());
$('btnWrap').addEventListener('click', () => { LySound.unlock(); if (pushGo) { pushGo(); return; } releaseManual(); });
$('bAuto').addEventListener('click', () => { LySound.unlock(); autoHit = !autoHit; updateBtns(); if (autoHit) { releaseManual(); loop(); } });
$('bRush').addEventListener('click', () => { autoRush = !autoRush; updateBtns(); if (autoRush) releaseManual(); });
$('bSkip').addEventListener('click', () => { skip = !skip; updateBtns(); });
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.code !== 'Space') return;
  e.preventDefault(); if (e.repeat) return;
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
    return `<div class="h4">RUSH履歴（直近30回）</div><div class="list">${rs.length ? rs.map(r => `<div><span><b class="num">${fmt(r.total)}</b>個　BONUS ${r.bonus}・B到達 ${r.b}${r.ud ? `・UD ${fmt(r.ud)}` : ''}</span><span class="sub">${esc(KIND[r.k] || '')}　${hm(r.t)}</span></div>`).join('') : '<div class="empty">まだRUSHの記録がありません</div>'}</div>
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
      c('モードB到達', fmt(b.modeB)), c('UD最大', b.udMax ? fmt(b.udMax) : '-'), c('最大ハマり', fmt(b.maxHama))
    ].join('');
    const days = Object.keys(L.days).sort().reverse().slice(0, 14);
    const dayRows = days.map(k => { const d = L.days[k]; return `<div><span>${k.slice(5).replace('-', '/')}　<span class="sub">${fmt(d.spins)}回転・RUSH ${d.rushes}</span></span><b class="num ${d.profit > 0 ? 'pos' : d.profit < 0 ? 'neg' : ''}">${yen(d.profit)}</b></div>`; }).join('');
    const seg = (k, t) => `<button data-per="${k}" class="${per === k ? 'on' : ''}">${t}</button>`;
    return `<div class="seg">${seg('day', '今日')}${seg('month', '今月')}${seg('all', '通算')}</div><div class="grid3">${cells}</div>
      <div class="h4">日別の収支（直近14日）</div><div class="list">${dayRows || '<div class="empty">まだ記録がありません</div>'}</div>
      <p class="small">初当たりの内訳（${per === 'day' ? '今日' : per === 'month' ? '今月' : '通算'}）：Premium ${fmt(b.prem)}／First ${fmt(b.first)}／Lycoris ${fmt(b.lyco)}（成功 ${fmt(b.lycoOk)}）／チンアナゴ ${fmt(b.chin)}（昇格 ${fmt(b.chinUp)}）</p>`;
  }
  function ttl() {
    const best = R.data.life.all.maxTotal;
    const rows = TITLES.map(([n, name]) => { const got = best >= n && (n > 0 || R.data.life.all.rushes > 0); return `<div class="ttlRow ${got ? '' : 'lock'}"><span class="badge">${got ? esc(name) : '？？？'}</span><span class="cond">RUSHのTOTAL ${fmt(n)}以上${got ? '　✔' : ''}</span></div>`; }).join('');
    return `<p class="small" style="margin-top:0">RUSH 1回のTOTALで決まる称号です。いちばん良かったRUSH：<b class="num" style="color:#ffd54a">${fmt(best)}</b></p><div class="list">${rows}</div>`;
  }
  function render() {
    document.querySelectorAll('#dataTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('dataBody').innerHTML = tab === 'recent' ? recent() : tab === 'my' ? my() : ttl();
  }
  $('dataTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; LySound.cursor(); render(); });
  $('dataBody').addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (!b) return; per = b.dataset.per; render(); });
  return { render };
})();

// ---- モーダル共通 ----
function openModal(id) { $(id).classList.add('open'); pressEnd(); }
function closeModal(el) { el.classList.remove('open'); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(m); }));
$('bData').addEventListener('click', () => { DataView.render(); openModal('mData'); });
$('bSet').addEventListener('click', () => { paintSettings(); openModal('mSet'); });

// =========================================================================
// ⚙️ 設定（音・イコライザー・回転率・データ・更新情報・テストモード）
// =========================================================================
function paintSettings() {
  $('bMute').textContent = LySound.muted ? '🔇 全音：OFF（消音中）' : '🔊 全音：ON';
  $('slVol').value = Math.round(LySound.volume * 100); $('vVol').textContent = Math.round(LySound.volume * 100) + '%';
  const g = AudioEQ.get(), f = (v) => (v > 0 ? '+' : '') + v + 'dB';
  [['low', 'eqLow', 'vEqLow'], ['mid', 'eqMid', 'vEqMid'], ['high', 'eqHigh', 'vEqHigh']].forEach(([k, s, v]) => { $(s).value = g[k]; $(v).textContent = f(g[k]); });
  $('rotSel').value = R.data.set.rot;
  $('bTest').textContent = testMode ? '✅ テストモードを終わる（元に戻す）' : '🧪 テストモードに入る';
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

// ---- 🧪 テストモード：記録されない別枠。終わると始める前の状態に戻る ----
function setTest(on) {
  if (on === testMode) return;
  if (busy || phase !== 'NORMAL' || modalOpen() && !$('mSet').classList.contains('open')) { toast('通常時の待機中だけ切り替えられます'); return; }
  testMode = on; R.setTest(on);
  if (on) { G = JSON.parse(JSON.stringify(R.data.g)); } else { G = R.data.g; Object.assign(TF, { next: null, startB: false, stHit: false, b6000: false, st1: false }); $('udSel').value = ''; }
  document.body.classList.toggle('testing', on);
  paintSettings(); drawAll(); toast(on ? '🧪 テストモード：記録しません' : 'テストモードを終わりました（元の状態に戻しました）');
}
$('bTest').addEventListener('click', () => setTest(!testMode));
document.querySelectorAll('[data-force]').forEach(b => b.addEventListener('click', () => {
  const [k, f] = b.dataset.force.split(':'); TF.next = { k }; if (k === 'LYCORIS') TF.next.ok = f === '1'; if (k === 'CHIN') TF.next.up = f === '1';
  toast(`次の回転で ${b.textContent}`); closeModal($('mSet'));
}));
document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.t;
  if (k === 'st1' && phase !== 'RUSH') { toast('RUSH中に使えます'); return; }
  TF[k] = true; toast(b.textContent + '（指定しました）'); closeModal($('mSet'));
}));
document.querySelectorAll('[data-lamp]').forEach(b => b.addEventListener('click', () => lamp(b.dataset.lamp, 1600)));
(() => {
  const list = [['カッ', () => LySound.stop()], ['銃声', () => LySound.shot()], ['リーチ', () => LySound.reach()], ['当たり', () => LySound.hit()], ['Premium', () => LySound.hit(true)],
    ['チャンス', () => LySound.chance()], ['成功', () => LySound.pushOk()], ['失敗', () => LySound.pushNg()], ['RUSH突入', () => LySound.rushStart()], ['ST当たり', () => LySound.stHit()],
    ['UD', () => LySound.ud()], ['リザルト', () => LySound.result()], ['RUSH終了', () => LySound.end()]];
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
setDigits(7, 7, 7); drawAll();
R.ready.then(changed => { if (changed && !busy && !testMode) { G = R.data.g; drawAll(); toast('端末に残っていた記録から復元しました'); } });
// テスト用（ブラウザのコンソールから確認）。指定はテストモード中だけ効く
window.__ly = { SPEC, R, get G() { return G; }, drawNormal, pickLamp, RateEngine, setTest, TF, force: (h) => { TF.next = h; } };
