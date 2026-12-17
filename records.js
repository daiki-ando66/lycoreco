// =========================================================================
// records.js (ly0.5) : 記録の保存（リゼロ records.js と同じ方式）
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
  const MAX = ['maxTotal', 'udMax', 'maxHama'];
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
  function add(k, n = 1) { if (test || !n) return; buckets().forEach(b => b[k] = (b[k] || 0) + n); save(); }
  function max(k, v) { if (test) return false; let up = false; buckets().forEach((b, i) => { if (v > (b[k] || 0)) { b[k] = v; if (i === 0) up = true; } }); save(); return up; }
  // 収支：持ち玉×4円 − 投資 の変化を、その日の収支に足し込む
  function sync(g) {
    if (test) return;
    const v = g.balls * 4 - g.invest, d = v - (g.lastV || 0);
    g.lastV = v;
    if (Math.abs(d) > 1e-9) { buckets().forEach(b => b.profit += d); save(); }
  }
  // 今日の差玉グラフ（12回転ごと＋当たりの場面で1点）
  function graphSample(force = false) {
    if (test) return;
    const gr = data.graph, day = dayOf();
    if (gr.day !== day) { gr.day = day; gr.a = [0]; gr.n = 0; }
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

  return {
    get data() { return data; }, ready, dayOf, emptyB,
    add, max, sync, graphSample, today, month, pushLog, pushRush, pushHist, save, flush,
    exportText, importText, resetAll,
    setTest(on) { if (on) { writeNow(); test = true; } else { test = false; } },
    get test() { return test; }
  };
})();
