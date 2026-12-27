// =========================================================================
// spec.js (ly0.5) : 抽選だけを集めたファイル（画面には触らない）
//   ・内部の当たりはスペックで先に決め、そのあと「どう見せるか」を別に抽選する
//   ・数値の出典：パチセブン「eリコリス・リコイル」スペック・先読み予告・RUSH・大当り中演出、1geki 解析
//   ・解析に無い値は（仮）と書いてある。本人の決めた値：Premium 0.1%、7揃い(First)：それ以外(チャレンジ)=5:95、B継続5%
//   ・順番は「当たり → RUSHになるか → 開始モード(B 30%) → 見せ方」。7揃い・Premium は B の時の見せ方の候補（本人の解釈）
// =========================================================================
'use strict';
const LySpec = (() => {
  const SPEC = {
    NORMAL: 1 / 259.7, ST: 1 / 97.1, ST_N: 132,
    // 初当たりの振り分け（実機：RUSH突入 1500個0.1%・600個44.9%・310個5%／RUSHなし 600個30%・310個20%）
    //   図柄揃い 74.9% を First（7揃い）：Lycoris（7以外揃い）= 5:95 に分け、チャレンジ成功率で合計を合わせる
    HIT: { PREMIUM: 0.001, FIRST: 0.03745, LYCORIS: 0.71155, CHIN: 0.25 },
    CHALLENGE_OK: 0.57838,         // (44.9 − 3.745) ÷ 71.155
    START_B: 0.30,                 // RUSH開始時にモードB（解析：約30%）
    CHIN_UP: 0.20,
    CHIN_ROUND: [0.093, 0.287, 0.546, 0.075],   // チンアナゴの告知タイミング（1R・2R・3R・3R後）
    // RUSH：開始モードは Premium・First が B、チャレンジ成功・チンアナゴ昇格が A（合計で約30%が B から＝解析どおり）
    A_TO_B: 0.50, B_STAY: 0.05 /* ly3.3：本人の決めた値（15%→5%）。解析に率は無いので、初当たり1回の期待出玉（払い出し4,200・獲得3,920）と等価ボーダー（約16.6回転）に合う値にした */, B_6000: 0.50, UD_LOOP: 0.50,
    // TOTAL の表示（払い出し）
    PAY: { PREMIUM: 1500, FIRST: 600, LYCORIS: 600, CHIN: 310, A: 750, B3000: 3000, B6000: 6000, UD: 3000 },
    // 持ち玉に入る実獲得（10R＝1400、5R＝700、4R＝560、3R＝280）
    GAIN: { PREMIUM: 1400, FIRST: 560, LYCORIS: 560, CHIN: 280, A: 700, B3000: 2800, B6000: 5600, UD: 2800 },
    BALLS_PER_1K: 250, YEN_PER_BALL: 4,
    LATENT_REVEAL: 1 / 25           // 上乗せ潜伏中の「発覚」抽選（本人の決めた値）。潜伏中は本当の当たりは引かない
  };
  const P = SPEC.NORMAL, Q = 1 - P;

  // ---- 初当たり：① RUSHになるか → ② 開始モード → ③ 見せ方 ----
  const H = SPEC.HIT;
  const P_RUSH = H.PREMIUM + H.FIRST + H.LYCORIS * SPEC.CHALLENGE_OK + H.CHIN * SPEC.CHIN_UP;      // 約50.0%
  const LYCO_OK = H.LYCORIS * SPEC.CHALLENGE_OK, CHIN_OK = H.CHIN * SPEC.CHIN_UP;
  const B_ALL = P_RUSH * SPEC.START_B;                                                         // モードBで始まるRUSH（当たり全体の約15%）
  const B_PREM = H.PREMIUM / B_ALL, B_FIRST = H.FIRST / B_ALL;                                 // Bの時に Premium・7揃い が選ばれる率
  const LYCO_SHARE = LYCO_OK / (LYCO_OK + CHIN_OK);                                            // 7以外の見せ方：チャレンジ成功：チンアナゴ昇格
  const NO_LYCO = (H.LYCORIS - LYCO_OK) / (1 - P_RUSH);                                        // RUSHなし：チャレンジ失敗：チンアナゴ
  function drawHit(rnd) {
    const h = {};
    if (rnd() < P_RUSH) {
      h.rush = true; h.startMode = rnd() < SPEC.START_B ? 'B' : 'A';
      const r = rnd();
      if (h.startMode === 'B' && r < B_PREM) h.k = 'PREMIUM';
      else if (h.startMode === 'B' && r < B_PREM + B_FIRST) h.k = 'FIRST';
      else if (rnd() < LYCO_SHARE) { h.k = 'LYCORIS'; h.ok = true; }
      else { h.k = 'CHIN'; h.up = true; }
    } else {
      h.rush = false;
      if (rnd() < NO_LYCO) { h.k = 'LYCORIS'; h.ok = false; } else { h.k = 'CHIN'; h.up = false; }
    }
    return finishHit(h, rnd);
  }
  // テスト用の指定（k・ok/up・startMode）にも使う
  function finishHit(h, rnd) {
    if (h.rush == null) h.rush = h.k === 'PREMIUM' || h.k === 'FIRST' || (h.k === 'LYCORIS' && h.ok) || (h.k === 'CHIN' && h.up);
    if (h.rush && !h.startMode) h.startMode = (h.k === 'PREMIUM' || h.k === 'FIRST') ? 'B' : 'A';
    if (h.k === 'CHIN') { const r = rnd(); let a = 0, i = 0; for (; i < 3; i++) { a += SPEC.CHIN_ROUND[i]; if (r < a) break; } h.round = i; }   // 0..3（3＝3R後）
    h.tenpai = pickTenpai(h, rnd);
    return h;
  }

  // ---- テンパイ図柄（パチセブンの図柄の法則）：7＝大当り＋RUSH濃厚／3＝信頼度85%で当たればRUSH濃厚／1＝RUSH期待度アップ／2・4・6は弱い ----
  const TEN_RUSH = { 1: 3, 2: 1, 3: 2.4, 4: 1, 5: 2, 6: 1 }, TEN_NORUSH = { 1: 0.4, 2: 2, 3: 0.05, 4: 2, 5: 1, 6: 2 };
  const TEN_MISS = { 1: 0.8, 2: 3, 3: 0.12, 4: 3, 5: 1.2, 6: 3, 7: 0.0003 };
  const pickW = (w, rnd) => { const ks = Object.keys(w); let t = 0; ks.forEach(k => t += w[k]); let r = rnd() * t; for (const k of ks) { r -= w[k]; if (r < 0) return +k; } return +ks[ks.length - 1]; };
  function pickTenpai(hit, rnd) {
    if (!hit) return pickW(TEN_MISS, rnd);
    if (hit.k === 'PREMIUM' || hit.k === 'FIRST') return 7;
    return pickW(hit.rush ? TEN_RUSH : TEN_NORUSH, rnd);
  }

  // ---- 先バレキャラ（通常時の変動開始時）----
  //   r＝信頼度、occ＝対象の当たりのうち出る割合、elig＝どの当たりで出るか
  //   ハズレで出る割合は「信頼度が解析の値になる」ように逆算する
  const nonChin = 1 - SPEC.HIT.CHIN;
  const rushNonChin = SPEC.HIT.PREMIUM + SPEC.HIT.FIRST + SPEC.HIT.LYCORIS * SPEC.CHALLENGE_OK;   // RUSHになる図柄揃い
  const SB = {
    chisato: { name: '千束', r: 0.40, occ: 0.95, elig: h => h.k !== 'CHIN', eligP: nonChin },
    takina:  { name: 'たきな', r: 0.25, occ: 0.85, elig: h => h.k !== 'CHIN' && h.rush, eligP: rushNonChin },
    mizuki:  { name: 'ミズキ', r: 0.15, occ: 0.96, elig: () => true, eligP: 1 },
    kurumi:  { name: 'クルミ', r: 1.00, occ: 0.75, elig: h => h.k !== 'CHIN' && h.rush, eligP: rushNonChin },
    robota:  { name: 'ロボ太', r: 0.15, occ: 0.96, elig: () => true, eligP: 1 },
    majima:  { name: '真島', r: 0.40, occ: 0.95, elig: h => h.k !== 'CHIN', eligP: nonChin, hidden: true },
    ct:      { name: '千束&たきな', r: 1.00, occ: 0.91, elig: () => true, eligP: 1, hidden: true }
  };
  Object.values(SB).forEach(c => { c.miss = P * c.eligP * c.occ * (1 - c.r) / c.r / Q; });
  // ミズキの段階：当たりは1〜4（4はRUSHのみ）、ハズレは1〜2。「2以上まで上がれば 40%」になるように
  const MZ_HIT_RUSH = [0.25, 0.30, 0.20, 0.25], MZ_HIT_NORM = [0.30, 0.35, 0.35, 0];
  const mzHit2 = P * SB.mizuki.occ * (rushNonChin * (1 - MZ_HIT_RUSH[0]) + (1 - rushNonChin) * (1 - MZ_HIT_NORM[0]));
  const MZ_MISS2 = (mzHit2 * (0.60 / 0.40)) / Q;               // ハズレで2段階目まで上がる率（1回転あたり）
  const pickIdx = (arr, rnd) => { const r = rnd(); let a = 0; for (let i = 0; i < arr.length; i++) { a += arr[i]; if (r < a) return i; } return arr.length - 1; };
  const between = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1));

  // hit：その回転の当たり（ハズレは null）。戻り値：先バレなし＝null
  function drawSakibare(cid, hit, rnd) {
    const c = SB[cid]; if (!c) return null;
    if (hit) { if (!c.elig(hit) || rnd() >= c.occ) return null; }
    else if (rnd() >= c.miss) return null;
    const s = { c: cid };
    if (cid === 'chisato' && hit && hit.rush && rnd() < 0.08) s.rb = true;           // 虹色告知＝大当り＋RUSH
    if (cid === 'ct' && hit && hit.rush && rnd() < 0.10) s.rb = true;                // 虹プレミア＝大当り＋RUSH
    if (cid === 'majima' && hit && hit.rush && rnd() < 0.20) s.su = true;            // チャンスアップ＝大当り＋RUSH
    if (cid === 'mizuki') s.stage = hit ? 1 + pickIdx(hit.rush ? MZ_HIT_RUSH : MZ_HIT_NORM, rnd) : (rnd() < MZ_MISS2 / SB.mizuki.miss ? 2 : 1);
    if (cid === 'robota') s.sec = hit ? (hit.k === 'CHIN' ? between(8, 14, rnd) : between(22, 45, rnd)) : (rnd() < 0.75 ? between(5, 12, rnd) : between(15, 30, rnd));
    return s;
  }

  // ---- ly1.4：先バレ「ミックス」（デフォルト）：当たりのたびにキャラを選ぶ。ハズレで出る割合は信頼度から逆算 ----
  //   取り分（当たり1回あたり）：千束 30%・たきな 12%（RUSHになる当たりだけ）・ミズキ 18%・ロボ太 12%・真島 9.6%・クルミ 6%（当たり＋RUSH確定）・千束&たきな 2.4%（確定）・なし 10%
  //   信頼度：千束 55%・たきな 50%・ミズキ 30%（金＝当たり濃厚・虹＝RUSH濃厚）・ロボ太 30%・真島 60%・クルミ／千束&たきな 100%
  const MIX = { chisato: [.30, .55], takina: [.12, .50], mizuki: [.18, .30], robota: [.12, .30], majima: [.096, .60], kurumi: [.06, 1], ct: [.024, 1] };
  const MIX_MISS = {};
  Object.entries(MIX).forEach(([k, [w, r]]) => { const p = w * SB[k].eligP; MIX_MISS[k] = P * p * (1 - r) / r / Q; });
  const MIX_MISS_ALL = Object.values(MIX_MISS).reduce((a, b) => a + b, 0);
  function drawSakibareMix(hit, rnd) {
    let cid = null;
    if (hit) { let r = rnd(); for (const [k, [w]] of Object.entries(MIX)) { r -= w; if (r < 0) { cid = k; break; } } if (!cid || !SB[cid].elig(hit)) return null; }
    else { let r = rnd(); if (r >= MIX_MISS_ALL) return null; for (const k of Object.keys(MIX_MISS)) { r -= MIX_MISS[k]; if (r < 0) { cid = k; break; } } if (!cid) return null; }
    const s = { c: cid, mix: true };
    if (cid === 'chisato' && hit && hit.rush && rnd() < 0.08) s.rb = true;
    if (cid === 'ct' && hit && hit.rush && rnd() < 0.10) s.rb = true;
    if (cid === 'majima' && hit && hit.rush && rnd() < 0.20) s.su = true;
    if (cid === 'mizuki') s.stage = !hit ? 1 : hit.rush ? (rnd() < 0.35 ? 1 : rnd() < 0.55 ? 2 : 3) : (rnd() < 0.55 ? 1 : 2);   // 緑はガセあり・金は当たり・虹はRUSH
    if (cid === 'robota') s.sec = hit ? (hit.k === 'CHIN' ? between(8, 14, rnd) : between(22, 45, rnd)) : (rnd() < 0.75 ? between(5, 12, rnd) : between(15, 30, rnd));
    return s;
  }

  // ---- RUSH中の当たり：中身（スペック）→ 見せ方（仮）----
  //   A：750。B：3000 か 6000＋ULTIMATE DRIVE（上乗せ +3000 が 50%ループ）
  //   見せ方（UDのとき）：そのまま／3000→6000煽り成功／3000→真島強襲究極JUDGE成功／750→ウォールナット銃撃成功／V入賞チンアナゴフリーズ
  //   告知カスタム（実機：デフォルト／告知アップ／ひっそり／一撃入魂／究極真島）ごとに見せ方の割合を変える（すべて仮）
  //   latent＝上乗せ潜伏：JUDGE では 3000 に見せて、残り 3000＋上乗せ を隠す（あとで発覚）。払う合計は UD と同じ
  // ly1.1：カスタムはなくしてデフォルト1本。3000BONUSは「3000or6000の煽り → 外れたら まれに16〜17Rでノイズ → 真島強襲究極JUDGE（成功は半々）」の1本の流れ
  //   JUDGE は 3000以上の当たりの約1割で出て、成功は約半分（judge_ok .5×.10 ＝ judge_ng .5×.10）
  const DEF = { ud: [['direct', .25], ['six_ok', .37], ['judge_ok', .10], ['walnut', .10], ['freeze', .06], ['latent', .12]], b3: [['plain', .40], ['six_ng', .50], ['judge_ng', .10]] };
  const ROUTES = { def: DEF };

  const ROUTE_UD = ROUTES.def.ud, ROUTE_3000 = ROUTES.def.b3;
  const pickRoute = (list, rnd) => list[pickIdx(list.map(x => x[1]), rnd)][0];
  function drawRushHit(mode, rnd, f = {}, custom = 'def') {
    const o = { mode }, RT = ROUTES[custom] || ROUTES.def;
    if (mode === 'A') {
      o.kind = 'A'; o.route = f.route || (rnd() < 0.02 ? 'walnut_ng' : 'plain');      // 750 で銃撃を外す（ガセ）。ly1.5：6%→2%
      o.next = rnd() < SPEC.A_TO_B ? 'B' : 'A';
    } else {
      o.kind = (f.six != null ? f.six : rnd() < SPEC.B_6000) ? 'UD' : 'B3000';
      if (o.kind === 'UD') {
        o.loops = 0; if (f.loops != null) o.loops = f.loops; else while (rnd() < SPEC.UD_LOOP) o.loops++;
        o.route = f.route || pickRoute(RT.ud, rnd);
        if (o.route === 'latent') o.judgeNum = '3or6';
        if (o.route === 'judge_ok') o.judgeNum = rnd() < 0.25 ? '6or6' : '3or6';   // 「6000 or 6000」＝UD濃厚
      } else {
        o.route = f.route3 || pickRoute(RT.b3, rnd);
        if (o.route === 'judge_ng') o.judgeNum = '3or6';
      }
      o.next = rnd() < SPEC.B_STAY ? 'B' : 'A';
    }
    // V入賞時の弾痕ランプ：白＝3000以上、虹＝6000濃厚（銃撃・フリーズのルートは 750 に見せたいので出さない）
    const shows750 = o.kind === 'A' || o.route === 'walnut';
    o.dankon = shows750 || o.route === 'freeze' ? null : o.route === 'latent' ? (rnd() < 0.04 ? 'rb' : rnd() < 0.40 ? 'white' : null) : o.kind === 'UD' ? (rnd() < 0.15 ? 'rb' : rnd() < 0.35 ? 'white' : null) : (rnd() < 0.40 ? 'white' : null);
    // 揃う図柄：7は3000以上（750に見せるルートは1〜6）
    // ly1.4：750 は 2・4・6（ときどき1）。3000以上は 7・S が多く、3・5 も。偶数で揃ってから 7・S に昇格することも（S は次のモードとは関係なし）
    if (shows750) o.num = rnd() < 0.12 ? 1 : [2, 4, 6][Math.floor(rnd() * 3)];
    else { const r = rnd(); o.num = r < 0.25 ? 'S' : r < 0.62 ? 7 : r < 0.84 ? [3, 5][Math.floor(rnd() * 2)] : [2, 4, 6][Math.floor(rnd() * 3)];
      if (typeof o.num === 'number' && o.num % 2 === 0) o.upNum = rnd() < 0.35 ? 'S' : 7; }
    return o;
  }

  // ---- モード示唆のランプ（ボタンを押した時）：青＜緑＜赤＜虹（ly0.1 と同じ）----
  function pickLamp(mode, rnd) {
    const r = rnd();
    if (mode === 'B') return r < 0.07 ? 'rainbow' : r < 0.35 ? 'red' : r < 0.70 ? 'green' : 'blue';
    return r < 0.30 ? 'green' : 'blue';                                   // ly1.5：赤はモードBの時だけ（赤＝B濃厚・虹＝B確定）
  }

  // ---- 真島強襲究極JUDGE のチャンスアップ（見せ方だけ・仮）：数字の色 白＜赤＜金＜虹、ボタン 通常＜金＜虹。虹はどちらも UD 濃厚 ----
  //   kind：'ok'（UD）・'ng'（3000）・'latent'（潜伏：3000 に見せる）・'reveal'（潜伏の発覚後：+3000 or +6000）
  const JCU = {
    ok:     { num: [['white', .20], ['red', .35], ['gold', .33], ['rb', .12]], btn: [['normal', .45], ['gold', .40], ['rb', .15]] },
    ng:     { num: [['white', .62], ['red', .30], ['gold', .08]], btn: [['normal', .82], ['gold', .18]] },
    latent: { num: [['white', .45], ['red', .38], ['gold', .17]], btn: [['normal', .70], ['gold', .30]] }
  };
  function pickJudgeCU(kind, rnd) { const t = JCU[kind] || JCU.ng; return { num: pickRoute(t.num, rnd), btn: pickRoute(t.btn, rnd) }; }

  return { SPEC, SB, MIX_MISS, ROUTES, pickJudgeCU, drawHit, finishHit, pickTenpai, drawSakibare, drawSakibareMix, drawRushHit, pickLamp, ROUTE_UD, ROUTE_3000 };
})();
if (typeof module !== 'undefined') module.exports = LySpec;
