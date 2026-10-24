// Coreografia das 9 cenas. paint(t) é pura: stage.reset() zera tudo e cada cena descreve a frame inteira.
import { SCENES, linesOf, wordAt } from '../cues.mjs';
import { clamp, lerp, seg, ease } from './rng.js';
import { CAM_Z } from './stage.js';
import { C, glyphText, lockBox, rulers, statusDot } from './hud.js';
import { fibers, whip } from './light.js';

const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const DESK = { x: 540, y: 700, w: 1000, h: 625 };           // painel principal (1440×900 → 1,6:1)
const READ_Y = 1100, READ_DY = 58, TITLE_Y = 1340;
const lerpRect = (a, b, k) => ({ ...b, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });
const drift = (t) => ({ x: 0.06 * Math.sin(t * 0.35), y: 0.04 * Math.sin(t * 0.27) });

// ---------- texto ----------
const fadeOut = (t, l) => 1 - seg(t, l.t1, l.t1 + 0.2);
const visible = (t, l) => t >= l.t0 && t < l.t1 + 0.2;
function titles(hud, t, id, y = TITLE_Y) {
  for (const l of linesOf(id, 'title')) if (visible(t, l)) glyphText(hud, { text: l.text, x: 72, y, size: 88, t, t0: l.t0, alpha: fadeOut(t, l), gradient: true, seed: 3 });
  for (const l of linesOf(id, 'sub')) if (visible(t, l)) glyphText(hud, { text: l.text, x: 74, y: y + 62, size: 34, kind: 'ui', weight: 400, color: C.text, t, t0: l.t0, alpha: fadeOut(t, l), seed: 5 });
}
// Readouts: coluna abaixo do painel; devolve a âncora (marcador) de cada um para os leaders.
function readouts(hud, t, id, greenFrom = {}) {
  return linesOf(id, 'readout').map((l, i) => {
    const y = READ_Y + i * READ_DY, a = fadeOut(t, l);
    if (visible(t, l) && t >= l.t0 + 0.3) {
      const ok = t >= (greenFrom[i] ?? Infinity);
      hud.save(); hud.globalAlpha = a; hud.fillStyle = ok ? C.green : C.silver; hud.fillRect(72, y - 14, 10, 10); hud.restore();
      glyphText(hud, { text: l.text, x: 100, y, size: 36, kind: 'ui', color: ok ? C.green : C.strong, t, t0: l.t0 + 0.3, build: l.build - 0.3, alpha: a, seed: 11 + i });
    }
    return { l, anchor: [77, y - 9] };
  });
}
// Lock num alvo do site + leader até o readout (só enquanto o alvo está visível no painel).
function lockTo(stage, hud, t, spec, rect, { t0, confirmAt, anchor, readT0 }) {
  if (!rect || t < t0) return;
  lockBox(hud, { ...rect, t, t0, confirmAt });
  if (anchor && t >= readT0) {
    const from = [rect.x - 10, rect.y + rect.h + 10];
    const k = ease.outCubic(seg(t, readT0, readT0 + 0.3));
    hud.save(); hud.strokeStyle = C.muted; hud.lineWidth = 1.5; hud.globalAlpha = 0.9;
    const mx = lerp(from[0], anchor[0], 1), my = from[1];
    hud.beginPath(); hud.moveTo(from[0], from[1]);
    // L: desce, depois vai até o marcador
    const l1 = Math.abs(anchor[1] - my), l2 = Math.abs(mx - from[0]), d = k * (l1 + l2);
    if (d <= l2) hud.lineTo(from[0] + Math.sign(mx - from[0]) * d, my);
    else { hud.lineTo(mx, my); hud.lineTo(mx, my + Math.sign(anchor[1] - my) * (d - l2)); }
    hud.stroke(); hud.restore();
  }
}

// ---------- cenas ----------
async function blobScene(stage, seqs, t, { scale, x = 540, y = 900, dim = 0.5 }) {
  // o hero do pedroborela.dev como um cartão atrás do vidro (lido principalmente através da bolha)
  stage.setRefract({ img: await seqs.pedro.at(1 + (t % 4)), x, y, z: -2.5, w: 980, h: 612, radius: 10, dim, crop: [0.12, 0.18, 0.76, 0.76] });
  stage.setBlob({ visible: true, x, y, scale, phase: t * 1.25, rotY: t * 0.18, amp: 0.11 + 0.02 * Math.sin(t * 0.9) });
}

const SCN = {
  async hook(t, { stage, hud, seqs }) {
    // macro: a borda do vidro enche o quadro com a faixa de luz passando; recua até a bolha inteira
    const k = ease.inOutCubic(seg(t, 0, 1.3));
    await blobScene(stage, seqs, t, { scale: lerp(1250, 330, k), x: lerp(-180, 540, k), y: lerp(1150, 900, k) });
    stage.setSweep({ k: 0.15 + t * 0.45 });
    stage.setGrid({ alpha: 0.4 * seg(t, 0.6, 1.5), offset: [0, t * 12] });
    stage.setCam({ ...drift(t), z: CAM_Z * (1.04 - 0.04 * k) });
    lockBox(hud, { x: 540 - 330, y: 900 - 330, w: 660, h: 660, t, t0: 1.0, pad: 24 });
  },

  async name(t, { stage, hud, seqs }) {
    const L = t - S.name.t0;
    if (L < 0.95) await blobScene(stage, seqs, t, { scale: lerp(330, 2700, ease.inOutCubic(seg(L, 0, 0.9))) });
    stage.setSweep({ k: 0.8 + L * 0.12, amt: 0.8 });
    stage.setGrid({ alpha: lerp(0.4, 0.65, seg(L, 0.8, 1.6)), offset: [L * 6, t * 12] });
    stage.setCam({ ...drift(t), z: CAM_Z * (1.04 - 0.04 * seg(L, 0, 5.5)) });
    for (const l of linesOf('name', 'title')) if (visible(t, l)) glyphText(hud, { text: l.text, x: 72, y: 880, size: 132, t, t0: l.t0, alpha: fadeOut(t, l), gradient: true, seed: 2 });
    for (const l of linesOf('name', 'sub')) if (visible(t, l)) glyphText(hud, { text: l.text, x: 76, y: 955, size: 34, kind: 'ui', weight: 400, color: C.text, t, t0: l.t0, alpha: fadeOut(t, l), seed: 4 });
    // "Eu faço sites e sistemas": tira de miniaturas entra pela direita e desliza
    const f0 = wordAt(/sites/) - 0.2;
    if (t >= f0) {
      const ids = ['andre', 'cura', 'flori_shop', 'gsap', 'trilha', 'sineira'];
      const e = ease.outExpo(seg(t, f0, f0 + 0.7)), list = [];
      for (let i = 0; i < ids.length; i++) {
        const x = 72 + 150 + i * 324 - (t - f0) * 40 + (1 - e) * (900 + i * 120);
        list.push({ img: await seqs[ids[i]].at(0.2), x, y: 1344, w: 300, h: 188, radius: 6, dim: 0.85 });
      }
      stage.setPanels(list);
    }
  },

  async cura(t, ctx) {
    const { stage, hud, seqs } = ctx, L = t - S.cura.t0, local = L + 0.6, sq = seqs.cura;
    const e = ease.outExpo(seg(L, 0, 0.5));
    const from = { x: 72 + 150 + 324 - (t - (wordAt(/sites/) - 0.2)) * 40, y: 1344, w: 300, h: 188 };
    const spec = { ...lerpRect(from, DESK, e), img: await sq.at(local), rotY: lerp(0, -0.18, e) + 0.12 * ease.inOutSine(seg(L, 0.5, 6)), radius: 8 };
    stage.setPanels([spec]);
    stage.setCam({ ...drift(t), z: CAM_Z * (1 - 0.06 * seg(L, 0.5, 6)) });
    stage.setGrid({ alpha: 0.35, offset: [0, t * 12] }); stage.setSweep({ k: seg(L, 0.4, 5.5) * 1.2 - 0.1, amt: 0.6 });
    rulers(hud, { offset: -sq.meta.scrollY[sq.index(local)] * 0.15, alpha: 0.8 * e });
    titles(hud, t, 'cura');
    const agendaAt = wordAt(/agenda/, 12);
    const rs = readouts(hud, t, 'cura', { 0: agendaAt });
    if (e < 1) return;
    lockTo(stage, hud, t, spec, stage.rectOnPanel(spec, sq.target('cta', local)), { t0: 8.5, anchor: rs[0].anchor, readT0: rs[0].l.t0 });
    lockTo(stage, hud, t, spec, stage.rectOnPanel(spec, sq.target('servicos', local)), { t0: 10.0, anchor: rs[1].anchor, readT0: rs[1].l.t0 });
    lockTo(stage, hud, t, spec, stage.rectOnPanel(spec, sq.target('whats', local)), { t0: 12.0, confirmAt: agendaAt });
  },

  async andre(t, ctx) {
    const { stage, hud, seqs } = ctx, L = t - S.andre.t0, sq = seqs.andre;
    const desk = { x: 500, y: 700, w: 980, h: 612 };
    const list = [];
    // whip-pan: o Natureza em Cura sai pela esquerda, o André entra pela direita (rastro de 5 cópias)
    if (L < 0.35) {
      const kc = ease.inOutCubic(seg(L, 0, 0.3)), curaImg = await seqs.cura.at(S.andre.t0 - S.cura.t0 + 0.6);
      for (let g = 0; g < 5; g++) list.push({ ...DESK, img: curaImg, x: lerp(540, -800, clamp(kc - g * 0.04)), rotY: -0.06, alpha: g ? 0.18 : 1 });
    }
    const ka = ease.outExpo(seg(L, 0.05, 0.4));
    const spec = { ...desk, img: await sq.at(L), x: lerp(1800, desk.x, ka), rotY: lerp(0.35, 0.14, ka) - 0.08 * seg(L, 0.4, 6) };
    if (L >= 0.05) { for (let g = 1; g < 4 && ka < 0.95; g++) list.push({ ...spec, x: spec.x + g * 60 * (1 - ka), alpha: 0.18 }); list.push(spec); }
    // celular com o VLibras (crop esconde o pedido de coleta de dados do widget)
    const mIn = 4.2, km = ease.outExpo(seg(L, mIn, mIn + 0.45));
    const mob = { x: 850, y: lerp(2300, 640, km), z: 0.35, w: 340, h: 400, radius: 36, rotY: -0.1, crop: [0, 0, 1, 0.543], img: await seqs.andre_m.at(3.0 + Math.max(0, L - mIn)) };
    if (L >= mIn) list.push(mob);
    stage.setPanels(list);
    stage.setCam({ ...drift(t), z: CAM_Z * (1 - 0.05 * seg(L, 0.4, 6)) });
    stage.setGrid({ alpha: 0.35, offset: [-L * 30, t * 12] }); stage.setSweep({ k: seg(L, 0.3, 5) * 1.2 - 0.1, amt: 0.6 });
    rulers(hud, { offset: -sq.meta.scrollY[sq.index(L)] * 0.15, alpha: 0.8 });
    titles(hud, t, 'andre');
    const libras = wordAt(/acessib/);
    const rs = readouts(hud, t, 'andre', { 2: libras });
    if (ka < 1) return;
    lockTo(stage, hud, t, spec, stage.rectOnPanel(spec, sq.target('propostas', L)), { t0: 15.5, anchor: rs[0].anchor, readT0: rs[0].l.t0 });
    lockTo(stage, hud, t, spec, stage.rectOnPanel(spec, sq.target('agenda', L)), { t0: 16.5, anchor: rs[1].anchor, readT0: rs[1].l.t0 });
    if (km >= 1) lockTo(stage, hud, t, mob, stage.rectOnPanel(mob, [0.55, 0.33, 0.43, 0.2]), { t0: 17.5, confirmAt: libras, anchor: rs[2].anchor, readT0: rs[2].l.t0 });
  },

  async bridge(t, { stage, hud, seqs }) {
    const L = t - S.bridge.t0;
    stage.setSweep({ k: -0.2 + L * 1.4 }); stage.setGrid({ alpha: 0.35, offset: [0, t * 12] });
    stage.setCam({ ...drift(t) });
    readouts(hud, t, 'andre', { 2: wordAt(/acessib/) });
    fibers(hud, L + 0.4, seg(L, 0, 0.12) * (1 - seg(L, 0.5, 0.8)));
    // Hairline: a vitrine desenhada em linha fina antes de acender
    const k = ease.inOutCubic(seg(L, 0.05, 0.85)), R = DESK, x0 = R.x - R.w / 2, y0 = R.y - R.h / 2;
    const boxes = [[0, 0, 1, 1], [0.02, 0.06, 0.96, 0.92], [0.06, 0.4, 0.3, 0.06], [0.06, 0.48, 0.34, 0.06], [0.06, 0.58, 0.28, 0.02], [0.06, 0.72, 0.09, 0.05], [0.04, 0.012, 0.12, 0.025], [0.75, 0.012, 0.13, 0.025], [0.71, 0.72, 0.21, 0.08]];
    hud.save(); hud.strokeStyle = C.silver; hud.lineWidth = 1.5; hud.globalAlpha = 1 - seg(L, 0.85, 1);
    boxes.forEach(([bx, by, bw, bh], i) => {
      const kk = clamp(k * boxes.length - i * 0.6), x = x0 + bx * R.w, y = y0 + by * R.h, w = bw * R.w, h = bh * R.h, per = 2 * (w + h);
      if (kk <= 0) return;
      hud.setLineDash([per * kk, per]); hud.strokeRect(x, y, w, h);
    });
    hud.restore();
    if (L > 0.8) stage.setPanels([{ ...DESK, img: await seqs.flori_shop.at(0), alpha: seg(L, 0.8, 1) }]);
  },

  async flori(t, { stage, hud, seqs }) {
    const L = t - S.flori.t0, split = 23.0, merge = 28.0;
    const W1 = 450, H1 = 560, GAP = 30;
    const cellRect = (i, m) => { const col = i % 2, row = (i / 2) | 0, g = GAP * (1 - m) / 2, cx = 300 + col * 480, cy = 610 + row * 590; return { x: cx + (col ? -1 : 1) * (15 - g) * 0, y: cy, w: W1 + (GAP - 2 * g) * 0, h: H1 }; };
    const act = [wordAt(/loja/), wordAt(/pedidos/), wordAt(/produ/), wordAt(/entrega/, 26)];
    const ids = ['flori_shop', 'flori_pedido', 'flori_producao', 'flori_rastreio'];
    const local = [L, t - split, t - 24.5, t - 25.8];
    const ks = ease.outExpo(seg(t, split, split + 0.45)), km = ease.outExpo(seg(t, merge, merge + 0.4));
    if (t < split) {
      stage.setPanels([{ ...DESK, img: await seqs.flori_shop.at(L), rotY: -0.1 + 0.1 * seg(L, 0, 3) }]);
    } else {
      const list = [];
      for (let i = 0; i < 4; i++) {
        const col = i % 2, row = (i / 2) | 0;
        const quad = { x: DESK.x + (col ? 1 : -1) * DESK.w / 4, y: DESK.y + (row ? 1 : -1) * DESK.h / 4, w: DESK.w / 2, h: DESK.h / 2 };
        const cell = { x: 300 + col * 480 + (col ? -1 : 1) * 15 * km, y: 610 + row * 590 + (row ? -1 : 1) * 15 * km, w: W1 + 30 * km, h: H1 + 30 * km };
        const r = lerpRect(quad, cell, ks);
        const lit = ease.outCubic(seg(t, act[i] - 0.1, act[i] + 0.15));
        const crop = i === 0 ? [0.5 - (r.w / r.h) * (1350 / 2160) / 2, 0, (r.w / r.h) * (1350 / 2160), 1] : [0, 0, 1, Math.min(1, (390 / (r.w / r.h)) / 844)];
        list.push({ ...r, img: await seqs[ids[i]].at(Math.max(0, local[i])), crop, radius: lerp(8, 2, km), dim: lerp(0.32, 1, Math.max(lit, km)) });
      }
      stage.setPanels(list);
      // um único lock segue o pedido de célula em célula; no "tudo no mesmo lugar" abraça o bloco inteiro
      const cur = act.reduce((c, a, i) => (t >= a - 0.1 ? i : c), -1);
      if (cur >= 0) {
        const prev = Math.max(0, cur - 1), kk = ease.outExpo(seg(t, act[cur] - 0.1, act[cur] + 0.2));
        let box = lerpRect(list[prev], list[cur], cur === 0 ? 1 : kk);
        box = { x: box.x - box.w / 2, y: box.y - box.h / 2, w: box.w, h: box.h };
        const all = { x: 75, y: 330, w: 930, h: 1150 };
        if (km > 0) box = { x: lerp(box.x, all.x, km), y: lerp(box.y, all.y, km), w: lerp(box.w, all.w, km), h: lerp(box.h, all.h, km) };
        lockBox(hud, { ...box, t, t0: act[0] - 0.1, confirmAt: act[3], pad: 8 });
      }
    }
    stage.setCam({ ...drift(t), z: CAM_Z * (1 - 0.04 * seg(L, 0, 9.5)) });
    stage.setGrid({ alpha: 0.35, offset: [0, t * 12] }); stage.setSweep({ k: seg(L, 0, 3) * 1.2 - 0.1, amt: 0.6 });
    titles(hud, t, 'flori');
  },

  async gsap(t, { stage, hud, seqs }) {
    const L = t - S.gsap.t0, sq = seqs.gsap, local = L * 0.53;
    const kf = ease.outBack(seg(L, 0, 0.6));
    const base = { x: 540, y: 700, w: 1000, h: 575, img: await sq.at(local), crop: [0, 0.08, 1, 0.92], rotY: lerp(-1.5, -0.06, kf) + 0.08 * Math.sin(L * 0.9) * seg(L, 0.6, 1.4) };
    // "a animação nasce junto com o site": o painel vira 5 fatias que giram 360° em sequência (stagger)
    const flip0 = 32.0, N = 5;
    if (t >= flip0 && t < flip0 + 1.4) {
      const list = [];
      for (let i = 0; i < N; i++) {
        const k = ease.inOutCubic(seg(t, flip0 + i * 0.09, flip0 + i * 0.09 + 0.7));
        const w = base.w / N, c = base.crop;
        list.push({ ...base, x: base.x - base.w / 2 + w * (i + 0.5), w: w - 6, rotY: base.rotY + k * Math.PI * 2, radius: 4, crop: [c[0] + c[2] * i / N, c[1], c[2] / N, c[3]], z: 0.2 * Math.sin(k * Math.PI) });
      }
      stage.setPanels(list);
    } else stage.setPanels([base]);
    stage.setCam({ ...drift(t), z: CAM_Z * (1 - 0.12 * ease.inOutCubic(seg(L, 3.6, 5.4))) });
    stage.setGrid({ alpha: 0.35, offset: [L * 20, t * 12] }); stage.setSweep({ k: seg(L, 0.2, 5) * 1.2 - 0.1, amt: 0.6 });
    rulers(hud, { offset: L * 60, alpha: 0.8 });
    titles(hud, t, 'gsap');
    if (kf >= 0.99 && (t < flip0 || t >= flip0 + 1.4)) lockBox(hud, { ...(stage.rectOnPanel(base, sq.target('title', local)) || { x: 0, y: 0, w: 0, h: 0 }), t, t0: t < flip0 ? 31.0 : flip0 + 1.4, confirmAt: t < flip0 ? Infinity : flip0 + 1.6 });
  },

  async mosaic(t, { stage, hud, seqs }) {
    const L = t - S.mosaic.t0, beat = S.mosaic.t0 + 0.5;
    const slot = (i) => ({ x: 300 + (i % 2) * 480, y: 420 + ((i / 2) | 0) * 311, w: 450, h: 281 });
    const ids = ['gsap', 'liso', 'sineira', 'coffea', 'constrular', 'contminas', 'trilha'];
    const list = [];
    for (let i = 0; i < ids.length; i++) {
      let r;
      if (i === 0) r = lerpRect({ x: 540, y: 700, w: 1000, h: 575 }, slot(0), ease.outExpo(seg(L, 0, 0.5)));
      else { const k = ease.outExpo(seg(t, beat - 0.35, beat)), dir = i % 2 ? 1 : -1; r = { ...slot(i), x: slot(i).x + dir * (1 - k) * 1200 }; }
      const img = await seqs[ids[i]].at(i === 0 ? (S.mosaic.t0 - S.gsap.t0) * 0.53 : Math.min(1.9, L));
      list.push({ ...r, img, radius: 6, crop: i === 0 ? [0, 0.08, 1, 0.92] : undefined });
    }
    stage.setPanels(list);
    stage.setCam({ ...drift(t), z: CAM_Z * (1 + 0.05 * ease.inOutSine(seg(L, 0.6, 4.5))) });
    stage.setGrid({ alpha: 0.5, offset: [0, t * 12] }); stage.setSweep({ k: seg(L, 0.5, 4) * 1.2 - 0.1, amt: 0.5 });
    whip(hud, L);
    linesOf('mosaic', 'item').forEach((l, i) => { if (visible(t, l)) glyphText(hud, { text: l.text, x: 575, y: 1262 + i * 54, size: 38, kind: 'ui', color: C.strong, t, t0: l.t0, alpha: fadeOut(t, l), seed: 21 + i }); });
  },

  async close(t, { stage, hud, seqs }) {
    const L = t - S.close.t0;
    if (L < 0.45) { // tiles colapsam para um ponto de luz
      const k = ease.inOutCubic(seg(L, 0, 0.45)), ids = ['gsap', 'liso', 'sineira', 'coffea', 'constrular', 'contminas', 'trilha'], list = [];
      for (let i = 0; i < ids.length; i++) {
        const s = { x: 300 + (i % 2) * 480, y: 420 + ((i / 2) | 0) * 311, w: 450, h: 281 };
        list.push({ x: lerp(s.x, 540, k), y: lerp(s.y, 760, k), w: s.w * (1 - k), h: s.h * (1 - k), img: await seqs[ids[i]].at(1.9), crop: i === 0 ? [0, 0.08, 1, 0.92] : undefined, radius: 6, alpha: 1 - k * 0.5 });
      }
      stage.setPanels(list);
    }
    if (L > 0.3 && L < 0.75) { const p = seg(L, 0.3, 0.55) * (1 - seg(L, 0.55, 0.75)); hud.save(); const g = hud.createRadialGradient(540, 760, 0, 540, 760, 60 + 120 * p); g.addColorStop(0, `rgba(230,232,240,${0.95 * p})`); g.addColorStop(1, 'rgba(230,232,240,0)'); hud.fillStyle = g; hud.fillRect(300, 520, 480, 480); hud.restore(); }
    if (L >= 0.45) await blobScene(stage, seqs, t, { scale: 290 * ease.outBack(seg(L, 0.45, 1.05)), y: 760 });
    stage.setSweep({ k: -0.2 + seg(L, 0.6, 2.2) * 1.4 });
    stage.setGrid({ alpha: 0.5, offset: [0, t * 12] });
    stage.setCam({ ...drift(t), z: CAM_Z * (1 + 0.03 * seg(L, 1, 6.5)) });
    for (const l of linesOf('close', 'url')) if (visible(t, l)) {
      const w = glyphText(hud, { text: l.text, x: 72, y: 1250, size: 104, t, t0: l.t0, gradient: true, seed: 9 });
      lockBox(hud, { x: 72, y: 1170, w, h: 100, t, t0: 43.0, confirmAt: 43.5, pad: 18 });
    }
    for (const l of linesOf('close', 'agenda')) if (visible(t, l)) {
      statusDot(hud, { x: 86, y: 1328, t, t0: l.t0, alpha: seg(t, l.t0, l.t0 + 0.2) });
      glyphText(hud, { text: l.text, x: 112, y: 1342, size: 36, kind: 'ui', color: C.strong, t, t0: l.t0, seed: 8 });
    }
  },
};

export async function paint(t, ctx) {
  ctx.stage.reset();
  const sc = SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES.at(-1);
  await SCN[sc.id](t, ctx);
}
