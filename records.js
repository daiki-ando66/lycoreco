// =========================================================================
// records.js (ly2.0) : 記録の保存（リゼロ records.js と同じ方式）
//   ★このファイルはホールのチャットだけが直します（約束ごと v5）
//   ・ly2.0：マイデータ（今日／昨日／今月／通算・グラフ・順位）とランキングの画面をここに。最大連チャン（mc）と昨日の差玉グラフを残す
//   ・更新で消えない保存：固定キー + スキーマ版 + localStorage + IndexedDB ミラー + 直前の正常コピー + 書き出し/読み込み
//   ・通算データ：all=通算 / days=日別(日本時間) / months=月別
//   ・テストモード中は一切書き込まない
//   ・ly0.1 の保存（lyco_v1）は初回起動時に引き継ぐ（元のデータは消さずに残す）
// =========================================================================
'use strict';
const LyRecords = (() => {
  const APP = 'lycoreco', SCHEMA = 1;
  const KEY = 'lycoreco:records', KEY_BAK = 'lycoreco:records:bak', OLD_KEY = 'lyco_v1';
  const IDB_NAME = 'lycoreco', IDB_STORE = 'kv';
  const DAYS_KEEP = 180, PTS_MAX = 400, RUSH_MAX = 200, LOG_MAX = 60;
  const pad = (n) => String(n).padStart(2, '0');
  const dayOf = (t = Date.now()) => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const newPid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // 合計する項目（足し算）と、最大を残す項目
  const SUM = ['spins', 'hits', 'rushes', 'invest', 'profit', 'used', 'disp', 'bonus', 'modeB', 'udN', 'prem', 'first', 'lyco', 'lycoOk', 'chin', 'chinUp', 'n750', 'n3000', 'judge', 'judgeOk', 'walnut', 'walnutOk', 'walnutNg', 'freeze', 'sb', 'sbHit', 'latent'];
  const MAX = ['maxTotal', 'udMax', 'maxHama', 'mc'];
  function emptyB() { const b = {}; SUM.forEach(k => b[k] = 0); MAX.forEach(k => b[k] = 0); return b; }
  function blank() {
    return { app: APP, v: SCHEMA, savedAt: 0, pid: newPid(), migratedOld: false,
      g: { balls: 0, invest: 0, cur: 0, lastV: 0, spins: 0, pts: [0], ptN: 0, maxChain: 0, maxOne: 0 },   // g＝今のセッション（リセットで0に戻る）
      life: { since: Date.now(), all: emptyB(), days: {}, months: {} },
      graph: { day: '', a: [], n: 0 },
      rushes: [], log: [], hist: [], set: { rot: 'day', sb: 'mix', ud: 'def', speed: 'normal', secret: false }, seenVer: '', exportedAt: 0 };
  }
  // 足りない項目を補う（将来の版アップでも読めるように）
  function migrate(o) {
    if (!o || typeof o !== 'object' || (o.app && o.app !== APP)) return null;
    const d = blank(), keepPid = o.pid;
    Object.assign(d, o);
    d.pid = keepPid || d.pid;
    d.g = Object.assign(blank().g, o.g || {});
    d.life = Object.assign({ since: Date.now(), days: {}, months: {} }, o.life || {});
    d.life.all = Object.assign(emptyB(), d.life.all || {});
    ['days', 'months'].forEach(k => { const src = d.life[k] || {}; d.life[k] = {}; Object.keys(src).forEach(x => d.life[k][x] = Object.assign(emptyB(), src[x])); });
    d.graph = Object.assign({ day: '', a: [], n: 0 }, o.graph || {});
    d.rushes = Array.isArray(o.rushes) ? o.rushes.slice(0, RUSH_MAX) : [];
    d.log = Array.isArray(o.log) ? o.log.slice(0, LOG_MAX) : [];
    d.hist = Array.isArray(o.hist) ? o.hist.slice(0, 200) : [];
    d.set = Object.assign({ rot: 'day', sb: 'mix', ud: 'def', speed: 'normal', secret: false }, o.set || {});
    d.v = SCHEMA;
    return d;
  }
  // ly0.1（lyco_v1）からの引き継ぎ
  function fromOld(d) {
    let o = null; try { o = JSON.parse(localStorage.getItem(OLD_KEY) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object') return false;
    const a = d.life.all;
    a.spins = +o.spins || 0; a.hits = +o.hits || 0; a.rushes = +o.rushes || 0; a.invest = +o.invest || 0;
    a.maxTotal = +o.best || 0; a.modeB = +o.modeB || 0; a.udMax = +o.udMax || 0;
    d.g.balls = +o.balls || 0; d.g.invest = +o.invest || 0; d.g.cur = +o.cur || 0;
    d.g.lastV = d.g.balls * 4 - d.g.invest; a.profit = d.g.lastV;
    if (Array.isArray(o.log)) d.log = o.log.slice(0, LOG_MAX);
    if (+o.rot && +o.rot !== 17) d.set.rot = String(+o.rot);   // ly0.1 で回転率を変えていた人は、その値を固定で引き継ぐ
    return true;
  }

  // ---- 保存層 ----
  let test = false, saveTimer = null, idbChecked = false;   // IndexedDB のミラーを読むまでは、ミラーに書かない（消えた時に空で上書きしないため）
  function readLS(key) { try { const s = localStorage.getItem(key); return s ? migrate(JSON.parse(s)) : null; } catch (e) { return null; } }
  function idbOpen() {
    return new Promise((res, rej) => {
      try { const r = indexedDB.open(IDB_NAME, 1); r.onupgradeneeded = () => { try { r.result.createObjectStore(IDB_STORE); } catch (e) {} }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
      catch (e) { rej(e); }
    });
  }
  function idbPut(s) {
    return idbOpen().then(db => new Promise((res) => {
      try { const tx = db.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).put(s, 'records'); tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => { db.close(); res(); }; }
      catch (e) { try { db.close(); } catch (e2) {} res(); }
    })).catch(() => {});
  }
  function idbGet() {
    return idbOpen().then(db => new Promise((res) => {
      try { const rq = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get('records'); rq.onsuccess = () => { db.close(); res(rq.result || null); }; rq.onerror = () => { db.close(); res(null); }; }
      catch (e) { try { db.close(); } catch (e2) {} res(null); }
    })).catch(() => null);
  }
  function requestPersist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} }
  function writeNow() {
    if (test) return;
    clearTimeout(saveTimer); saveTimer = null;
    data.savedAt = Date.now();
    const s = JSON.stringify(data);
    try {
      const prev = localStorage.getItem(KEY);
      if (prev) { try { JSON.parse(prev); localStorage.setItem(KEY_BAK, prev); } catch (e) {} }   // 直前の「正常な」中身を控えに
      localStorage.setItem(KEY, s);
    } catch (e) {}
    if (idbChecked) idbPut(s);
  }
  // 回すたびに書くと重いので、まとめて書く（大事な場面は flush で即書き）
  function save() { if (test) return; if (!saveTimer) saveTimer = setTimeout(writeNow, 900); }
  function flush() { if (saveTimer || !test) writeNow(); }
  window.addEventListener('pagehide', () => { if (!test) writeNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !test) writeNow(); });

  // 起動時：localStorage → 控え → 旧データ → 新規
  let data = readLS(KEY) || readLS(KEY_BAK);
  let fresh = false;
  if (!data) { data = blank(); fresh = true; }
  if (!data.migratedOld) { if (fromOld(data)) fresh = false; data.migratedOld = true; writeNow(); }
  requestPersist();
  // localStorage が消されていた時だけ、IndexedDB のミラーから戻す
  const ready = idbGet().then(raw => {
    let o = null; if (raw) { try { o = migrate(JSON.parse(raw)); } catch (e) {} }
    idbChecked = true;
    if (o && fresh && o.life.all.spins > data.life.all.spins) { data = o; data.migratedOld = true; writeNow(); return true; }
    idbPut(JSON.stringify(data)); return false;
  });

  // ---- 記録 API ----
  function buckets(t = Date.now()) {
    const day = dayOf(t), mon = day.slice(0, 7), L = data.life;
    if (!L.days[day]) {
      L.days[day] = emptyB();
      const keys = Object.keys(L.days).sort(); while (keys.length > DAYS_KEEP) delete L.days[keys.shift()];
    }
    if (!L.months[mon]) L.months[mon] = emptyB();
    return [L.all, L.days[day], L.months[mon]];
  }
  function add(k, n = 1) { if (test || !n) return; buckets().forEach(b => b[k] = (b[k] || 0) + n); if (k === 'spins' || k === 'used' || k === 'hits') unitAdd(k, n); save(); }
  // ly2.7：台番号ごとの今日の数（回転率は台番号×日付で違うので、台データはその台の分だけ出す）
  function unitDay(no) {
    const day = dayOf(); if (!data.units || data.units.day !== day) data.units = { day, u: {} };
    if (no == null) return null; return data.units.u[no] || (data.units.u[no] = { spins: 0, used: 0, hits: 0 });
  }
  function unitAdd(k, n) { const no = window.KA && KA.unit; if (!no) return; const u = unitDay(no); u[k] = (u[k] || 0) + n; }
  function max(k, v) { if (test) return false; let up = false; buckets().forEach((b, i) => { if (v > (b[k] || 0)) { b[k] = v; if (i === 0) up = true; } }); save(); return up; }
  // 収支：持ち玉×4円 − 投資 の変化を、その日の収支に足し込む
  function sync(g) {
    if (test) return;
    const v = g.balls * 4 - g.invest, d = v - (g.lastV || 0);
    g.lastV = v;
    if (Math.abs(d) > 1e-9) { buckets().forEach(b => b.profit += d); save(); }
    graphSample(false);   // ly2.0：ふつうの回転でも今日の差玉グラフに点を打つ（マイデータのグラフ用）
  }
  // 今日の差玉グラフ（12回転ごと＋当たりの場面で1点）
  function graphSample(force = false) {
    if (test) return;
    const gr = data.graph, day = dayOf();
    if (gr.day !== day) { if (gr.day && gr.a && gr.a.length > 1) gr.prev = { day: gr.day, a: gr.a.slice() }; gr.day = day; gr.a = [0]; gr.n = 0; }   // ly2.0：前の日のグラフを1日分残す
    if (!force && ++gr.n < 12) return; gr.n = 0;
    const v = Math.round(today().profit / 4);
    if (gr.a[gr.a.length - 1] === v && !force) return;
    gr.a.push(v);
    if (gr.a.length > PTS_MAX) { const t = [gr.a[0]]; for (let i = 1; i < gr.a.length - 1; i += 2) t.push(gr.a[i]); t.push(gr.a[gr.a.length - 1]); gr.a = t; }
    save();
  }
  function today() { return buckets()[1]; }
  function month() { return buckets()[2]; }
  function pushLog(txt, cls = '') { if (test) return; data.log.unshift({ t: Date.now(), txt, cls }); data.log = data.log.slice(0, LOG_MAX); save(); }
  function pushHist(x) { if (test) return; data.hist.unshift(Object.assign({ t: Date.now() }, x)); data.hist = data.hist.slice(0, 200); save(); }
  function pushRush(r) { if (test) return; data.rushes.unshift(Object.assign({ t: Date.now() }, r)); data.rushes = data.rushes.slice(0, RUSH_MAX); writeNow(); }

  // ---- 書き出し／読み込み ----
  const exportText = () => { data.exportedAt = Date.now(); writeNow(); return JSON.stringify(Object.assign({}, data, { exportedAt: Date.now() }), null, 1); };
  function importText(text) {
    let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, msg: 'ファイルの形式が正しくありません' }; }
    if (!o || o.app !== APP) return { ok: false, msg: 'リコリコ台の記録ファイルではありません' };
    const inc = migrate(o); if (!inc) return { ok: false, msg: '読み込める記録がありませんでした' };
    inc.migratedOld = true; data = inc; writeNow();
    return { ok: true, msg: '読み込みました' };
  }
  function resetAll() {
    test = true; clearTimeout(saveTimer); saveTimer = null;   // 消したあと、閉じる時の自動保存で書き戻さないように
    try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_BAK); localStorage.removeItem(OLD_KEY); } catch (e) {}
    return new Promise(res => { try { const r = indexedDB.deleteDatabase(IDB_NAME); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch (e) { res(); } });
  }

  // =======================================================================
  // ly2.0：マイデータ（リゼロと同じ形：今日／昨日／今月／通算、収支・順位・グラフ・数字）
  //   ★この部分はホールのチャットが管理（約束ごと v5）
  // =======================================================================
  const FBURL = 'https://dayan66-default-rtdb.asia-southeast1.firebasedatabase.app';
  const MY = { per: 'd', rank: {} };
  const f0 = (n) => Math.round(n || 0).toLocaleString();
  const yenS = (n) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(Math.round(n || 0)).toLocaleString()}円`;
  const cls = (n) => n > 0 ? 'pos' : n < 0 ? 'neg' : '';
  const k8 = (k) => String(k).replace(/-/g, '');
  const myPid = () => (window.KA && KA.player && KA.player.pid) || data.pid;
  // ly2.1：先月（'YYYY-MM'）
  function pmOf() { const d = dayOf(); let y = +d.slice(0, 4), mo = +d.slice(5, 7) - 1; if (mo < 1) { mo = 12; y--; } return `${y}-${String(mo).padStart(2, '0')}`; }
  function bucketOf(per) {
    const L = data.life, d = dayOf(), y = dayOf(Date.now() - 864e5);
    return per === 'd' ? L.days[d] : per === 'y' ? L.days[y] : per === 'm' ? L.months[d.slice(0, 7)] : per === 'pm' ? L.months[pmOf()] : L.all;
  }
  // 順位（/lyco/bal の収支ランキングの中で何位か）。30秒ごとに読み直す
  async function loadRank(per, cb) {
    const d = dayOf(), y = dayOf(Date.now() - 864e5);
    const path = per === 'a' ? '/lyco/bal/all' : per === 'm' ? `/lyco/bal/month/${k8(d.slice(0, 7))}` : per === 'pm' ? `/lyco/bal/month/${k8(pmOf())}` : `/lyco/bal/day/${k8(per === 'y' ? y : d)}`;
    const c = MY.rank[path]; if (c && Date.now() - c.t < 30000) return;
    MY.rank[path] = { t: Date.now(), txt: (c && c.txt) || '' };
    try {
      const r = await fetch(`${FBURL}${path}.json?orderBy=%22profit%22&limitToLast=150`, { cache: 'no-store' }); if (!r.ok) return;
      const raw = await r.json() || {}, ids = Object.keys(raw).filter(id => raw[id] && +raw[id].spins > 0).sort((a, b) => (+raw[b].profit || 0) - (+raw[a].profit || 0));
      const i = ids.indexOf(myPid()), lab = per === 'a' ? '通算' : per === 'm' ? '月間' : per === 'pm' ? '先月' : per === 'y' ? '昨日' : '日間';
      MY.rank[path] = { t: Date.now(), txt: ids.length ? (i >= 0 ? `${lab} ${i + 1}位 / ${ids.length}人` : `圏外 / ${ids.length}人`) : '' };
      cb();
    } catch (e) {}
  }
  function rankTxt(per) {
    const d = dayOf(), y = dayOf(Date.now() - 864e5);
    const path = per === 'a' ? '/lyco/bal/all' : per === 'm' ? `/lyco/bal/month/${k8(d.slice(0, 7))}` : per === 'pm' ? `/lyco/bal/month/${k8(pmOf())}` : `/lyco/bal/day/${k8(per === 'y' ? y : d)}`;
    return (MY.rank[path] || {}).txt || '';
  }
  const ax = (v) => Math.abs(v) >= 10000 ? (Math.round(v / 1000) / 10) + '万' : String(Math.round(v));
  function frame(title, right, svg, note) {
    return `<div class="lyg"><div class="lygh"><span>${title}</span>${right}</div>${svg}${note ? `<div class="lygn">${note}</div>` : ''}</div>`;
  }
  function scale(vals, H) {
    const mn0 = Math.min(0, ...vals), mx0 = Math.max(0, ...vals), r0 = (mx0 - mn0) || 1;
    const raw = r0 / 3, pw = Math.pow(10, Math.floor(Math.log10(raw))), nn = raw / pw, step = (nn <= 1 ? 1 : nn <= 2 ? 2 : nn <= 5 ? 5 : 10) * pw;
    const mn = mn0 - r0 * .06, mx = mx0 + r0 * .06, PT = 8, PB = 18;
    return { mn, mx, step, Y: (v) => PT + (mx - v) / (mx - mn) * (H - PT - PB), PB };
  }
  function grid(S, W, PL, PR) {
    let g = '';
    for (let v = Math.ceil(S.mn / S.step) * S.step; v <= S.mx; v += S.step) { const y = S.Y(v).toFixed(1); g += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" class="${v === 0 ? 'z' : 'g'}"/><text x="${PL - 4}" y="${(+y + 3).toFixed(1)}" text-anchor="end">${ax(v)}</text>`; }
    return g;
  }
  // 今日・昨日：その日の差玉グラフ（0より上は金、下は赤）
  function dayGraph(per, b) {
    const gr = data.graph, src = per === 'd' ? (gr.day === dayOf() ? gr.a : []) : ((gr.prev && gr.prev.day === dayOf(Date.now() - 864e5)) ? gr.prev.a : []);
    const title = `${per === 'd' ? '今日' : '昨日'}の差玉グラフ`;
    if (!src || src.length < 2) return frame(title, '', '', per === 'y' ? '昨日のグラフは、この版から残るようになります' : 'もう少し回すとグラフが出ます');
    const a = src.slice(), W = 300, H = 120, PL = 38, PR = 8, S = scale(a, H), X = (i) => PL + i * (W - PL - PR) / (a.length - 1);
    let seg = ''; for (let i = 1; i < a.length; i++) seg += `<line x1="${X(i - 1).toFixed(1)}" y1="${S.Y(a[i - 1]).toFixed(1)}" x2="${X(i).toFixed(1)}" y2="${S.Y(a[i]).toFixed(1)}" class="${(a[i - 1] + a[i]) / 2 >= 0 ? 'up' : 'dn'}"/>`;
    const last = a[a.length - 1], hi = Math.max(...a), lo = Math.min(...a);
    const sg = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString()}発`;
    return frame(title, `<b class="${last >= 0 ? 'gold' : 'neg'}">${sg(last)}</b>`,
      `<svg viewBox="0 0 ${W} ${H}">${grid(S, W, PL, PR)}${seg}<text x="${PL}" y="${H - 4}">0回転</text><text x="${W - PR}" y="${H - 4}" text-anchor="end">${f0(b.spins)}回転</text></svg>`,
      `最高 ${sg(hi)} ／ 最低 ${sg(lo)}`);
  }
  // 今月・通算：日ごとの棒（緑・赤）＋累計の線。棒を押すとその日の金額
  function cumGraph(per) {
    const L = data.life, mon = dayOf().slice(0, 7);
    let keys = Object.keys(L.days).sort(); if (per === 'm') keys = keys.filter(k => k.slice(0, 7) === mon); if (per === 'pm') keys = keys.filter(k => k.slice(0, 7) === pmOf());
    keys = keys.filter(k => L.days[k].spins > 0 || L.days[k].profit);
    const title = `${per === 'm' ? '今月' : per === 'pm' ? '先月' : '通算'}の収支推移`;
    if (!keys.length) return frame(title, '', '', 'データが貯まるとグラフが出ます');
    let t = per === 'a' ? L.all.profit - keys.reduce((s, k) => s + L.days[k].profit, 0) : 0;   // 通算：残っている日より前の分を最初に足す
    const items = keys.map(k => ({ k, day: L.days[k].profit, cum: (t += L.days[k].profit) }));
    const W = 300, H = 130, PL = 38, PR = 8, n = items.length, S = scale([].concat(items.map(x => x.cum), items.map(x => x.day)), H);
    const slot = (W - PL - PR) / n, X = (i) => PL + slot * (i + .5), bw = Math.max(2, Math.min(14, slot * .7)), y0 = S.Y(0);
    const bars = items.map((x, i) => { const y = S.Y(x.day), on = MY.sel === x.k; return `<rect data-gday="${x.k}" x="${(X(i) - bw / 2).toFixed(1)}" y="${Math.min(y, y0).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y - y0)).toFixed(1)}" rx="1.5" class="${x.day >= 0 ? 'bp' : 'bn'}${on ? ' on' : ''}"/><rect data-gday="${x.k}" x="${(X(i) - slot / 2).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${H - S.PB}" fill="transparent"/>`; }).join('');
    const line = n > 1 ? `<polyline points="${items.map((x, i) => `${X(i).toFixed(1)},${S.Y(x.cum).toFixed(1)}`).join(' ')}" class="cl"/>` : '';
    const last = items[n - 1].cum, sel = items.find(x => x.k === MY.sel), lab = (k) => `${+k.slice(5, 7)}/${+k.slice(8)}`;
    return frame(title, `<b class="${cls(last)}">${yenS(last)}</b>`,
      `<svg viewBox="0 0 ${W} ${H}">${grid(S, W, PL, PR)}${bars}${line}<text x="${PL}" y="${H - 4}">${lab(items[0].k)}</text><text x="${W - PR}" y="${H - 4}" text-anchor="end">${lab(items[n - 1].k)}</text></svg>`,
      `<span class="gold">━</span> 累計　<span class="pos">▮</span><span class="neg">▮</span> その日　${sel ? `<b>${lab(sel.k)}：<span class="${cls(sel.day)}">${yenS(sel.day)}</span></b>` : '棒を押すとその日の金額'}`);
  }
  function injectMyCss() {
    if (document.getElementById('lyMyCss')) return;
    const st = document.createElement('style'); st.id = 'lyMyCss';
    st.textContent = `.lyHead{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;padding:6px 2px 8px}.lyHead i{display:block;font-style:normal;font-size:10px;color:var(--mute)}.lyHead .big{font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}.lyHead .rk{text-align:right}.lyHead .rk b{font-size:15px;font-weight:900;color:#ffd54a}
.lyg{border-radius:12px;background:rgba(3,7,24,.7);border:1px solid var(--line);padding:8px 9px;margin-bottom:6px}.lygh{display:flex;justify-content:space-between;font-size:10px;color:var(--mute)}.lygh b{font-size:12px}
.lyg svg{display:block;width:100%;margin-top:2px}.lyg text{font-size:9px;fill:var(--mute)}.lyg .g{stroke:#2b3d80;stroke-dasharray:2 4}.lyg .z{stroke:#97a3cf}.lyg .up{stroke:#ffd54a;stroke-width:2;stroke-linecap:round}.lyg .dn{stroke:#ff6b8a;stroke-width:2;stroke-linecap:round}
.lyg .bp{fill:#3ee69a;opacity:.55;cursor:pointer}.lyg .bn{fill:#ff6b8a;opacity:.55;cursor:pointer}.lyg .on{opacity:1;stroke:#fff;stroke-width:1}.lyg .cl{fill:none;stroke:#ffd54a;stroke-width:2;pointer-events:none}.lygn{font-size:10px;color:var(--mute);margin-top:3px}.lyg .gold{color:#ffd54a}
.lyTop .cell b{font-size:17px}.lyTop .cell small{font-size:10px;color:var(--mute);font-weight:700}
.lyKv{display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin-top:8px;padding:6px 10px;border-radius:12px;border:1px solid var(--line);background:rgba(3,7,24,.6)}.lyKvH{grid-column:1/-1;font-size:10.5px;font-weight:900;color:#b9c6ff;padding:2px 0 3px}.lyKv>div:not(.lyKvH){display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:4px 0;border-top:1px solid #18255a;font-size:11px;color:var(--mute)}.lyKv>div b{font-size:12.5px;color:#fff;font-weight:900;white-space:nowrap}`;
    document.head.appendChild(st);
  }
  function mountMy(root) {
    if (!root) return; injectMyCss();
    const per = MY.per, b = bucketOf(per), lab = { d: '今日', y: '昨日', m: '今月', pm: '先月', a: '通算' };
    const seg = ['d', 'y', 'm', 'pm', 'a'].map(k => `<button data-myper="${k}" class="${per === k ? 'on' : ''}">${lab[k]}</button>`).join('');
    let body;
    if (!b || !(b.spins > 0)) body = `<div class="empty">${lab[per]}の記録はまだありません</div>`;
    else {
      // ly2.5：大事な3つを大きく、残りは「RUSH」「通常時」に分けて小さな表に
      const c = (k, v, cl = '') => `<div class="cell"><i>${k}</i><b class="num ${cl}">${v}</b></div>`;
      const kv = (k, v) => `<div><span>${k}</span><b class="num">${v}</b></div>`;
      const rate = b.used > 0 ? (b.spins / (b.used / 250)).toFixed(1) : '-';
      const rk = rankTxt(per);
      const cells = `<div class="grid3 lyTop">${[
        c('総回転', f0(b.spins)), c('初当たり', b.hits ? `${f0(b.hits)}<small>（1/${(b.spins / b.hits).toFixed(0)}）</small>` : '0'), c('RUSH', `${f0(b.rushes)}${b.hits ? `<small>（${Math.round(b.rushes / b.hits * 100)}%）</small>` : ''}`)].join('')}</div>
        <div class="lyKv"><div class="lyKvH">RUSH</div>${[
        kv('総獲得出玉', f0(b.disp)), kv('最高TOTAL', f0(b.maxTotal)), kv('平均TOTAL', b.rushes ? f0(b.disp / b.rushes) : '-'),
        kv('最大連チャン', b.mc ? b.mc + '連' : '-'), kv('平均連チャン', b.rushes ? (b.bonus / b.rushes).toFixed(1) + '連' : '-'), kv('750／3000', `${f0(b.n750)}／${f0(b.n3000)}`),
        kv('UD突入', f0(b.udN)), kv('UD最大', b.udMax ? f0(b.udMax) : '-'), kv('JUDGE成功', b.judge ? `${f0(b.judgeOk)}／${f0(b.judge)}` : '0')].join('')}</div>
        <div class="lyKv"><div class="lyKvH">通常時</div>${[
        kv('実測回転率', rate), kv('最大ハマり', f0(b.maxHama)), kv('平均ハマり', b.hits ? f0(b.spins / b.hits) : '-'),
        kv('先バレ', b.sb ? `${f0(b.sb)}（${Math.round(b.sbHit / b.sb * 100)}%）` : '0'), kv('投資', f0(b.invest) + '円')].join('')}</div>`;
      body = `<div class="lyHead"><div><i>${lab[per]}の収支（等価換算）</i><div class="big ${cls(b.profit)}">${yenS(b.profit)}</div></div>${rk ? `<div class="rk"><i>ランキング</i><b>${rk}</b></div>` : ''}</div>
        ${per === 'd' || per === 'y' ? dayGraph(per, b) : cumGraph(per)}${cells}
        <p class="small">初当たりの内訳：Premium ${f0(b.prem)}／First ${f0(b.first)}／Lycoris ${f0(b.lyco)}（成功 ${f0(b.lycoOk)}）／チンアナゴ ${f0(b.chin)}（昇格 ${f0(b.chinUp)}）<br>ウォールナット：成功 ${f0(b.walnutOk)}／失敗 ${f0(b.walnutNg)}</p>`;
    }
    const L = data.life, days = Object.keys(L.days).sort().reverse().filter(k => L.days[k].spins > 0).slice(0, 14);
    const dayRows = days.map(k => { const d = L.days[k]; return `<div><span>${+k.slice(5, 7)}/${+k.slice(8)}　<span class="sub">${f0(d.spins)}回転・RUSH ${d.rushes}</span></span><b class="num ${cls(d.profit)}">${yenS(d.profit)}</b></div>`; }).join('');
    root.innerHTML = `<div class="seg">${seg}</div>${body}<div class="h4">日別の収支（直近14日）</div><div class="list">${dayRows || '<div class="empty">まだ記録がありません</div>'}</div>
      <p class="small">収支は等価（1発4円）換算です。テスト中の分は入りません。最大連チャンはこの版から数えます。</p>`;
    root.querySelectorAll('[data-myper]').forEach(x => x.onclick = () => { MY.per = x.dataset.myper; MY.sel = ''; mountMy(root); });
    root.querySelectorAll('[data-gday]').forEach(x => x.onclick = () => { MY.sel = MY.sel === x.dataset.gday ? '' : x.dataset.gday; mountMy(root); });
    loadRank(per, () => { if (root.isConnected && MY.per === per) mountMy(root); });
  }
  // ly2.0：ランキング（ホールの共通部品で、リコリコだけのランキングを出す。人を押すと詳細）
  function mountRank(root) {
    if (!root) return;
    if (!(window.KA && KA.renderRanking)) { root.innerHTML = '<div class="empty">ランキングはホールから開いた時に見られます</div>'; return; }
    root.innerHTML = '<div class="ka-wrap ka-th-lycoreco"><div id="lyRk"></div></div>';
    KA.renderRanking(root.querySelector('#lyRk'), { machine: 'lycoreco' });
  }

  return {
    get data() { return data; }, ready, dayOf, emptyB,
    add, max, sync, graphSample, today, unitDay, month, pushLog, pushRush, pushHist, save, flush,
    exportText, importText, resetAll, mountMy, mountRank,
    setTest(on) { if (on) { writeNow(); test = true; } else { test = false; } },
    get test() { return test; }
  };
})();
