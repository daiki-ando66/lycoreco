// =========================================================================
// sound.js (ly0.2) : 効果音エンジン。素材の音ファイルは使わず、すべてコードで鳴らす
//   ・リゼロの音のエンジンと同じ作り（WebAudio・裏画面で自動停止・全音ON/OFF・音量）
//   ・イコライザーは index.html の AudioEQ が、スピーカーへ出る直前で全部の音にかける
// =========================================================================
'use strict';
const LySound = (() => {
  const KEY = 'lycoreco:snd';
  let ctx = null, bus = null, noiseBuf = null;
  let vol = 0.8, muted = false;
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (Number.isFinite(+s.vol)) vol = Math.max(0, Math.min(1, +s.vol)); muted = !!s.mute; } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ vol, mute: muted })); } catch (e) {} };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      bus = ctx.createGain(); bus.gain.value = vol;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 8; comp.knee.value = 6;
      bus.connect(comp); comp.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 1.0); noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }
    else if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  });
  const live = () => !muted && vol > 0.01 && !document.hidden && ensure();
  const now = () => ctx.currentTime + 0.005;

  // ---- 部品 ----
  function tone(t, f0, f1, dur, type = 'sine', g = 0.25, atk = 0.004) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + atk); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a).connect(bus); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t, dur, type, hz, q, g, hz1) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(hz, t); if (hz1) f.frequency.exponentialRampToValueAtTime(hz1, t + dur); f.Q.value = q;
    const a = ctx.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f).connect(a).connect(bus); n.start(t); n.stop(t + dur + 0.03);
  }
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // ---- 効果音 ----
  // 図柄が止まる「カッ」
  function stop(strong = false) {
    if (!live()) return; const t = now();
    noise(t, 0.035, 'highpass', 2600, 0.7, strong ? 0.5 : 0.28);
    tone(t, strong ? 1400 : 1900, strong ? 700 : 1200, 0.05, 'triangle', strong ? 0.22 : 0.12);
  }
  // ST中の1回転（軽い）
  function tick() { if (!live()) return; const t = now(); tone(t, 2600, 2200, 0.025, 'square', 0.04); }
  // 銃声（リコリスらしさ）：乾いた破裂 → 低い反動 → 薬莢
  function shot(g = 1) {
    if (!live()) return; const t = now();
    noise(t, 0.22, 'lowpass', 5200, 0.6, 0.9 * g, 380);
    noise(t, 0.05, 'highpass', 3000, 0.8, 0.5 * g);
    tone(t, 150, 42, 0.22, 'sine', 0.55 * g);
    tone(t + 0.16, 5200, 4800, 0.04, 'triangle', 0.05 * g);
    tone(t + 0.24, 6100, 5600, 0.03, 'triangle', 0.035 * g);
  }
  // リーチ
  function reach() {
    if (!live()) return; const t = now();
    tone(t, 330, 990, 0.35, 'sawtooth', 0.07); tone(t, 495, 1485, 0.35, 'square', 0.04);
    noise(t, 0.4, 'bandpass', 900, 1.2, 0.12, 4200);
  }
  // 当たり（図柄揃い）
  function hit(rich = false) {
    if (!live()) return; const t = now(); shot(0.9);
    const base = rich ? 72 : 67, seq = [0, 4, 7, 12, 16];
    seq.forEach((s, i) => tone(t + 0.12 + i * 0.07, NOTE(base + s), null, 0.32, 'triangle', 0.17));
    [0, 4, 7, 12].forEach(s => tone(t + 0.5, NOTE(base + s), null, 0.9, 'sawtooth', 0.045, 0.02));
  }
  // ボタンを押せ（チャンス）
  function chance() { if (!live()) return; const t = now(); [0, 0.11, 0.22].forEach(d => tone(t + d, 1320, null, 0.07, 'square', 0.08)); }
  function pushOk() {
    if (!live()) return; const t = now(); shot(1.1);
    [0, 5, 9, 12, 17, 21, 24].forEach((s, i) => tone(t + 0.1 + i * 0.05, NOTE(76 + s), null, 0.28, 'triangle', 0.14));
    noise(t + 0.05, 0.9, 'highpass', 6000, 0.5, 0.12);
  }
  function pushNg() { if (!live()) return; const t = now(); tone(t, 520, 180, 0.55, 'triangle', 0.18); tone(t, 390, 130, 0.55, 'sine', 0.12); }
  // ボタンのランプ（青＜緑＜赤＜虹）
  function lamp(color) {
    if (!live()) return; const t = now();
    if (color === 'rainbow') { [84, 88, 91, 96, 100, 103].forEach((n, i) => tone(t + i * 0.045, NOTE(n), null, 0.45, 'sine', 0.12)); return; }
    const f = { blue: 660, green: 880, red: 1175 }[color] || 660;
    tone(t, f, null, 0.5, 'sine', 0.14); tone(t, f * 2, null, 0.3, 'sine', 0.05);
    if (color === 'red') tone(t + 0.07, f * 1.5, null, 0.45, 'sine', 0.1);
  }
  // RUSH突入
  function rushStart() {
    if (!live()) return; const t = now();
    noise(t, 0.7, 'bandpass', 300, 0.9, 0.35, 6000);
    [43, 50, 55].forEach(n => tone(t + 0.55, NOTE(n), null, 1.2, 'sawtooth', 0.09, 0.02));
    [79, 83, 86, 91].forEach((n, i) => tone(t + 0.6 + i * 0.08, NOTE(n), null, 0.5, 'triangle', 0.12));
    shot(1);
  }
  // ST中の当たり「キュイン」
  function stHit() { if (!live()) return; const t = now(); tone(t, 900, 2700, 0.22, 'square', 0.1); tone(t + 0.2, 2700, null, 0.35, 'sine', 0.1); shot(0.8); }
  // 出玉（コイン）
  function coin(n = 6) { if (!live()) return; const t = now(); for (let i = 0; i < n; i++) tone(t + i * 0.05, 2400 + (i % 3) * 400, null, 0.09, 'triangle', 0.06); }
  // ULTIMATE DRIVE
  function ud() {
    if (!live()) return; const t = now();
    tone(t, 220, 1760, 0.5, 'sawtooth', 0.08); noise(t, 0.6, 'highpass', 1500, 0.6, 0.18, 8000);
    [72, 76, 79, 84].forEach((n, i) => tone(t + 0.45 + i * 0.06, NOTE(n), null, 0.4, 'triangle', 0.15));
    coin(10);
  }
  // リザルト
  function result() {
    if (!live()) return; const t = now();
    [[67, 0], [72, 0.14], [76, 0.28], [79, 0.42], [84, 0.62]].forEach(([n, d]) => tone(t + d, NOTE(n), null, d > 0.5 ? 1.1 : 0.3, 'triangle', 0.16));
    [60, 64, 67, 72].forEach(n => tone(t + 0.62, NOTE(n), null, 1.3, 'sawtooth', 0.035, 0.03));
  }
  function end() { if (!live()) return; const t = now(); tone(t, 660, 330, 0.6, 'sine', 0.14); }
  function cursor() { if (!live()) return; const t = now(); tone(t, 1500, null, 0.05, 'sine', 0.08); }

  return {
    unlock: ensure, stop, tick, shot, reach, hit, chance, pushOk, pushNg, lamp, rushStart, stHit, coin, ud, result, end, cursor,
    get volume() { return vol; }, get muted() { return muted; },
    setVolume(v) { vol = Math.max(0, Math.min(1, +v || 0)); if (bus) bus.gain.value = vol; persist(); },
    toggleMute() { muted = !muted; persist(); return muted; }
  };
})();
