// scenes.js: everything on the terminal, as a pure function of t. Timing comes from timing.json (the narration), hits
// snap to the score's eighth-note grid (100 BPM). Exports the sound events (EV) the mixer reads.
import { W, H, glyph, text, inverse, cursor, makeRamp, pick, cellsFromImage, ATLAS } from './term.js';
import { feature } from '/node_modules/topojson-client/src/index.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const ei = t => Math.pow(clamp(t), 3);
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const bo = x => { x = clamp(x); const s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
const hsh = (a, b = 0) => { let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
export const BPM = 100, BEAT = 60 / BPM, E8 = BEAT / 2;
const snap8 = t => Math.round(t / E8) * E8;
const TAUG = .11;                                       // phosphor afterglow
const decay = (t, tOff) => t < tOff ? 1 : Math.exp(-(t - tOff) / TAUG);
const life = (t, a, b) => t < a ? 0 : decay(t, b);       // on at a, afterglow from b
const V = (cw, ox, oy) => ({ cw, ox, oy });
const F = n => Math.floor(n);

export async function makeFilm(TM) {
  const EV = [];
  const ev = (t, type, o = {}) => { if (Number.isFinite(t)) EV.push({ t: +t.toFixed(4), type, ...o }); };
  const LN = Object.fromEntries(TM.lines.map(l => [l.id, l]));
  const c = id => LN[id].t, e = id => LN[id].t + LN[id].d;
  const wd = (id, sub) => { const L = LN[id], i = L.words.findIndex(w => w[0].toLowerCase().includes(sub.toLowerCase())); return L.t + (i < 0 ? 0 : L.words[i][1]); };
  const wdEnd = (id, sub) => { const L = LN[id], i = L.words.findIndex(w => w[0].toLowerCase().includes(sub.toLowerCase())); return L.t + (i < 0 ? L.d : L.words[i][2]); };

  // ---------------- cue sheet ----------------
  const C = {};
  C.TD = Math.max(1.6, snap8(wd('hook1', 'código')));          // the board dissolves into code
  C.nota = snap8(wd('hook2', 'nota'));
  C.A0 = snap8(c('ep') - .25); C.a0 = C.A0;                     // room A: out of the glass
  C.ep = c('ep'); C.cred1 = c('cred1'); C.cred2 = c('cred2');
  C.D0 = snap8(c('dev1') - .1); C.A_in1 = C.D0; C.A_in0 = C.D0 - 1.0;
  C.DEV = C.A_in0 + .3;                                          // the screen clears to finding 01 (seen inside the monitor)
  C.ranks = [snap8(wd('dev2', 'modelo')), snap8(wd('dev2', 'posição')), snap8(wd('dev2', 'ranking'))];
  C.top = snap8(wd('dev3', 'caro')); C.bottom = snap8(wd('dev4', 'antigo'));
  C.G0 = snap8(c('geo1') - .1); C.geo2 = c('geo2'); C.BRp = snap8(wd('geo2', 'ganha'));
  C.M0 = snap8(c('ml1') - .1); C.xgb = snap8(c('ml2')); C.ml3 = c('ml3'); C.meter = snap8(wd('ml3', 'render'));
  C.B0 = snap8(c('rule1') - .25); C.b0 = C.B0; C.rule1 = c('rule1'); C.rule2 = c('rule2');
  C.B_in1 = snap8(c('rule3') - .1); C.B_in0 = C.B_in1 - .6;
  C.regra = snap8(wd('rule2', 'regra')); C.name = c('rule3'); C.split = snap8(e('rule3') + .05);
  C.boost = snap8(wd('rule4', 'impulsiona')); C.combo = snap8(wd('rule4', 'combo')); C.kill = snap8(wd('rule5', 'mata'));
  C.P0 = snap8(c('play1') - .1);
  C.clears = [snap8(wd('play1', 'limpa')), snap8(wd('play1', 'atrás')), snap8(wd('play2', 'sente'))];
  C.target = snap8(wdEnd('play3', 'quer')); C.piece = snap8(wd('play4', 'peça')); C.cont = snap8(c('play5'));
  C.S0 = snap8(c('end1') - .1); C.sheet = snap8(e('end1') + .1);
  C.C0 = snap8(c('end2') + .3); C.c0 = C.C0;
  C.cta1 = c('cta1'); C.type0 = c('cta1') + .45; C.type1 = C.type0 + 1.9; C.cta2 = c('cta2');
  C.off0 = snap8(e('cta2') + 1.1); C.DUR = C.off0 + 1.7;

  // ---------------- typing helper ----------------
  const typed = (t, t0, s, dt) => t < t0 ? '' : s.slice(0, Math.min(s.length, F((t - t0) / dt) + 1));
  const regType = (s, t0, dt, kind = 'key', step = 1) => { for (let k = 0; k < s.length; k += step) if (s[k] !== ' ') ev(t0 + k * dt, kind); };
  const blink = (t, p = .53) => (F(t / p) % 2 === 0) ? 1 : decay(t % p, 0) * .0;

  // ---------------- particles: a declared transformation (glyphs leave the grid and land on another) ----------------
  function morph(g, src, dst, t, t0, dur, o = {}) {
    if (t < t0 || !src.length) return;
    for (let k = 0; k < dst.length; k++) {
      const s = src[F(hsh(k * 3.17, o.seed || 1) * src.length)], d = dst[k];
      const d0 = t0 + hsh(k, 7 + (o.seed || 0)) * dur * .45, d1 = d0 + dur * .55, p = eio(seg(t, d0, d1));
      if (t < d0) continue;
      const x = lerp(s.x, d.x, p), y = lerp(s.y, d.y, p) - (o.arc ?? 120) * Math.sin(Math.PI * p) * (hsh(k, 3) - .3);
      const cw = lerp(s.cw, d.cw, p), land = t > d1 ? Math.exp(-(t - d1) / .09) : 0;
      const a = (.5 + .5 * p) * (o.a ?? 1) + land * .9;
      if (p < 1) glyph(g, p < .5 ? s.ch : d.ch, x, y, cw * (.55 + .45 * p), a * .9, o.chan || 0);
      else glyph(g, d.ch, d.x, d.y, d.cw, (o.a ?? 1) + land * .9, d.chan ?? o.chan ?? 0);
    }
  }
  const layout = (lines, v) => { const out = []; lines.forEach((s, r) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') out.push({ x: v.ox + i * v.cw, y: v.oy + r * v.cw * 2, ch: s[i], cw: v.cw }); }); return out; };

  // ---------------- the "negative" art pipeline: paint grayscale, read per cell, place glyphs ----------------
  const NEG = document.createElement('canvas'), nx = NEG.getContext('2d', { willReadFrequently: true });
  const RAMP = makeRamp(".,:;-=+*!?/|()[]{}<>#%&@$0123456789oOxX");
  function art(g, cw, x0, y0, x1, y1, paintFn, o = {}) {
    const sx = 2, sy = 4, cols = F((x1 - x0) / cw), rows = F((y1 - y0) / (2 * cw));
    if (cols < 1 || rows < 1) return;
    if (NEG.width !== cols * sx || NEG.height !== rows * sy) { NEG.width = cols * sx; NEG.height = rows * sy; }
    nx.setTransform(1, 0, 0, 1, 0, 0); nx.globalAlpha = 1; nx.globalCompositeOperation = 'source-over';
    nx.fillStyle = '#000'; nx.fillRect(0, 0, NEG.width, NEG.height);
    const s = sx / cw; nx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
    paintFn(nx, s);
    const Cc = cellsFromImage(nx.getImageData(0, 0, NEG.width, NEG.height).data, NEG.width, cols, rows, sx, sy);
    const thr = o.thr ?? .07, a0 = o.a ?? 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, L = Cc.A[k], R = Cc.E[k];
      if (R > thr) { const lv = pick(RAMP, Math.pow(R, .8), i, j); if (lv.ch !== ' ') glyph(g, lv.ch, x0 + i * cw, y0 + j * 2 * cw, cw, lv.a * a0 * 1.2, 1); continue; }
      if (L < thr) continue;
      const lv = pick(RAMP, Math.pow(L, 1 / 1.25), i, j);
      if (lv.ch !== ' ') glyph(g, lv.ch, x0 + i * cw, y0 + j * 2 * cw, cw, lv.a * a0);
    }
  }
  const A = (x, v) => `rgb(${F(clamp(v) * 255)},0,0)`, Rd = v => `rgb(0,${F(clamp(v) * 255)},0)`;
  function rr(x, px, py, w, h, r) { x.beginPath(); x.roundRect(px, py, w, h, r); }
  // a phone (kind: 'pro' | 'mid' | 'old' | 'tab'), body brightness b, centred at (cx, cy), height h
  function phone(x, cx, cy, h, kind, b = 1) {
    const w = kind === 'tab' ? h * .74 : h * .48, r = kind === 'old' ? w * .12 : w * .17, px = cx - w / 2, py = cy - h / 2;
    const bez = kind === 'old' ? h * .13 : h * .035;
    rr(x, px, py, w, h, r); x.fillStyle = A(0, .55 * b); x.fill();
    x.lineWidth = h * .022; x.strokeStyle = A(0, 1 * b); x.stroke();
    rr(x, px + w * .07, py + bez, w * .86, h - bez * 2, r * .5); x.fillStyle = A(0, .1 * b); x.fill();
    // the little puzzle board on its screen
    const cs = w * .14; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (hsh(i + j * 4, kind.length) > .45) { x.fillStyle = A(0, .75 * b); x.fillRect(cx - cs * 2 + i * cs + cs * .1, cy - cs * 1.4 + j * cs + cs * .1, cs * .8, cs * .8); }
    if (kind === 'pro') { rr(x, cx - w * .16, py + bez + h * .012, w * .32, h * .03, h * .015); x.fillStyle = A(0, .9 * b); x.fill(); }
    if (kind === 'old') { x.beginPath(); x.arc(cx, py + h - bez * .5, bez * .28, 0, Math.PI * 2); x.lineWidth = h * .015; x.strokeStyle = A(0, .9 * b); x.stroke(); }
  }

  // ---------------- the puzzle board ("[]" cells, the classic ASCII way) ----------------
  const rowsToB = rows => { const B = new Uint8Array(64); rows.forEach((s, j) => { for (let i = 0; i < 8; i++) B[j * 8 + i] = s[i] === '#' ? 1 : s[i] === 'R' ? 2 : 0; }); return B; };
  function drawBoard(g, B, v, c0, r0, o = {}) {
    const fa = o.frame ?? .42;
    text(g, '+' + '-'.repeat(16) + '+', c0 - 1, r0 - 1, v, fa); text(g, '+' + '-'.repeat(16) + '+', c0 - 1, r0 + 8, v, fa);
    for (let j = 0; j < 8; j++) {
      text(g, '|', c0 - 1, r0 + j, v, fa); text(g, '|', c0 + 16, r0 + j, v, fa);
      for (let i = 0; i < 8; i++) {
        const k = B[j * 8 + i], a = (o.rowA ? o.rowA(j) : 1) * (o.a ?? 1);
        if (!k) text(g, ' .', c0 + 2 * i, r0 + j, v, .2 * (o.a ?? 1));
        else text(g, '[]', c0 + 2 * i, r0 + j, v, a, k === 2 ? 1 : 0);
      }
    }
  }
  const boardGlyphs = (B, v, c0, r0) => { const out = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (B[j * 8 + i]) { out.push({ x: v.ox + (c0 + 2 * i) * v.cw, y: v.oy + (r0 + j) * v.cw * 2, ch: '[', cw: v.cw }); out.push({ x: v.ox + (c0 + 2 * i + 1) * v.cw, y: v.oy + (r0 + j) * v.cw * 2, ch: ']', cw: v.cw }); } return out; };
  const put = (B, cells, i0, j0, val = 1) => { const b = B.slice(); for (const [di, dj] of cells) b[(j0 + dj) * 8 + i0 + di] = val; return b; };
  const fullRows = B => { const r = []; for (let j = 0; j < 8; j++) { let f = true; for (let i = 0; i < 8; i++) if (!B[j * 8 + i]) f = false; if (f) r.push(j); } return r; };
  const clearRows = (B, rows) => { const b = B.slice(); for (const j of rows) for (let i = 0; i < 8; i++) b[j * 8 + i] = 0; return b; };
  // a board history: [{t, B}] plus drops [{t0, t1, cells, i0, j0, val}] and flashes [{t, rows}]
  function boardAt(hist, t) { let B = hist.base; for (const s of hist.steps) if (t >= s.t) B = s.B; return B; }
  function playBoard(base, drops) {
    const steps = [], flashes = []; let B = base;
    for (const d of drops) {
      B = put(B, d.cells, d.i0, d.j0, d.val || 1); steps.push({ t: d.t1, B });
      ev(d.t1, 'lock');
      const fr = fullRows(B);
      if (fr.length) { flashes.push({ t: d.t1, rows: fr }); B = clearRows(B, fr); steps.push({ t: d.t1 + .3, B }); ev(d.t1 + .02, 'clear', { n: fr.length }); }
    }
    return { base, steps, flashes, drops };
  }
  function drawDrops(g, hist, v, c0, r0, t) {
    for (const d of hist.drops) {
      if (t < d.t0 || t >= d.t1) continue;
      const p = ei(seg(t, d.t0, d.t1)), jj = F(lerp(-4, d.j0, p));          // falls cell by cell, never off-grid
      for (const [di, dj] of d.cells) if (jj + dj >= 0) text(g, '[]', c0 + 2 * (d.i0 + di), r0 + jj + dj, v, 1.15, d.val === 2 ? 1 : 0);
    }
    for (const f of hist.flashes) if (t >= f.t && t < f.t + .45) for (const j of f.rows) {
      const k = seg(t, f.t, f.t + .3);
      text(g, k < .5 ? '[][][][][][][][]' : '################', c0, r0 + j, v, 1.8 * (1 - k * .6));
      // shockwave sparks along the row
      for (let s = 0; s < 14; s++) { const dir = hsh(s, j) < .5 ? -1 : 1, d = ((t - f.t) * (18 + 20 * hsh(s, 2))) * dir; text(g, '*+.'[s % 3], F(c0 + 8 + d + dir * 8 * hsh(s, 5)), r0 + j + F((hsh(s, 9) - .5) * 3), v, .9 * (1 - k)); }
    }
  }

  // ======================= S1 HOOK: a board, then it dissolves into code =======================
  const HV = V(40, 220, 300), HB0 = rowsToB(['........', '........', '........', '........', '#......#', '##....##', '###.####', '###.####']);
  const hookHist = playBoard(HB0, [
    { t0: .55, t1: .9, cells: [[0, 0], [0, 1], [0, 2], [0, 3]], i0: 3, j0: 4 },
    { t0: 1.25, t1: 1.5, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], i0: 4, j0: 4 },
  ].filter(d => d.t1 < C.TD - .1));
  const CODE_V = V(28, 64, 330);
  const CODE = ['// config_de_valor  (recriado)', '// valores só de exemplo', '', 'APARELHO: {', '  "iPad14,5":      3,', '  "iPhone17,1":    7,', '  "iPhone15,2":   18,', '  "SM-A105M":     97,', '  "iPhone9,3":   140,', '  ...', '},', 'PAÍS: {', '  "US": ??,  "BR": ??,  ...', '}'];
  const codeDst = layout(CODE, CODE_V);
  ev(.1, 'relay'); ev(.2, 'degauss'); ev(C.TD - .05, 'tear'); ev(C.TD + .1, 'swarm');
  ev(C.nota, 'stamp');
  function hook(g, t) {
    const o = {};
    o.power = seg(t, .12, .5);
    const Bnow = boardAt(hookHist, t);
    text(g, 'SCORE ' + String(t < 1.5 ? 1200 : 1680).padStart(6, '0'), 5, -2, HV, .8 * decay(t, C.TD));
    if (t < C.TD) { drawBoard(g, Bnow, HV, 0, 0); drawDrops(g, hookHist, HV, 0, 0, t); }
    else {
      const fade = decay(t, C.TD);
      if (fade > .02) drawBoard(g, Bnow, HV, 0, 0, { a: fade, frame: .42 * fade });
      morph(g, boardGlyphs(Bnow, HV, 0, 0).concat(layout(['+' + '-'.repeat(16) + '+'], V(40, 180, 260))), codeDst, t, C.TD, 1.1, { seed: 2, arc: 160 });
    }
    // the tear that starts it
    o.tear = 1.3 * Math.exp(-Math.max(0, t - C.TD + .05) * 5) * (t > C.TD - .05 ? 1 : 0);
    o.roll = t > C.TD - .05 && t < C.TD + .6 ? 1 : 0;
    if (t > C.TD + 1.2) {
      // "e ele dá NOTA pro seu celular": the line lights in inverse and gets its tag
      const hl = seg(t, C.nota - .15, C.nota + .1);
      if (hl > 0) { const s = CODE[6]; inverse(g, s.padEnd(22), 0, 6, CODE_V, .95 * hl); }
      const tag = typed(t, C.nota, '<- NOTA', .045);
      text(g, tag, 23, 6, CODE_V, 1.3);
      if (t > C.nota) text(g, typed(t, C.nota + .5, '   ninguém te avisa', .03), 19, 7, CODE_V, .55);
    }
    return o;
  }
  regType('<- NOTA', C.nota, .045, 'keyLight');

  // ======================= S2 TITLE (seen inside the monitor during room A) =======================
  const TV = V(92, 80, 330), TS = V(34, 80, 330);
  const T1 = 'ENGENHARIA', T2 = 'REVERSA';
  const tdt = Math.min(.09, (LN.ep.d * .8) / (T1.length + T2.length));
  regType(T1, C.ep, tdt); regType(T2, C.ep + (T1.length + 1) * tdt, tdt);
  const SUB = 'EPISÓDIO 01 // BLOCK BLAST', CRED = 'fonte: @ayoships', CMD = '$ unzip blockblast.apk';
  const subT = C.ep + (T1.length + T2.length + 2) * tdt;
  regType(SUB, subT, .03, 'keyLight'); regType(CRED, C.cred1 + .1, .035); regType(CMD, C.cred2 + .1, .03);
  ev(C.cred2 + .9, 'enter');
  function title(g, t) {
    text(g, typed(t, C.ep, T1, tdt), 0, 0, TV, 1.25);
    text(g, typed(t, C.ep + (T1.length + 1) * tdt, T2, tdt), 0, 1, TV, 1.25);
    const tc = C.ep + (T1.length + T2.length + 1) * tdt;
    if (t < tc + .4) cursor(g, t < C.ep + T1.length * tdt ? Math.min(T1.length, F((t - C.ep) / tdt) + 1) : Math.min(T2.length, F((t - C.ep) / tdt) - T1.length), t < C.ep + T1.length * tdt ? 0 : 1, TV, blink(t, .3));
    text(g, '-'.repeat(25), 0, 11, TS, .4);
    text(g, typed(t, subT, SUB, .03), 0, 12, TS, 1);
    text(g, typed(t, C.cred1 + .1, CRED, .035), 0, 14, TS, .85);
    const cmd = typed(t, C.cred2 + .1, CMD, .03);
    text(g, cmd, 0, 17, TS, 1);
    if (t > C.cred2 + .9) {
      const p = seg(t, C.cred2 + .9, C.A_in0 + .1), n = F(p * 16);
      text(g, '[' + '#'.repeat(n) + '.'.repeat(16 - n) + '] ' + String(F(p * 100)).padStart(3) + '%', 0, 18, TS, .9);
    } else if (cmd.length) cursor(g, cmd.length, 17, TS, blink(t));
    return {};
  }

  // ======================= S3 FINDING 01: the device =======================
  const DV = V(30, 60, 140);
  const H1 = '> ACHADO 01: SEU APARELHO';
  regType(H1, C.DEV, .028, 'keyLight');
  const PH = [{ k: 'pro', name: 'iPhone17,1', r: '#7' }, { k: 'tab', name: 'iPad14,5', r: '#3' }, { k: 'old', name: 'iPhone9,3', r: '#140' }];
  C.ranks.forEach((tt, i) => ev(tt, 'stamp', { i }));
  ev(C.top, 'riseUp'); ev(C.bottom, 'dropDown');
  regType('MODELO: iPhone17,1', C.D0 + .5, .03, 'keyLight');
  function device(g, t) {
    text(g, typed(t, C.DEV, H1, .028), 0, 0, DV, 1.1);
    text(g, '-'.repeat(32), 0, 1, DV, .35);
    // phase a: one phone, then the line-up with stamps; phase b: up the ladder / down the ladder
    const lineup = eio(seg(t, C.ranks[0] - .5, C.ranks[0]));
    const ladder = eio(seg(t, C.top - .35, C.top + .25));
    const pos = i => {
      // single → three in a row → the expensive one climbs to the top; later the old one sinks to the bottom
      const single = [[540, 720, 760], [1350, 720, 520], [1600, 720, 520]][i];
      const row = [[540, 700, 420], [205, 700, 420], [875, 700, 420]][i];
      const lad = [[400, 470, 300], [400, 700, 0], [820, 820, 260]][i];
      const low = [400, 1030, 280];
      let p = single.map((v, k) => lerp(v, row[k], lineup));
      p = p.map((v, k) => lerp(v, lad[k], ladder));
      if (i === 2) { const dn = eio(seg(t, C.bottom - .35, C.bottom + .25)); p = p.map((v, k) => lerp(v, low[k], dn)); }
      return p;
    };
    const P = PH.map((_, i) => pos(i));
    const flick = i => { const tt = C.ranks[i]; return t > tt && t < tt + .5 ? 1 + .6 * Math.exp(-(t - tt) * 8) : 1; };
    const dimOld = 1 - .45 * seg(t, C.bottom, C.bottom + .4);
    art(g, 8, 0, 200, W, 1340, x => PH.forEach((ph, i) => { if (P[i][2] > 20 && P[i][0] < 1250) phone(x, P[i][0], P[i][1], P[i][2], ph.k, (i === 2 ? dimOld : 1) * (i === 1 ? 1 - ladder : 1) * flick(i)); }), { thr: .06 });
    if (lineup < .05) text(g, typed(t, C.D0 + .5, 'MODELO: iPhone17,1', .03), 7, 18, DV, 1);
    // stamps: the rank tag lands on each phone, on the beat
    PH.forEach((ph, i) => {
      if (t < C.ranks[i] || (i === 1 && ladder > .5)) return;
      const k = bo(seg(t, C.ranks[i], C.ranks[i] + .18)), cw = lerp(60, 36, k), [x, y, h] = P[i];
      const s = ph.r, v = V(cw, x - s.length * cw / 2, y + h / 2 + 20);
      inverse(g, s, 0, 0, v, 1);
      if (ladder < .5) text(g, ph.name, 0, 0, V(15, x - ph.name.length * 7.5, y + h / 2 + 100), .7);
    });
    // the ladder: a rank axis, TOPO and LÁ EMBAIXO
    if (ladder > 0) {
      const LV = V(22, 60, 300);
      for (let r = 0; r < 18; r++) { const show = seg(t, C.top - .3 + r * .02, C.top - .2 + r * .02); if (show <= 0) continue; const rank = F(1 + r * r * .45); text(g, ('#' + rank).padStart(4) + ' -', 0, r, LV, (.35 + (r === 0 || r === 17 ? .6 : 0)) * show); }
      text(g, '|', 4, 0, LV, 0);
      text(g, typed(t, C.top, '^ TOPO', .04), 0, 0, V(30, 590, 440), 1.3);
      text(g, typed(t, C.bottom, 'v LÁ EMBAIXO', .04), 0, 0, V(30, 590, 1000), 1);
    }
    return { tear: t > C.top - .2 && t < C.top ? .25 : 0 };
  }
  regType('^ TOPO', C.top, .04, 'keyLight'); regType('v LÁ EMBAIXO', C.bottom, .04, 'keyLight');

  // ======================= S4 THE COUNTRY: a world made of glyphs =======================
  const topo = await (await fetch('/node_modules/world-atlas/countries-110m.json')).json();
  const countries = feature(topo, topo.objects.countries).features;
  const paths = new Map();
  for (const f of countries) {
    const p = new Path2D(), polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) for (const ring of poly) { ring.forEach(([lo, la], i) => i ? p.lineTo(lo, -la) : p.moveTo(lo, -la)); p.closePath(); }
    paths.set(f.id, p);
  }
  const LIT = [['840', -98, 39], ['124', -105, 58], ['484', -102, 23], ['276', 10, 51], ['826', -2, 54], ['250', 2, 46], ['392', 138, 37], ['156', 104, 35], ['356', 79, 22], ['566', 8, 9], ['710', 25, -29], ['036', 134, -25], ['643', 95, 62], ['032', -65, -35], ['818', 30, 27], ['360', 117, -2]];
  const litT = i => C.geo2 + .1 + i * Math.min(.14, (C.BRp - C.geo2 - .3) / LIT.length);
  LIT.forEach((_, i) => ev(litT(i), 'tick', { i }));
  ev(C.BRp - .1, 'push'); ev(C.BRp + .55, 'stamp');
  const GV = V(30, 60, 140);
  regType('> ACHADO 02: SEU PAÍS', C.G0 + .05, .028, 'keyLight');
  function geo(g, t) {
    text(g, typed(t, C.G0 + .05, '> ACHADO 02: SEU PAÍS', .028), 0, 0, GV, 1.1);
    text(g, '-'.repeat(32), 0, 1, GV, .35);
    const push = eio(seg(t, C.BRp - .15, C.BRp + .55));
    const Z = Math.exp(lerp(0, Math.log(3.4), push)), lon0 = lerp(8, -52, push), lat0 = lerp(12, -13, push);
    const MW = 1060, sc = MW / 360 * Z, cx = W / 2, cy = 720;
    const cw = Math.min(26, 7.5 * Math.pow(Z, .8));
    const P = (lo, la) => [cx + (lo - lon0) * sc, cy - (la - lat0) * sc];
    art(g, cw, 0, 240, W, 1330, (x, s) => {
      x.save(); x.translate(cx, cy); x.scale(sc, sc); x.translate(-lon0, lat0);
      for (const [id, p] of paths) {
        const li = LIT.findIndex(l => l[0] === id), on = li >= 0 && t > litT(li) ? 1 : 0, br = id === '076' ? seg(t, C.BRp + .2, C.BRp + .5) : 0;
        x.fillStyle = A(0, br > 0 ? lerp(.34, 1, br) : on ? .95 : .34); x.fill(p);
      }
      x.lineWidth = 1.1 / sc * (2 / cw) * 8; x.strokeStyle = A(0, .8); for (const [, p] of paths) x.stroke(p);
      x.restore();
    }, { thr: .08 });
    // every lit country gets a number that never settles: we don't know the values, and that's the point
    const roll = k => '#' + String(F(hsh(F(t * 18), k) * 900 + 100));
    LIT.forEach(([id, lo, la], i) => {
      if (t < litT(i) || push > .6) return;
      const [x, y] = P(lo, la), a = life(t, litT(i), C.BRp - .1) * (1 + .8 * Math.exp(-(t - litT(i)) * 10));
      text(g, roll(i), 0, 0, V(15, x - 20, y - 15), a);
    });
    if (push > .6) {
      const [x, y] = P(-52, -12), k = bo(seg(t, C.BRp + .55, C.BRp + .75)), v = V(lerp(70, 44, k), x - 4.5 * lerp(70, 44, k), y - 40);
      inverse(g, 'BR: ' + roll(99), 0, 0, v, 1);
    }
    return { tear: t > C.G0 && t < C.G0 + .15 ? .5 : 0 };
  }

  // ======================= S5 THE MODEL: inputs flow into decision trees → your value =======================
  const MV = V(30, 60, 140);
  regType('> ACHADO 03: O MODELO', C.M0 + .05, .028, 'keyLight');
  const nodeT = (L) => C.M0 + .55 + L * E8;
  for (let L = 0; L < 4; L++) ev(nodeT(L), 'relay', { L });
  ev(C.xgb, 'whoosh'); ev(C.xgb + .3, 'relay'); ev(C.xgb + .6, 'relay');
  ev(C.meter - .4, 'rollStart'); ev(C.meter + .6, 'rollStop');
  regType('modelo_xgboost.json', C.xgb + .05, .03, 'keyLight');
  function tree(g, v, cc, r0, depth, grow, path, a = 1) {
    // node at level L, index n: column cc + (n + .5) * span - half; connectors between levels
    for (let L = 0; L < depth; L++) {
      if (grow <= L) break;
      const span = 2 ** (depth - L) * 2, n0 = 2 ** L;
      for (let n = 0; n < n0; n++) {
        const col = cc - n0 * span / 2 + (n + .5) * span, onP = path >> (depth - 1 - L) === n >> 0 && (path >> (depth - 1 - L)) === n;
        const lit = path >= 0 && (path >> (depth - 1 - L)) === n;
        if (lit && grow >= depth) inverse(g, 'o', F(col), r0 + L * 2, v, a); else text(g, 'o', F(col), r0 + L * 2, v, a * (lit ? 1 : .6));
        if (L < depth - 1 && grow > L + .5) {
          const s4 = span / 4;
          text(g, '/', F(col - 1), r0 + L * 2 + 1, v, a * .7); text(g, '\\', F(col + 1), r0 + L * 2 + 1, v, a * .7);
          for (let q = 2; q < s4; q++) { text(g, '_', F(col - q), r0 + L * 2, v, a * .5); text(g, '_', F(col + q), r0 + L * 2, v, a * .5); }
        }
      }
    }
  }
  function model(g, t) {
    text(g, typed(t, C.M0 + .05, '> ACHADO 03: O MODELO', .028), 0, 0, MV, 1.1);
    text(g, '-'.repeat(32), 0, 1, MV, .35);
    // the two inputs and their data streams
    inverse(g, ' APARELHO #7 ', 2, 3, MV, .9 * seg(t, C.M0 + .2, C.M0 + .3));
    inverse(g, ' PAÍS #??? ', 19, 3, MV, .9 * seg(t, C.M0 + .3, C.M0 + .4));
    const many = eio(seg(t, C.xgb, C.xgb + .5)), cw = lerp(30, 18, many);
    const v = V(cw, W / 2 - 18 * cw, 390 + (1 - many) * 0);
    const grow = clamp((t - C.M0 - .55) / E8 + .01, 0, 4.2);
    for (let s = 0; s < 2; s++) for (let r = 0; r < 3; r++) {      // falling digits, cell by cell
      const col = s ? 25 : 8, ph = F(t * 12) + r * 3;
      if (t > C.M0 + .3 && t < C.ml3 + .3) text(g, String(F(hsh(ph, s + r) * 10)), col, 4 + ((ph % 3) + r) % 3, MV, .5);
    }
    if (many < .99) tree(g, V(30, W / 2 - 18 * 30, 390), 18, 2, 4, grow, F(t > C.M0 + 1.8 ? 9 : -1), 1 - many);
    if (many > 0) { const a = many; [-1, 0, 1].forEach((k, i) => tree(g, v, 18 + k * 12, 2 + 0, 4, grow, [5, 9, 12][i], a * (t > C.xgb + .3 * i ? 1 : 0))); }
    if (t > C.xgb) { text(g, typed(t, C.xgb + .05, 'modelo_xgboost.json', .03), 0, 12, MV, .8); text(g, typed(t, C.xgb + .7, '(várias árvores de decisão)', .02), 0, 13, MV, .5); }
    if (t > C.ml3) {
      text(g, typed(t, C.ml3 + .05, 'SEU VALOR EM ANÚNCIO:', .03), 0, 16, MV, 1);
      const p = seg(t, C.meter - .4, C.meter + .5), n = F(p * 22);
      text(g, '[' + '#'.repeat(n) + '-'.repeat(22 - n) + ']', 0, 17, MV, 1);
      const word = t < C.meter + .6 ? ['BAIXO', 'MÉDIO', 'ALTO '][F(t * 14) % 3] : 'ALTO';
      if (t > C.meter - .4) (t > C.meter + .6 ? inverse : text)(g, word, 26, 17, MV, 1.2);
    }
    return {};
  }
  regType('SEU VALOR EM ANÚNCIO:', C.ml3 + .05, .03, 'keyLight');

  // ======================= S6 THE RULE: MultiClearBoostThenKill =======================
  const RV = V(28, 64, 300);
  const FILE = ['// regras_de_dificuldade', 'traits = [', '  ...', '  ...', '  MultiClearBoostThenKillTrait,', '  ...', '  ...', ']'];
  FILE.forEach((s, r) => regType(s, C.rule2 + .1 + r * .12, .006, 'tele', 3));
  ev(C.regra, 'beep');
  const NAME = 'MultiClearBoostThenKillTrait';
  const ndt = Math.min(.055, (LN.rule3.d * .9) / NAME.length);
  regType(NAME, C.name, ndt);
  const BIG = [['MULTI CLEAR', 'limpa várias linhas'], ['BOOST', 'impulsiona'], ['THEN KILL', 'depois mata']];
  const BV = V(84, 80, 330);
  const BIGY = i => 290 + i * 330;
  const bigDst = BIG.flatMap(([w], i) => layout([w], V(84, 80, BIGY(i))));
  ev(C.split, 'swarm');
  ev(C.combo, 'stamp'); ev(C.boost, 'stamp'); ev(C.kill, 'kill');
  regType(BIG[0][1], C.combo + .05, .025, 'keyLight'); regType(BIG[1][1], C.boost + .05, .025, 'keyLight');
  function rule(g, t) {
    const o = {};
    if (t < C.name) {
      const push = eio(seg(t, C.B_in1 - .2, C.name + .1));
      const cw = lerp(28, 48, push), v = V(cw, W / 2 - 15 * cw, 300 + 4 * 2 * 28 - 4 * 2 * cw);
      FILE.forEach((s, r) => { const tt = typed(t, C.rule2 + .1 + r * .12, s, .006); if (r === 4 && t > C.regra) inverse(g, tt, 0, r, v, 1); else text(g, tt, 0, r, v, r === 0 ? .55 : .9); });
      return o;
    }
    // the name, typed big; then it breaks into its three words and each gets its meaning
    const nv = V(33, W / 2 - 14 * 33, 600);
    if (t < C.split) { const s = typed(t, C.name, NAME, ndt); text(g, s, 0, 0, nv, 1.3); cursor(g, s.length, 0, nv, blink(t, .25)); return o; }
    const src = layout([NAME], nv);
    text(g, NAME, 0, 0, nv, 1.3 * decay(t, C.split + .12));
    morph(g, src, bigDst, t, C.split, .7, { seed: 5, arc: 90 });
    const done = C.split + .75;
    if (t > done) {
      BIG.forEach(([w, tr], i) => {
        const at = [C.combo, C.boost, C.kill][i], hot = t > at, isKill = i === 2;
        const a = hot ? 1.5 * (1 + .6 * Math.exp(-(t - at) * 8)) : .55;
        text(g, w, 0, 0, V(84, 80, BIGY(i)), a, isKill && hot ? 1 : 0);
        if (hot) { const s2 = isKill ? tr.toUpperCase() : typed(t, at + .05, tr, .025); text(g, s2, 0, 0, V(32, 86, BIGY(i) + 180), isKill ? 1.5 : 1, isKill ? 1 : 0); }
      });
    }
    if (t > C.kill - .02) {                                 // the kill: a jolt, a dropped frame, then cold silence
      const k = t - C.kill;
      o.jolt = k < .25 ? (hsh(F(t * 24)) - .5) * .06 * (1 - k / .25) : 0;
      o.drop = k > 0 && k < .09 ? .85 : 0;
      o.tear = k < .4 ? .9 * (1 - k / .4) : 0;
    }
    return o;
  }

  // ======================= S7 THE GAME: boost, boost, boost... kill =======================
  const PV = V(40, 220, 330);
  const pb0 = rowsToB(['........', '........', '..#.....', '.##....#', '###.#.##', '###.####', '####.###', '##.#####']);
  const cl = C.clears;
  const playHist = playBoard(pb0, [
    { t0: cl[0] - .3, t1: cl[0], cells: [[0, 0], [0, 1]], i0: 3, j0: 4 },
    { t0: cl[1] - .3, t1: cl[1], cells: [[0, 0], [0, 1]], i0: 4, j0: 6 },
    { t0: cl[2] - .3, t1: cl[2], cells: [[0, 0], [1, 0], [1, -1]], i0: 2, j0: 7 },
    // after the target: the board fills up fast
    ...[0, 1, 2, 3].map(k => ({ t0: C.target + .15 + k * E8 - .25, t1: C.target + .15 + k * E8, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], i0: [0, 4, 2, 6][k], j0: [1, 2, 0, 1][k] })),
  ]);
  ev(cl[0] + .05, 'combo', { n: 2 }); ev(cl[1] + .05, 'combo', { n: 3 }); ev(cl[2] + .05, 'combo', { n: 4 });
  ev(C.target, 'beep'); ev(C.piece, 'alarm'); [.45, .8, 1.15].forEach(d => ev(C.piece + d, 'bel')); ev(C.cont, 'enter');
  function play(g, t) {
    const o = {};
    const B = boardAt(playHist, t), n = cl.filter(x => t >= x).length;
    const hud = t > C.piece ? .15 : 1;
    text(g, 'SCORE ' + String(4280 + n * 720 + (t > C.target ? 1100 : 0)).padStart(6, '0'), 0, 0, V(34, 186, 150), .9 * hud);
    text(g, 'COMBO x' + (n ? n + 1 : 0), 15, 0, V(34, 186, 150), (n ? 1.2 : .5) * hud);
    drawBoard(g, B, PV, 0, 0, { a: t > C.piece + .4 ? .55 : 1 });
    drawDrops(g, playHist, PV, 0, 0, t);
    cl.forEach((x, i) => { if (t > x && t < x + .9) { const k = seg(t, x, x + .9), cw = lerp(50, 62, eo(k)); text(g, 'COMBO x' + (i + 2), 0, 0, V(cw, W / 2 - 4 * cw, 1060 - 12 * k), 1.6 * decay(t, x + .55)); } });
    // the algorithm's own meter
    const MVv = V(26, 70, 1200);
    const p = seg(t, cl[0] - .2, C.target), m = F(p * 20);
    text(g, 'ALVO DO ALGORITMO [' + '#'.repeat(m) + '-'.repeat(20 - m) + ']', 0, 0, MVv, .8);
    if (t > C.target) inverse(g, ' ALVO ATINGIDO ', 0, 1, MVv, blink(t, .3) ? 1 : .35);
    // the piece that fits nowhere: a red 3x3, tried in three places
    if (t > C.piece) {
      const tries = [[1, 1], [4, 3], [2, 5]], k = Math.max(0, F((t - C.piece - .4) / .35));
      if (t < C.piece + .4) { const jj = F(lerp(-4, -1, ei(seg(t, C.piece, C.piece + .4)))); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) text(g, '[]', 6 + 2 * a, jj + b, PV, 1.4, 1); }
      else if (k < 3) { const [i0, j0] = tries[k]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) text(g, B[(j0 + b) * 8 + i0 + a] ? 'XX' : '[]', 2 * (i0 + a), j0 + b, PV, 1.3, 1); o.jolt = (hsh(F(t * 24)) - .5) * .012; }
      else if (t < C.cont) { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) text(g, '[]', 6 + 2 * a, -4 + b, PV, .9, 1); }
    }
    if (t > C.cont) {                                        // CONTINUE? panel over the board
      const k = eo(seg(t, C.cont, C.cont + .2)), cv = V(40, 220, 330);
      for (let r = 2; r < 7; r++) text(g, ' '.repeat(16), 0, r, cv, 0);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = .92 * k; g.fillStyle = '#000'; g.fillRect(180, 330 + 2 * 80, 720, 5 * 80); g.globalCompositeOperation = 'lighter';
      text(g, '+' + '-'.repeat(16) + '+', -1, 2, cv, .8 * k); text(g, '+' + '-'.repeat(16) + '+', -1, 6, cv, .8 * k);
      text(g, '  CONTINUAR?', 0, 3, cv, 1.3 * k);
      inverse(g, '> VER ANÚNCIO ', 1, 5, cv, (blink(t, .4) ? 1 : .6) * k);
    }
    return o;
  }

  // ======================= S8 THE SHEET: every block was a number =======================
  const SV = V(22, 50, 170);
  ev(C.S0 + .1, 'push'); ev(C.sheet, 'printer');
  const COLS = 'APARELHO     PAÍS  VALOR  DIFIC.';
  function sheetRow(i) {
    const dev = ['iPhone17,1', 'SM-A105M', 'iPad14,5', 'iPhone9,3', 'Pixel 7', 'SM-S918B', 'moto g22', 'iPhone15,2'][F(hsh(i, 1) * 8)];
    const cc = ['US', 'BR', 'DE', 'JP', 'IN', 'MX', 'NG', 'FR'][F(hsh(i, 2) * 8)];
    return dev.padEnd(13) + cc.padEnd(6) + (hsh(i, 3) * .9 + .05).toFixed(2).padEnd(7) + (hsh(i, 4) < .5 ? '+' : '-') + String(F(hsh(i, 5) * 40)).padStart(2) + '%';
  }
  function sheet(g, t) {
    const B = boardAt(playHist, C.cont);
    const pin = eio(seg(t, C.S0, C.sheet));
    if (t < C.sheet) {
      // push into one block: its cell grows until we can read what's inside it, a number
      const cw = 40 * Math.exp(lerp(0, Math.log(9), pin)), cx = 220 + 2 * 3 * 40 + 40, cy = 330 + 3 * 80 + 40;
      const v = V(cw, W / 2 - (cx - 220) / 40 * cw, H * .38 - (cy - 330) / 40 * cw);
      drawBoard(g, B, v, 0, 0, { a: 1 - pin * .6 });
      if (pin > .45) { const k = seg(pin, .45, 1); for (let r = 0; r < 4; r++) text(g, String((hsh(r, 7) * 9).toFixed(2)) + ' ' + String((hsh(r, 8) * 9).toFixed(2)), 0, 0, V(cw * .09, W / 2 - cw * .4, H * .38 - cw * .45 + r * cw * .2), k * 1.2); }
      return { tear: pin > .9 ? .3 : 0 };
    }
    // the sheet: printed and scrolling, one row per eighth, forever
    text(g, COLS, 0, 0, SV, 1.1); text(g, '-'.repeat(44), 0, 1, SV, .4);
    const sc = (t - C.sheet) / E8, base = F(sc);
    const vis = Math.min(26, base + 1);
    for (let r = 0; r < vis; r++) text(g, sheetRow(base - (vis - 1) + r + 40), 0, 2 + r, SV, r === vis - 1 ? 1.3 : .7);
    return {};
  }
  for (let k = 0; k < 40; k++) ev(C.sheet + k * E8, 'print');

  // ======================= S9 THE NEXT TARGET =======================
  const XV = V(56, 60, 480);
  const NEXT = '> PRÓXIMO ALVO: _';
  const humanT = k => C.type0 + k * .095 + (k > 4 ? .18 : 0) + (k > 9 ? .12 : 0) + .03 * Math.sin(k * 2.7);
  for (let k = 0; k < NEXT.length - 1; k++) if (NEXT[k] !== ' ') ev(humanT(k), 'keyHuman');
  ev(C.type1 + .1, 'enter');
  function cta(g, t) {
    // the sheet keeps printing on the screen until Bit clears it
    if (t < C.type0 - .1) return sheet(g, t);
    let n = 0; for (let k = 0; k < NEXT.length - 1; k++) if (t >= humanT(k)) n = k + 1;
    const s = NEXT.slice(0, n);
    text(g, 'ENGENHARIA REVERSA #01', 0, 0, V(32, 64, 330), .5);
    text(g, s, 0, 0, XV, 1.2);
    cursor(g, s.length, 0, XV, blink(t, .5) ? 1 : 0);
    if (t > C.type1 + .2) {
      text(g, typed(t, C.type1 + .2, 'comenta o nome do app', .02), 0, 0, V(40, 64, 660), .9);
      text(g, typed(t, C.cta2, '@pedroborela.dev', .03), 0, 0, V(56, 64, 860), 1.3);
      text(g, typed(t, C.cta2 + .3, 'fonte: @ayoships', .03), 0, 0, V(32, 64, 1040), .65);
    }
    return { off: seg(t, C.off0, C.off0 + .6) };
  }
  regType('comenta o nome do app', C.type1 + .2, .02, 'tele', 2);
  regType('@pedroborela.dev', C.cta2, .03, 'keyLight');
  ev(C.off0, 'powerOff');

  const SECTIONS = [[0, C.A0, hook], [C.A0, C.DEV, title], [C.DEV, C.G0, device], [C.G0, C.M0, geo], [C.M0, C.B0, model], [C.B0, C.P0, rule], [C.P0, C.S0, play], [C.S0, C.cta1, sheet], [C.cta1, 1e9, cta]];
  function drawTerm(g, t) {
    const s = SECTIONS.find(s => t >= s[0] && t < s[1]);
    return s ? s[2](g, t) || {} : {};
  }

  // ---------------- the LOG strip: the narration, typed word by word ----------------
  const SV2 = V(25, 44, 22);
  const VO = TM.lines.map(L => ({ ...L, up: L.text.toUpperCase() }));
  const voNow = t => VO.filter(v => t >= v.t - .05 && t < v.t + Math.max(v.d + 1.2, 1.8)).pop();
  const nextStart = v => { const i = VO.indexOf(v); return i + 1 < VO.length ? VO[i + 1].t : 1e9; };
  function wrap(s, n) { const out = ['']; for (const w of s.split(' ')) { if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); } return out; }
  function strip(g, t) {
    text(g, '-'.repeat(40), 0, -1, V(25, 40, 10), .25);
    inverse(g, ' VOZ ', 0, 0, SV2, .75);
    const v = voNow(t);
    if (v && t < nextStart(v) - .02) {
      const r = t - v.t; let chars = 0, pos = 0;
      v.words.forEach(([w, a, b], k) => { pos += (k ? 1 : 0) + v.text.split(/\s+/)[k].length; if (r >= a) chars = pos; });
      const rows = wrap(v.up.slice(0, chars), 31);
      rows.slice(-2).forEach((s, i) => text(g, (i ? '  ' : '> ') + s, 6, i, SV2, 1));
      const last = rows.slice(-2), lr = last.length - 1;
      if (chars < v.up.length) cursor(g, 8 + last[lr].length, lr, SV2, .9);
      return;
    }
    text(g, '>', 6, 0, SV2, .7); cursor(g, 8, 0, SV2, blink(t) * .7);
  }
  const VO_NOW = t => { const v = VO.find(v => t >= v.t && t < v.t + v.d); return v || null; };
  const SUBS = VO.map(v => ({ t0: v.t, t1: Math.min(nextStart(v), v.t + Math.max(v.d + 1.2, 1.8)), text: v.text }));
  EV.sort((a, b) => a.t - b.t);
  return { C, DUR: C.DUR, EV, SUBS, drawTerm, strip, VO_NOW, BPM };
}
