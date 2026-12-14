// =========================================================================
// リコリス・リコイル（仮版）ly0.1
//   通常時 1/259.7 → RUSH（ST132回転・1/97.1）。RUSH中はモードA／Bで当たりの中身が変わる
//   素材：ボタン画像（ly_btn.webp）と図柄1〜7（ly_d1〜7.webp）だけ。ほかは文字と色
// =========================================================================
'use strict';
const APP_VERSION = 'ly0.1';
const SPEC = {
  NORMAL: 1 / 259.7, ST: 1 / 97.1, ST_N: 132,
  // 通常時の当たり（RUSH突入は合計50%・図柄揃い約60%・チンアナゴ20%に合わせた仮の振り分け）
  ZOROI: 0.75, PREMIUM_IN_ZOROI: 0.04, ODD_IN_ZOROI: 0.46,      // 残り0.50が偶数（RUSHチャレンジ）
  CHALLENGE_OK: 0.20, CHIN_UP: 0.20,
  START_B: 0.30, A_TO_B: 0.50, B_STAY: 0.10, B_6000: 0.50, UD_LOOP: 0.50,
  PAY: { PREMIUM: 1500, FIRST: 600, LYCORIS: 600, CHIN: 300, A: 750, B3000: 3000, B6000: 6000, UD: 3000 },
  BALLS_PER_1K: 250, YEN_PER_BALL: 4
};
const KEY = 'lyco_v1';
const $ = (id) => document.getElementById(id);
const rnd = Math.random;

// ---- 保存データ ----
const D = (() => {
  const def = { spins: 0, cur: 0, hits: 0, rushes: 0, invest: 0, balls: 0, best: 0, modeB: 0, udMax: 0, rot: 17, log: [] };
  let d; try { d = Object.assign(def, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { d = def; }
  return d;
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };

// ---- 画面の部品 ----
const reels = [0, 1, 2].map(i => $('r' + i));
const setDigit = (i, n) => { const img = reels[i].querySelector('img'); img.src = `ly_d${n}.webp`; img.alt = String(n); };
const setDigits = (a, b, c) => { setDigit(0, a); setDigit(1, b); setDigit(2, c); };
let skip = false, autoHit = false, autoRush = false, busy = false, phase = 'NORMAL';
const wait = (ms) => new Promise(r => setTimeout(r, skip ? Math.max(15, ms * 0.12) : ms));
const fmt = (n) => Math.round(n).toLocaleString();
const yen = (n) => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString() + '円';

function flash(ms = 260) { $('flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: skip ? 90 : ms }); }
async function banner(t1, t2, t3 = '', cls = '', ms = 1400) {
  const b = $('banner'); b.querySelector('.t1').textContent = t1; const e2 = b.querySelector('.t2'); e2.textContent = t2; e2.className = 't2 ' + cls; b.querySelector('.t3').textContent = t3;
  b.style.display = 'flex'; await wait(ms); b.style.display = 'none';
}
function log(txt, cls = '') {
  D.log.unshift({ t: Date.now(), txt, cls }); D.log = D.log.slice(0, 60); save(); drawLog();
}
function drawLog() {
  $('log').innerHTML = D.log.map(x => { const d = new Date(x.t); const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return `<div><span class="${x.cls}">${x.txt.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span><span style="color:#6f68a0">${hm}</span></div>`; }).join('') || '<div style="color:#6f68a0">まだ記録がありません</div>';
}
function drawStats() {
  const bal = D.balls * SPEC.YEN_PER_BALL - D.invest;
  $('sSpins').textContent = fmt(D.spins);
  $('sHits').textContent = D.hits ? `${D.hits}（1/${(D.spins / D.hits).toFixed(1)}）` : '0';
  $('sRush').textContent = fmt(D.rushes);
  $('sBal').textContent = yen(bal); $('sBal').className = bal > 0 ? 'pos' : bal < 0 ? 'neg' : '';
  $('sInv').textContent = fmt(D.invest) + '円';
  $('sBest').textContent = fmt(D.best); $('sModeB').textContent = fmt(D.modeB); $('sUd').textContent = D.udMax ? fmt(D.udMax) : '-';
  $('sCur').textContent = fmt(D.cur);
}

// ---- ボタンのランプ（モードの示唆）：青＜緑＜赤＜虹 ----
const LAMP = { blue: '#2f7bff', green: '#2fe06a', red: '#ff3355', rainbow: 'rb' };
function pickLamp(mode) {
  const r = rnd();
  if (mode === 'B') return r < 0.07 ? 'rainbow' : r < 0.35 ? 'red' : r < 0.70 ? 'green' : 'blue';
  return r < 0.08 ? 'red' : r < 0.30 ? 'green' : 'blue';
}
let lampTimer = null;
function lamp(color, ms = 1400) {
  const h = $('halo'); clearInterval(lampTimer);
  if (!color) { h.style.opacity = 0; return; }
  if (color === 'rainbow') { let k = 0; const C = ['#ff4f6e', '#ffd54a', '#59ff8a', '#33e1ff', '#b46bff']; lampTimer = setInterval(() => { h.style.boxShadow = `0 0 26px 14px ${C[k++ % 5]}`; }, 90); }
  else h.style.boxShadow = `0 0 26px 14px ${LAMP[color]}`;
  h.style.opacity = 1;
  setTimeout(() => { clearInterval(lampTimer); h.style.opacity = 0; }, skip ? Math.max(350, ms * 0.35) : ms);
}

// ---- 通常時 ----
let forceNext = null;
function drawNormal() {
  if (forceNext) { const f = forceNext; forceNext = null; return f; }
  if (rnd() >= SPEC.NORMAL) return null;
  if (rnd() < SPEC.ZOROI) {
    const r = rnd();
    if (r < SPEC.PREMIUM_IN_ZOROI) return { k: 'PREMIUM' };
    if (r < SPEC.PREMIUM_IN_ZOROI + SPEC.ODD_IN_ZOROI) return { k: 'FIRST' };
    return { k: 'LYCORIS', ok: rnd() < SPEC.CHALLENGE_OK };
  }
  return { k: 'CHIN', up: rnd() < SPEC.CHIN_UP };
}
function pay(n) { D.balls += n; }
function useBall() {
  const cost = SPEC.BALLS_PER_1K / D.rot;
  if (D.balls < cost) { D.invest += 1000; D.balls += SPEC.BALLS_PER_1K; }
  D.balls -= cost;
}
const odd = [1, 3, 5, 7], even = [2, 4, 6];
const pickFrom = (a) => a[Math.floor(rnd() * a.length)];
async function spinReels(final, reach) {
  reels.forEach(r => r.classList.add('spin'));
  const tick = setInterval(() => setDigits(1 + Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 7)), 70);
  await wait(skip ? 120 : 650);
  clearInterval(tick); reels[0].classList.remove('spin'); setDigit(0, final[0]);
  await wait(skip ? 40 : 220);
  reels[2].classList.remove('spin'); setDigit(2, final[2]);
  if (reach) {
    $('reachTxt').style.display = 'block'; $('reachTxt').textContent = 'リーチ';
    const t2 = setInterval(() => setDigit(1, 1 + Math.floor(rnd() * 7)), 90);
    await wait(skip ? 300 : 2200); clearInterval(t2); $('reachTxt').style.display = 'none';
  } else await wait(skip ? 30 : 200);
  reels[1].classList.remove('spin'); setDigit(1, final[1]);
}
async function normalSpin() {
  useBall(); D.spins++; D.cur++;
  const h = drawNormal();
  let final, reach = false;
  if (!h) {
    reach = rnd() < 0.06;
    const a = 1 + Math.floor(rnd() * 7), c = reach ? a : 1 + Math.floor(rnd() * 7);
    let b = 1 + Math.floor(rnd() * 7); if (a === c && b === a) b = (b % 7) + 1;
    final = [a, b, c];
  } else {
    reach = true;
    const n = h.k === 'PREMIUM' ? 7 : h.k === 'FIRST' ? pickFrom([1, 3, 5]) : h.k === 'LYCORIS' ? pickFrom(even) : 0;
    final = h.k === 'CHIN' ? [pickFrom(odd), pickFrom(even), pickFrom(odd)] : [n, n, n];
  }
  await spinReels(final, reach);
  drawStats();
  if (!h) return false;
  await firstHit(h, final);
  return true;
}
async function firstHit(h, final) {
  const gap = D.cur; D.hits++; D.cur = 0;
  reels.forEach(r => r.classList.add('win')); setTimeout(() => reels.forEach(r => r.classList.remove('win')), 600);
  flash();
  let toRush = false, start = 0;
  if (h.k === 'PREMIUM') {
    await banner('S図柄揃い', 'Premium LycoReco BONUS', '10R　1,500個 → RUSH', 'rb', 1800); pay(SPEC.PAY.PREMIUM); start = SPEC.PAY.PREMIUM; toRush = true;
  } else if (h.k === 'FIRST') {
    await banner('奇数図柄揃い', 'First Lycoris BONUS', '4R　600個 → RUSH', '', 1500); pay(SPEC.PAY.FIRST); start = SPEC.PAY.FIRST; toRush = true;
  } else if (h.k === 'LYCORIS') {
    await banner('偶数図柄揃い', 'Lycoris BONUS', '4R　600個', 'blue', 1300); pay(SPEC.PAY.LYCORIS); start = SPEC.PAY.LYCORIS;
    toRush = await pushChance('LycoReco RUSH CHALLENGE', h.ok, '成功!! RUSH突入', '失敗…通常時へ');
  } else {
    await banner('ラウンド中に昇格すればRUSH', 'チンアナゴBONUS', '3R　300個', 'blue', 1300); pay(SPEC.PAY.CHIN); start = SPEC.PAY.CHIN;
    toRush = await pushChance('昇格チャンス', h.up, '昇格!! RUSH突入', '昇格ならず…');
  }
  const name = { PREMIUM: 'Premium', FIRST: 'First Lycoris', LYCORIS: 'Lycoris', CHIN: 'チンアナゴ' }[h.k];
  log(`初当たり ${fmt(gap)}回転　${name}${toRush ? ' → RUSH' : ''}`, toRush ? 'pos' : '');
  save(); drawStats();
  if (toRush) await rush(start);
}
// ボタンを押す見せ場（オート中は自動で押す）
function pushChance(title, ok, okTxt, ngTxt) {
  return new Promise(async (res) => {
    const b = $('banner'); b.querySelector('.t1').textContent = title; const e2 = b.querySelector('.t2'); e2.textContent = 'ボタンを押せ!!'; e2.className = 't2'; b.querySelector('.t3').textContent = '';
    b.style.display = 'flex'; const bw = $('btnWrap'); bw.classList.add('push');
    let done = false;
    const go = async () => {
      if (done) return; done = true; bw.classList.remove('push'); bw.removeEventListener('click', go);
      flash(); e2.textContent = ok ? okTxt : ngTxt; e2.className = 't2 ' + (ok ? 'rb' : 'blue');
      if (ok) lamp('rainbow', 1200);
      await wait(1300); b.style.display = 'none'; res(ok);
    };
    bw.addEventListener('click', go);
    if (autoHit || autoRush || skip) setTimeout(go, skip ? 250 : 1600);
  });
}

// ---- RUSH ----
async function rush(startPay) {
  phase = 'RUSH'; D.rushes++;
  $('lcd').classList.add('rush'); $('hudSt').style.display = 'block'; $('total').style.display = 'block';
  $('hudLeft').textContent = 'LycoReco RUSH'; $('modeTag').textContent = 'RUSH';
  let mode = rnd() < SPEC.START_B ? 'B' : 'A', total = startPay, bonus = 1, reachedB = mode === 'B' ? 1 : 0, udBest = 0;
  const setTotal = (v) => { $('totalNum').textContent = fmt(v); };
  setTotal(total);
  await banner('右打ち', 'LycoReco RUSH', 'ST132回転　継続率 約74%', 'rb', 1500);
  lamp(pickLamp(mode), 1600);
  for (;;) {
    let st = SPEC.ST_N, hit = false;
    $('stNum').textContent = st;
    while (st > 0) {
      if (!autoRush && !autoHit) { await waitManual(); }
      st--; $('stNum').textContent = st;
      reels.forEach(r => r.classList.add('spin'));
      await wait(skip ? 8 : 140);
      reels.forEach(r => r.classList.remove('spin'));
      if (rnd() < SPEC.ST) { hit = true; break; }
      setDigits(1 + Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 7));
    }
    if (!hit) break;
    bonus++;
    const n = mode === 'A' ? pickFrom([1, 2, 3, 4, 5, 6]) : 7; setDigits(n, n, n); flash();
    if (mode === 'A') {
      await banner('モードA', 'LycoReco BONUS', '5R　750個', '', 1100); pay(SPEC.PAY.A); total += SPEC.PAY.A; setTotal(total);
      mode = rnd() < SPEC.A_TO_B ? 'B' : 'A'; if (mode === 'B') reachedB++;
    } else {
      if (rnd() < SPEC.B_6000) {
        await banner('モードB', 'ULTIMATE DRIVE', '6,000個 獲得!!', 'rb', 1600); pay(SPEC.PAY.B6000); total += SPEC.PAY.B6000; setTotal(total);
        let ud = SPEC.PAY.B6000;
        while (rnd() < SPEC.UD_LOOP) {
          flash(); lamp('rainbow', 800); pay(SPEC.PAY.UD); total += SPEC.PAY.UD; ud += SPEC.PAY.UD; setTotal(total);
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
    save(); drawStats();
    lamp(pickLamp(mode), 1400);
  }
  // 終了
  $('lcd').classList.remove('rush'); $('hudSt').style.display = 'none'; $('total').style.display = 'none';
  $('hudLeft').textContent = '通常時'; $('modeTag').textContent = '通常時'; phase = 'NORMAL';
  D.best = Math.max(D.best, total); D.modeB += reachedB; D.udMax = Math.max(D.udMax, udBest);
  log(`RUSH終了　TOTAL ${fmt(total)}（BONUS×${bonus}）`, total >= 10000 ? 'pos' : '');
  save(); drawStats();
  await showResult({ total, bonus, reachedB, udBest });
}
// 手動の時：1回転ボタン or ボタン画像で1回ずつ進む
let manualResolve = null;
function waitManual() { return new Promise(r => { manualResolve = r; updateBtns(); }); }

const TITLES = [[0, '店長'], [5000, 'ミズキ'], [10000, 'クルミ'], [20000, 'たきな'], [30000, '千束'], [50000, '平和と混沌のバランスを取り戻す者']];
function showResult(r) {
  return new Promise(res => {
    $('rsTotal').textContent = fmt(r.total);
    $('rsTtl').textContent = TITLES.filter(t => r.total >= t[0]).pop()[1];
    $('rsBonus').textContent = r.bonus + '回'; $('rsB').textContent = r.reachedB + '回'; $('rsUd').textContent = r.udBest ? fmt(r.udBest) + '個' : '-';
    $('rsNet').textContent = fmt(r.total) + '個';
    $('result').style.display = 'flex';
    const close = () => { $('result').style.display = 'none'; $('rsClose').removeEventListener('click', close); res(); };
    $('rsClose').addEventListener('click', close);
    if (autoRush && skip) setTimeout(() => { if ($('result').style.display === 'flex') close(); }, 2500);
  });
}

// ---- 操作 ----
function updateBtns() {
  $('bAuto').classList.toggle('on', autoHit); $('bRush').classList.toggle('on', autoRush);
  $('bSkip').classList.toggle('on', skip); $('bSkip').textContent = skip ? 'スキップ：ON' : 'スキップ：OFF';
  $('bSpin').disabled = busy && !manualResolve;
  $('bSpin').textContent = phase === 'RUSH' ? 'ST 1回転' : '1回転';
}
async function loop() {
  if (busy) return; busy = true; updateBtns();
  try {
    do { const hit = await normalSpin(); if (hit && autoHit) { autoHit = false; } } while (autoHit);
  } finally { busy = false; updateBtns(); }
}
$('bSpin').addEventListener('click', () => {
  if (manualResolve) { const r = manualResolve; manualResolve = null; r(); updateBtns(); return; }
  loop();
});
$('btnWrap').addEventListener('click', () => { if (manualResolve && !$('btnWrap').classList.contains('push')) { const r = manualResolve; manualResolve = null; r(); updateBtns(); } });
$('bAuto').addEventListener('click', () => { autoHit = !autoHit; updateBtns(); if (autoHit) { if (manualResolve) { const r = manualResolve; manualResolve = null; r(); } loop(); } });
$('bRush').addEventListener('click', () => { autoRush = !autoRush; updateBtns(); if (autoRush && manualResolve) { const r = manualResolve; manualResolve = null; r(); } });
$('bSkip').addEventListener('click', () => { skip = !skip; updateBtns(); });
$('bReset').addEventListener('click', () => {
  if (busy) return;
  const b = $('bReset'); if (b.dataset.armed) { localStorage.removeItem(KEY); location.reload(); return; }
  b.dataset.armed = '1'; b.textContent = 'もう一度押すと消えます'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'データを消す'; }, 3000);
});
// 回転率
(() => { const s = $('rotSel'); for (let v = 13; v <= 21; v++) { const o = document.createElement('option'); o.value = v; o.textContent = v; s.appendChild(o); } s.value = D.rot; s.addEventListener('change', () => { D.rot = +s.value; save(); }); })();
// キーボード（パソコン）：Space＝1回転
window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); $('bSpin').click(); } });

setDigits(7, 7, 7); drawStats(); drawLog(); updateBtns();
// テスト用（ブラウザのコンソールから確認）
window.__ly = { SPEC, D, drawNormal, pickLamp, force: (h) => { forceNext = h; } };
