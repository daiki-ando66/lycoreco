'use strict';
// =========================================================================
// hall-link.js（ly1.9）：KingAndoサウザンド（ホール）とのつなぎ。共通部品 /common/kingando.js（ka1.1）
//   ★このファイルはホールのチャットだけが直します（約束ごと v5）。台のチャットは触らない
//   ・game.js のあとに読む。game.js の G・R・phase などをそのまま使う
//   ・ly1.8 では game.js の一番下にあったものを、そのまま移した（ly1.9：「あとで」を灰色に）
//   ・ly3.0：日付が変わったら台の総回転なども0に（先にホールで精算されていても）
//   ・ly3.0：RUSHの連チャン数・UD回数も共通部品に渡す（ホールの「みんなの履歴」用）
//   ・ly2.0：ランキングに収支の推移（trend）・実測回転率（rot）・最大連チャン（mc）も送る（人を押した時の詳細用）
//   ・持ち玉はホール共通の財布。収支・差玉は「座ってから」の増減で出す
//   ・テスト中は、財布・まとめ・Firebase に一切書かない（KA 側でも止まる）
//   ・kingando.js が読めなかったとき（window.KA が無い）は、今までどおり単体で動く
// =========================================================================
const Hall = (() => {
  const on = !!(window.KA && KA.unit);
  const FB = 'https://dayan66-default-rtdb.asia-southeast1.firebasedatabase.app', ALL_MIN = 10000;
  let ready = false, hold = false, lastSp = 0, lastHits = 0, sumAt = 0, balSig = '', balAt = 0, flushing = false, asked = false;
  const test = () => testMode;
  const isIdle = () => phase === 'NORMAL' && !resultClose;
  const onl = () => { const d = R.data; if (!d.onl || typeof d.onl !== 'object') d.onl = { outbox: [] }; if (!Array.isArray(d.onl.outbox)) d.onl.outbox = []; return d.onl; };
  const onlineOn = () => on && R.data.set.online !== false;
  const nameOf = () => (KA.player && KA.player.name) || '';
  const k8 = (k) => String(k).replace(/-/g, '');                     // 'YYYY-MM-DD' → 'YYYYMMDD'、'YYYY-MM' → 'YYYYMM'
  const conv = (o) => { const r = {}; Object.keys(o || {}).forEach(k => r[k8(k)] = o[k]); return r; };
  const n0 = (v) => (Number.isFinite(+v) ? Math.round(+v) : 0);
  function net(path, opt) { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 9000); return fetch(FB + path, Object.assign({ signal: ac.signal, cache: 'no-store' }, opt)).finally(() => clearTimeout(tm)); }
  // ---- まとめ（生涯収支のもと） ----
  function summary() { if (!on || test()) return; try { const L = R.data.life; KA.summary({ ver: APP_VERSION, all: L.all, days: conv(L.days), months: conv(L.months) }); } catch (e) {} }
  // ---- 財布へ・みんなのデータへ（1秒ごと） ----
  function sync() {
    if (!on || !ready || hold) return;
    if (!test()) {
      if (G.sday !== R.dayOf() && isIdle()) { sessionDay(); try { drawAll(); } catch (e) {} }
      KA.wallet.sync(G.balls, G.invest);
      const a = R.data.life.all, ds = a.spins - lastSp, dh = a.hits - lastHits;
      if (ds > 0) KA.track('spin', ds); if (dh > 0) KA.track('hit', dh, { feed: false });      // ly3.4：みんなの履歴へは single() と rushDone から
      lastSp = a.spins; lastHits = a.hits;
      if (Date.now() - sumAt > 10000) { sumAt = Date.now(); summary(); }
      if (onlineOn() && Date.now() - balAt > 45000) pushBal(false);
    }
    KA.busy(!test() && !resultClose && (phase === 'RUSH' || phase === 'RPRESENT' || (phase === 'PRESENT' && presentHit)));   // ハズレの演出中は注意を出さない
  }
  // 財布の持ち玉を台に入れる（起動時・記録を読み直した時）
  function attach() {
    G.balls = KA.wallet.balls; G.sit = G.balls; G.invest = 0; G.lastV = G.balls * 4 - G.invest;
    KA.wallet.resetRef(0);
    const a = R.data.life.all; lastSp = a.spins; lastHits = a.hits;
  }
  // ly3.0：先にホールや別の台で日付の精算が済んでいると onDayEnd が呼ばれないので、台のセッションの数字（総回転・ハマり・グラフ）は台の側の日付で0に戻す。持ち玉・通算には触らない
  function sessionDay() {
    if (test()) return;
    const d = R.dayOf(); if (G.sday === d) return;
    if (G.sday) Object.assign(G, { cur: 0, spins: 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0 });
    else G.spins = 0;                                                   // 初めて：前の日から続いていた総回転だけ0に
    G.sday = d; R.flush();
  }
  function reattach() { if (on && ready && !test()) { attach(); drawAll(); } }
  function onDayEnd() {                                                 // 日付が変わった：財布は共通部品が精算済み。台のセッションも0から
    hold = true;
    try { stopAuto(); Object.assign(G, { balls: 0, invest: 0, cur: 0, spins: 0, lastV: 0, sit: 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0, sday: R.dayOf() }); R.flush(); } catch (e) {} finally { hold = false; }
    KA.wallet.resetRef(0);
    try { lcdStatus('STANDBY', '日付が変わったので精算しました'); drawAll(); } catch (e) {}
    sync();
  }
  // ly3.4：RUSHにならなかった当たりを、みんなの履歴へ（チンアナゴは送らない。昇格した時は rushDone からRUSHとして送る）
  function single() { if (on && ready && !test() && KA.feedSingle) KA.feedSingle(); }
  // ---- リコリコのランキング（/lyco/rush・/lyco/bal。リゼロと同じ形。無い項目は0） ----
  function rushDone(total, chains, udN, d) {
    if (test()) return;
    try { R.max('mc', n0(chains)); } catch (e) {}   // ly2.0：最大連チャン（ホールなしでも残す）
    if (!on) return;
    KA.track('rush', total, { chains: n0(chains), ud: n0(udN), d });   // d：10万円勝負の一撃王の内訳（UD回数・合計・最大・3000・750。kingando.js の rushDet と順番をそろえる）  // ly3.0：みんなの履歴にも（KA側で送る）
    if (!onlineOn() || !(total > 0)) return;
    const id = 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const o = onl(); o.outbox.push({ id, p: { disp: n0(total), chains: Math.max(1, n0(chains)), n6000: n0(udN), ts: Date.now(), no: KA.unit } }); o.outbox = o.outbox.slice(-60);
    R.flush(); setTimeout(() => { flush(); pushBal(true); }, 1500);
  }
  async function flush() {
    if (flushing || !onlineOn() || test()) return;
    const o = onl(); if (!o.outbox.length) return;
    if (!nameOf()) { askName(); return; }                               // 名前が決まるまで送らない（送信待ちに残す）
    flushing = true;
    try {
      for (const it of o.outbox.slice()) {
        const p = it.p, k = KA.jst(p.ts), v = { name: nameOf(), disp: p.disp, chains: p.chains, n6000: p.n6000, wed: 0, ts: p.ts };
        if (!it.noNo && p.no >= 100 && p.no <= 999) v.no = p.no;
        const b = {}; b[`lyco/rush/day/${k.d}/${it.id}`] = v; b[`lyco/rush/month/${k.m}/${it.id}`] = v; if (p.disp >= ALL_MIN) b[`lyco/rush/all/${it.id}`] = v;
        let res; try { res = await net('/.json', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); } catch (e) { break; }   // 通信できない：次の機会に
        if (!res.ok && res.status >= 400 && res.status < 500 && v.no && !it.noNo) { it.noNo = true; R.flush(); continue; }
        if (res.ok || (res.status >= 400 && res.status < 500)) { o.outbox = o.outbox.filter(x => x.id !== it.id); R.flush(); } else break;
      }
    } finally { flushing = false; }
  }
  // ly2.0：収支の推移（詳細のグラフ用）。今日＝差玉グラフ、今月＝日ごとの累計、通算＝最近60日の累計
  function trendOf(kind) {
    const L = R.data.life, gr = R.data.graph, thin = (a, n) => { if (a.length <= n) return a; const o = []; for (let i = 0; i < n; i++) o.push(a[Math.round(i * (a.length - 1) / (n - 1))]); return o; };
    let a = [];
    if (kind === 'day') a = (gr.day === R.dayOf() ? gr.a : []).map(v => v * 4);
    else { let keys = Object.keys(L.days).sort(); if (kind === 'month') keys = keys.filter(k => k.slice(0, 7) === R.dayOf().slice(0, 7)); else keys = keys.slice(-60); let t = 0; a = keys.map(k => (t += L.days[k].profit)); }
    a = thin(a.map(n0), 48); const s = a.join(',');
    return s && s.length <= 600 ? s : '';
  }
  function entryOf(b, kind) {
    const spins = n0(b.spins);
    const o = { name: nameOf(), profit: n0(b.profit), spins, hits: Math.min(n0(b.hits), spins), rushes: n0(b.rushes), disp: n0(b.disp), maxDisp: Math.min(n0(b.maxTotal), 20000000),
      n6000: n0(b.udN), wed: 0, maxHama: Math.min(n0(b.maxHama), 1000000), ts: Date.now() };
    if (b.used >= 500 && spins >= 30) o.rot = Math.min(100, Math.round(spins / (b.used / 250) * 100) / 100);
    if (b.mc > 0) o.mc = Math.min(n0(b.mc), 3000);
    const tr = trendOf(kind); if (tr) o.trend = tr;
    return o;
  }
  async function pushBal(force) {
    if (!onlineOn() || test() || !nameOf()) return;
    const pid = KA.player.pid; if (!/^[A-Za-z0-9]{8,24}$/.test(pid || '')) return;
    const L = R.data.life; if (!(L.all.spins >= 1)) return;
    const sig = `${L.all.spins}:${Math.round(L.all.profit)}:${L.all.rushes}`; if (!force && sig === balSig) { balAt = Date.now(); return; }
    const day = R.dayOf(), mon = day.slice(0, 7), k = KA.jst(), body = {};
    body[`lyco/bal/all/${pid}`] = entryOf(L.all, 'all');
    if (L.months[mon] && L.months[mon].spins >= 1) body[`lyco/bal/month/${k.m}/${pid}`] = entryOf(L.months[mon], 'month');
    if (L.days[day] && L.days[day].spins >= 1) body[`lyco/bal/day/${k.d}/${pid}`] = entryOf(L.days[day], 'day');
    balAt = Date.now();
    try { const r = await net('/.json', { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (r.ok || (r.status >= 400 && r.status < 500)) balSig = sig; } catch (e) {}
  }
  // ---- 名前（ホールと全部の台で共通。KA.setName で共通のプレイヤー名に入れる） ----
  function setName(n) {
    n = Array.from(String(n || '').trim()).slice(0, 10).join('');
    if (!n) return false;
    KA.setName(n); R.data.set.name = n; R.flush(); paintName(); flush(); pushBal(true); return true;
  }
  function askName() {
    if (asked || !isIdle()) return; asked = true;
    KA.overlay(`<h3>名前を決めてください</h3><div style="font-size:13px;line-height:1.7">リコリコのランキングにのせる名前です（10文字まで）。ホールと全部の台で同じ名前になります。</div>
      <input class="ka-name" maxlength="10" placeholder="名前" style="width:100%;box-sizing:border-box;margin:10px 0;padding:10px;border-radius:10px;border:1px solid #ccc;font-size:16px">
      <button class="ka-btn" data-a="ok">決定</button><button class="ka-btn ka-alt" data-a="later">あとで（送らずに待つ）</button>`, (ov, close) => {
      const inp = ov.querySelector('.ka-name');
      ov.querySelector('[data-a=ok]').onclick = () => { if (setName(inp.value)) { close(); toast('名前を決めました'); } else inp.focus(); };
      ov.querySelector('[data-a=later]').onclick = () => close();
    });
  }
  function paintName() { if (!on) return; $('nameIn').value = nameOf(); $('onlineChk').checked = R.data.set.online !== false; }
  function init() {
    if (!on) { const st = document.querySelector('#nameIn'); if (st) st.closest('.set').style.display = 'none'; return; }
    KA.init({ machine: 'lycoreco', isTest: test, isIdle, onDayEnd, onCap: () => stopAuto(),
      onSave: () => { try { if (!test()) { KA.wallet.sync(G.balls, G.invest); R.flush(); summary(); pushBal(true); } } catch (e) {} },
      onLost: () => { hold = true; try { stopAuto(); } catch (e) {} } });
    sessionDay(); attach(); ready = true;
    // 名前：ホールの名前を使う。リコリコだけで決めていた名前があれば、それを共通にする
    if (!nameOf() && R.data.set.name) KA.setName(R.data.set.name);
    KA.mountHome($('bResetPlay'));
    $('bResetPlay').textContent = '‹ 🏠';     // ly3.1：上の帯の左端
    $('bNameSave').addEventListener('click', () => { if (setName($('nameIn').value)) toast('名前を決めました'); else toast('名前を入れてください'); });
    $('onlineChk').addEventListener('change', () => { R.data.set.online = $('onlineChk').checked; R.flush(); if (R.data.set.online) { flush(); pushBal(true); } });
    $('bSet').addEventListener('click', paintName);
    // 台データに「🏠 ホール」タブ（生涯収支・ホールのランキング）
    $('dataTabs').insertAdjacentHTML('beforeend', '<button data-tab="hall" data-g="unit">🏠 ホール</button>');
    setInterval(sync, 1000);
    setTimeout(() => { summary(); flush(); pushBal(false); }, 3000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !test()) { KA.wallet.sync(G.balls, G.invest); summary(); pushBal(true); } });
    drawAll();
  }
  return { init, single, rushDone, reattach, sync, summary, get on() { return on; } };
})();
Hall.init();
if (window.__ly) window.__ly.Hall = Hall;
