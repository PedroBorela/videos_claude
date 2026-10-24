// Camada 2D do HUD: texto que resolve de glifos, target boxes, leaders, réguas e o ponto de status.
// Tudo é função pura de t (segundos do filme); o acaso vem de mulberry32 semeado por caractere e frame.
import { mulberry32, clamp, ease, seg } from './rng.js';

export const C = { black: '#010103', surface: '#0E0E10', border: '#1C1C21', muted2: '#3A3A49', muted: '#62646C', text: '#AFB0B6', strong: '#E4E4E6', silver: '#D6D9E9', green: '#22C55E', ping: '#4ADE80' };
const GLYPHS = '#%&*+<>/\\|0123456789ABCDEF';
const FPS = 30;

// Quanto tempo uma linha leva para montar (cues.mjs usa a mesma regra para medir o hold).
export const buildDur = (text) => Math.min(0.9, 0.05 * text.length);

// String visível no instante t: caractere i entra (como glifo) em t0 + i*step/2 e resolve em t0 + i*step + 0.15.
export function glyphString(text, t, t0, build = buildDur(text), seed = 1) {
  const n = text.length, step = n > 1 ? Math.max(0, build - 0.15) / (n - 1) : 0;
  const frame = Math.floor(t * FPS);
  let out = '';
  for (let i = 0; i < n; i++) {
    const enter = t0 + i * step * 0.5, resolve = t0 + i * step + 0.15;
    if (t < enter) break;
    const ch = text[i];
    if (t >= resolve || ch === ' ') out += ch;
    else out += GLYPHS[Math.floor(mulberry32(seed * 997 + i * 31 + frame * 7919)() * GLYPHS.length)];
  }
  return out;
}

export const fontOf = (kind, size, weight) => (kind === 'ui' ? `${weight ?? 500} ${size}px "JetBrains Mono"` : `${weight ?? 600} ${size}px "General Sans"`);

// Desenha uma linha de texto em glifos. Retorna a largura do texto final (para alinhar vizinhos).
export function glyphText(ctx, { text, x, y, size, kind = 'display', weight, t, t0, build, color = C.silver, gradient = false, align = 'left', seed = 1, alpha = 1, tracking }) {
  ctx.save();
  ctx.font = fontOf(kind, size, weight);
  ctx.letterSpacing = `${(tracking ?? (kind === 'ui' ? 0 : -0.045)) * size}px`;
  ctx.textBaseline = 'alphabetic';
  const full = ctx.measureText(text).width;
  const s = glyphString(text, t, t0, build ?? buildDur(text), seed);
  const x0 = align === 'left' ? x : align === 'right' ? x - full : x - full / 2;
  ctx.globalAlpha = alpha;
  if (gradient) {
    const g = ctx.createLinearGradient(x0, 0, x0 + full, 0);
    g.addColorStop(0, '#BEC1CF'); g.addColorStop(0.6, '#BEC1CF'); g.addColorStop(0.6, '#D5D8EA'); g.addColorStop(1, '#D5D8EA');
    ctx.fillStyle = g;
  } else ctx.fillStyle = color;
  ctx.fillText(s, x0, y);
  ctx.restore();
  return full;
}

// Target box: 4 cantos que convergem de 1,6× para 1× em 0,25 s; em confirmAt ficam verdes.
export function lockBox(ctx, { x, y, w, h, t, t0, confirmAt = Infinity, alpha = 1, pad = 10 }) {
  if (t < t0) return;
  const k = ease.outExpo(seg(t, t0, t0 + 0.25)), s = 1.6 - 0.6 * k;
  const cx = x + w / 2, cy = y + h / 2, hw = (w / 2 + pad) * s, hh = (h / 2 + pad) * s, L = Math.min(22, hw * 0.6, hh * 0.6);
  const ok = t >= confirmAt;
  ctx.save();
  ctx.globalAlpha = alpha * clamp(k * 1.5);
  ctx.strokeStyle = ok ? C.green : C.silver; ctx.lineWidth = 2.5; ctx.lineCap = 'square';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const px = cx + sx * hw, py = cy + sy * hh;
    ctx.beginPath(); ctx.moveTo(px, py - sy * -L); ctx.lineTo(px, py); ctx.lineTo(px - sx * L, py); ctx.stroke();
  }
  if (ok) { // tick de confirmação: pequeno quadrado verde no canto superior direito
    const kk = ease.outBack(seg(t, confirmAt, confirmAt + 0.2));
    ctx.fillStyle = C.green; const q = 8 * kk;
    ctx.fillRect(cx + hw - q / 2 + 12, cy - hh - q / 2 - 12, q, q);
  }
  ctx.restore();
}

// Leader em L de 1,5 px que se desenha em 0,3 s; o rótulo monta em glifos na ponta.
export function leader(ctx, { from, to, t, t0, label, sub, alpha = 1, labelSize = 34, side = 'right', confirm = false }) {
  if (t < t0) return;
  const k = ease.outCubic(seg(t, t0, t0 + 0.3));
  const [ax, ay] = from, [bx, by] = to, mid = [ax, by];
  const l1 = Math.abs(by - ay), l2 = Math.abs(bx - ax), tot = l1 + l2, d = k * tot;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.strokeStyle = C.text; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(ax, ay);
  if (d <= l1) ctx.lineTo(ax, ay + Math.sign(by - ay) * d);
  else { ctx.lineTo(mid[0], mid[1]); ctx.lineTo(ax + Math.sign(bx - ax) * (d - l1), by); }
  ctx.stroke();
  ctx.fillStyle = C.silver; ctx.fillRect(ax - 4, ay - 4, 8, 8);
  ctx.restore();
  if (k >= 1) {
    const lx = side === 'right' ? bx + 14 : bx - 14, align = side === 'right' ? 'left' : 'right';
    glyphText(ctx, { text: label, x: lx, y: by + labelSize * 0.35, size: labelSize, kind: 'ui', t, t0: t0 + 0.3, color: confirm ? C.green : C.strong, align, alpha, seed: label.length });
    if (sub) glyphText(ctx, { text: sub, x: lx, y: by + labelSize * 0.35 + labelSize * 1.2, size: labelSize * 0.72, kind: 'ui', t, t0: t0 + 0.45, color: C.text, align, alpha, seed: sub.length + 7 });
  }
}

// Régua vertical discreta à esquerda (camada da frente, parallax maior). Sem texto, sem moldura.
export function rulers(ctx, { offset = 0, alpha = 1, x = 64 }) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C.muted2; ctx.lineWidth = 1;
  const o = ((offset % 24) + 24) % 24;
  ctx.beginPath();
  for (let y = 260 + o; y < 1660; y += 24) { const big = Math.round((y - o) / 24) % 5 === 0; ctx.moveTo(x, y); ctx.lineTo(x + (big ? 18 : 9), y); }
  ctx.stroke(); ctx.restore();
}

// Ponto verde "disponível" com ping a cada batida.
export function statusDot(ctx, { x, y, t, beat = 0.5, r = 9, alpha = 1, t0 = 0 }) {
  ctx.save(); ctx.globalAlpha = alpha;
  const p = (((t - t0) % beat) + beat) % beat / beat;
  ctx.strokeStyle = C.ping; ctx.globalAlpha = alpha * (1 - p) * 0.8; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r + p * r * 1.6, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = alpha; ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
