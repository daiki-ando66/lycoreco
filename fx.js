// =========================================================================
// fx.js (ly0.7) : 液晶の「舞台」演出（リゼロの見せ方を参考に作り直したもの）
//   ・Fx.scene  ：背景（色）→ 回る光の筋 → 後光 → 画像（叩きつけ）→ キラキラ → 虹枠。画像の貼り付け感を消す
//   ・Fx.impact ：白フラッシュ＋揺れ＋光の粒
//   ・Fx.dark   ：暗転→無音の静止（金の線が走る）
//   ・Fx.reveal ：文字画像を左から右へスーッと出して、光の筋を走らせる
//   ・Fx.num    ：画像の数字（金 gd / 虹 rd）で数を組み立てる
//   ※ 見せ方だけ。抽選・出玉には関わらない
// =========================================================================
const Fx = (() => {
  const $ = (id) => document.getElementById(id);
  const root = () => $('fx');
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const BG = {
    dark: 'radial-gradient(ellipse at 50% 50%,#1a1030 0%,#05030c 70%)',
    gold: 'radial-gradient(ellipse at 50% 55%,#fff3b0 0%,#ffb21e 30%,#a24b00 70%,#2a0f00 100%)',
    red: 'radial-gradient(ellipse at 50% 55%,#ffd0a0 0%,#ff4a1c 32%,#7a0710 72%,#1a0003 100%)',
    blue: 'radial-gradient(ellipse at 50% 55%,#dff6ff 0%,#3fb5ff 32%,#0b2f8a 72%,#020818 100%)',
    yellow: 'radial-gradient(ellipse at 50% 55%,#fffbe0 0%,#ffe14a 34%,#c27b00 74%,#2a1600 100%)',
    purple: 'radial-gradient(ellipse at 50% 50%,#e9b8ff 0%,#8b2bd6 26%,#2a0a55 62%,#06010f 100%)',
    rainbow: 'radial-gradient(circle at 50% 50%,transparent 30%,rgba(20,0,40,.45) 100%),conic-gradient(from 0deg,#ff1f4b,#ffb300,#2fe05a,#00b4ff,#8a3bff,#ff1f4b)',
    fire: 'radial-gradient(ellipse at 50% 70%,#fff0a0 0%,#ff9a1c 22%,#d4220a 50%,#3a0200 85%)'
  };
  const RAY = { gold: 'rgba(255,240,170,.55)', red: 'rgba(255,200,150,.45)', blue: 'rgba(200,240,255,.5)', yellow: 'rgba(255,255,220,.55)', purple: 'rgba(230,170,255,.4)', rainbow: 'rgba(255,255,255,.26)', fire: 'rgba(255,220,140,.5)', dark: 'rgba(255,255,255,.12)' };
  const div = (p, css, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; if (css) d.style.cssText = css; p.appendChild(d); return d; };

  // 舞台。戻り値の .img に後から animate を掛けられる。clear() で消す
  function scene(src, o = {}) {
    const host = root(); const bg = o.bg || 'dark';
    const s = div(host, 'position:absolute;inset:0;overflow:hidden;', 'fxs');
    const back = div(s, `position:absolute;inset:-30%;background:${BG[bg] || bg};`);
    if (bg === 'rainbow') back.style.animation = 'fxRot 5s linear infinite';
    // ly0.8：用意してもらった背景の絵（縦長に切り抜き済み）。少しずつ寄って動きを出す
    if (o.bgimg) { const z = o.bgZoom || [1.06, 1.16]; const bi = div(s, `position:absolute;inset:0;background:url(${o.bgimg}.webp) center/cover;filter:${o.bgf || 'none'};`); bi.animate([{ transform: `scale(${z[0]})` }, { transform: `scale(${z[1]})` }], { duration: 9000, fill: 'forwards' }); }   // ly1.7：bgZoom＝縦長の絵は寄りすぎない
    // 横長の絵：同じ絵をぼかして敷き、上に横いっぱいで置く
    if (o.wide) { div(s, `position:absolute;inset:-6%;background:url(${o.wide}.webp) center/cover;filter:blur(14px) brightness(.55) saturate(1.3);`);
      const wi = document.createElement('img'); wi.src = o.wide + '.webp'; wi.alt = ''; wi.style.cssText = `position:absolute;left:0;width:100%;top:${o.wideTop || '50%'};transform:translateY(-50%);box-shadow:0 0 30px rgba(0,0,0,.6);`; s.appendChild(wi); }
    if (o.blur && src) div(s, `position:absolute;inset:-10%;background:url(${src}) center/cover;filter:blur(16px) brightness(.5) saturate(1.4);`);
    if (o.rays === true) div(s, `position:absolute;left:50%;top:${o.y || '57%'};width:240%;aspect-ratio:1;transform:translate(-50%,-50%);background:repeating-conic-gradient(${RAY[bg] || RAY.dark} 0 6deg,transparent 6deg 18deg);animation:fxSpin ${o.raySpeed || 9}s linear infinite;mix-blend-mode:screen;`, 'fxray');
    if ((!(o.bgimg || o.wide) && o.halo !== false) || (o.halo && o.halo !== false)) div(s, `position:absolute;left:50%;top:${o.y || '57%'};width:120%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(255,255,255,${o.halo || .55}),transparent 70%);mix-blend-mode:screen;`);
    let img = null;
    if (src) {
      img = document.createElement('img'); img.src = src; img.alt = '';
      img.style.cssText = `position:absolute;left:50%;top:${o.y || '58%'};width:${o.w || '86%'};transform:translate(-50%,-50%);filter:drop-shadow(0 6px 16px rgba(0,0,0,.6));`;
      if (o.cover) img.style.cssText = `position:absolute;left:0;top:${o.top || '0'};width:100%;height:${o.h || '100%'};object-fit:cover;`;
      s.appendChild(img);
    }
    if (o.sparkle === true) div(s, 'position:absolute;inset:0;pointer-events:none;', 'fxspark');
    if (o.frame === 'rainbow') div(s, 'position:absolute;inset:0;pointer-events:none;', 'fxrbframe');
    if (o.frame === 'gold') div(s, 'position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 4px #ffd54a,inset 0 0 26px 8px rgba(255,200,60,.8);');
    s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: o.fadeIn || 110, fill: 'forwards' });   // ly1.5：切り替えを速く（前の場面が残って見えないように）
    return { el: s, img, add(srcAdd, css) { const i = document.createElement('img'); i.src = srcAdd; i.alt = ''; i.style.cssText = 'position:absolute;left:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 10px rgba(0,0,0,.7));' + (css || ''); s.appendChild(i); return i; },
      async out(ms = 150) { s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }); await wait(ms); s.remove(); },
      clear() { s.remove(); } };
  }
  // 叩きつけ（大きく明るい状態から、少し縮んで止まる）
  function slam(el, ms = 520, from = 1.7) {
    if (!el) return;
    // ly1.3：形（transform）だけ最後の状態を保つ。明るさ（filter）は保たない（光るロゴのエフェクトを邪魔しないため）
    el.animate([{ transform: `translate(-50%,-50%) scale(${from})`, opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(.95)', opacity: 1, offset: .35 },
      { transform: 'translate(-50%,-50%) scale(1.03)', offset: .6 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'forwards' });
    el.animate([{ filter: 'brightness(2.6) saturate(1.5)' }, { filter: 'brightness(1.4)', offset: .35 }, { filter: 'brightness(1.1)', offset: .6 }, { filter: 'brightness(1)' }], { duration: ms, easing: 'cubic-bezier(.2,.9,.2,1)' });
  }
  // 横からスライドして止まる
  function slide(el, ms = 420, dir = 1) {
    if (!el) return;
    el.animate([{ transform: `translate(${-50 - 120 * dir}%,-50%) skewX(${-12 * dir}deg)`, opacity: 0 }, { transform: 'translate(-46%,-50%) skewX(0)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
  }
  // 文字画像を左から右へ出して、光の筋を走らせる（リゼロの金文字の出し方）
  async function reveal(el, ms = 700) {
    if (!el) return;
    el.animate([{ clipPath: 'inset(0 100% 0 0)', filter: 'brightness(2.4)' }, { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
    await wait(ms);
    const sh = document.createElement('div'); const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect();
    sh.style.cssText = `position:absolute;left:${r.left - pr.left}px;top:${r.top - pr.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;mix-blend-mode:screen;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.95) 50%,transparent 60%);background-size:250% 100%;animation:fxShine 1.6s linear infinite;-webkit-mask:url(${el.src}) center/contain no-repeat;mask:url(${el.src}) center/contain no-repeat;`;
    el.parentElement.appendChild(sh);
  }
  // 衝撃：白フラッシュ＋揺れ（ly1.0：光の粒はなし）
  function impact({ color = '#fff', px = 9, n = 70 } = {}) {
    const f = div(root(), `position:absolute;inset:0;background:${color};pointer-events:none;z-index:30;`);
    f.animate([{ opacity: .92 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => f.remove(), 560);
    shakeLcd([[0, 0], [px, -px / 2], [-px, px / 2], [px / 2, px / 3], [0, 0]], 300);
  }
  // ly2.5：揺れ。液晶と役物を別々に同じだけ動かす（枠ごと動かすと役物が筐体の枠の後ろに回るため）。
  //   translate を使うので、役物の落ちた時の拡大（transform）とぶつからない
  function shakeLcd(pts, ms) {
    if (window.CSS && CSS.supports && CSS.supports('translate', '1px 1px')) {
      const kf = pts.map(([x, y]) => ({ translate: `${x}px ${y}px` }));
      ['lcd', 'yaku'].forEach(id => { const e = $(id); if (e) e.animate(kf, { duration: ms }); });
    } else {
      $('lcdFrame').animate(pts.map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), { duration: ms });
    }
  }
  // 暗転→無音の静止。真ん中に金の線が走る
  async function dark(ms = 900, { beam = true, fade = 260 } = {}) {
    const d = div(root(), 'position:absolute;inset:0;background:#000;z-index:25;opacity:0;', 'fxdark');
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, fill: 'forwards' });
    await wait(fade);
    if (beam) { const b = div(d, 'position:absolute;left:0;right:0;top:50%;height:2px;background:linear-gradient(90deg,transparent,#fde68a,transparent);');
      b.animate([{ opacity: 0, transform: 'scaleX(.05)' }, { opacity: .95, transform: 'scaleX(1)', offset: .7 }, { opacity: 0, transform: 'scaleX(1)' }], { duration: Math.max(200, ms - 40), fill: 'forwards' }); }
    await wait(ms);
    return { el: d, async off(ms2 = 200) { d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms2, fill: 'forwards' }); await wait(ms2); d.remove(); }, remove() { d.remove(); } };
  }
  // 数字（画像）：set = 'gd'（金）・'rd'（虹）。h = 高さ（cqw）
  function num(n, set = 'gd', h = 9, gap = -.08) {
    const s = String(n).replace(/,/g, ''); /* ly1.3：画像の数字にコンマは入れない */ return `<span class="fxnum" style="--h:${h}cqw;--g:${gap}em">${[...s].map(ch => /\d/.test(ch) ? `<img src="${set}${ch}.webp" alt="${ch}">` : ch === '+' ? `<img class="plus" src="rd_plus.webp" alt="+">` : `<b>${ch}</b>`)   /* ly1.7：＋は宝石の画像 */.join('')}</span>`;
  }
  // 小さいアイコンをポンと出す（位置は % 指定）
  function pop(src, { x = 50, y = 50, w = 26, ms = 900, glow = '#fff', keep = false } = {}) {
    const i = document.createElement('img'); i.src = src; i.alt = '';
    i.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:${w}%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;filter:drop-shadow(0 0 12px ${glow});`;
    root().appendChild(i);
    i.animate([{ transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92)', opacity: 1, offset: .45 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' });
    if (!keep) setTimeout(() => { i.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); setTimeout(() => i.remove(), 220); }, ms);
    return i;
  }
  // 場面と場面のすき間で、うしろのRUSH画面が見えないように黒を敷く（clearAll で消える）
  function base() { const r = root(); if (r && !r.querySelector('.fxbase')) { const d = document.createElement('div'); d.className = 'fxbase'; d.style.cssText = 'position:absolute;inset:0;background:#000;'; r.insertBefore(d, r.firstChild); } }
  // ly1.3：光るロゴ（画像単位）。この一覧の画像は、どこに出しても自動で光る（輪郭がふわっと光って、ときどきキラッ）
  const SHINE = /(?:^|\/)(logo_3000|logo_6000|logo_6000gift|logo_p3000|num3000_rb|logo_ud|logo_udget|badge_6000|t_total9000|logo_spbonus|logo_rush)\.webp/;
  const mark = (el) => { if (el && el.tagName === 'IMG') el.classList.toggle('shine', SHINE.test(el.getAttribute('src') || '')); };
  try {
    new MutationObserver((ms) => { for (const m of ms) {
      if (m.type === 'attributes') mark(m.target);
      else m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; mark(n); n.querySelectorAll && n.querySelectorAll('img').forEach(mark); });
    } }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  } catch (e) {}
  function clearAll() { const r = root(); if (r) r.innerHTML = ''; }
  function vibe(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  return { base, scene, slam, slide, reveal, impact, shakeLcd, dark, num, pop, clearAll, vibe, wait };
})();
