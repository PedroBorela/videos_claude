// Planos de luz desenhados em código (substituem os planos do Flow): fibras com pulsos e o whip de faixas.
// Canvas 2D em modo 'lighter'; tudo é função de t local, acaso só de mulberry32.
import { mulberry32, clamp, seg, ease } from './rng.js';

const R = mulberry32(2026);
const FIBERS = Array.from({ length: 30 }, (_, i) => ({
  off: (i - 15) * 26 + (R() - 0.5) * 18,   // afastamento perpendicular ao eixo do feixe
  bend: (R() - 0.5) * 40,                   // curvatura leve
  w: 0.8 + R() * 1.6,
  pulses: Array.from({ length: 2 + Math.floor(R() * 2) }, () => ({ p0: R(), speed: 0.9 + R() * 1.1, len: 0.06 + R() * 0.08 })),
}));

// Feixe de fibras na diagonal; a câmera "desliza" ao longo dele (fase avança com L).
export function fibers(ctx, L, alpha = 1) {
  if (alpha <= 0) return;
  const ang = -0.95, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, cx = 540, cy = 980, half = 1500;
  const at = (f, s) => { const b = f.bend * Math.sin(s * Math.PI); return [cx + ux * (s - 0.5) * 2 * half + nx * (f.off + b), cy + uy * (s - 0.5) * 2 * half + ny * (f.off + b)]; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of FIBERS) {
    // a fibra em si: um fio frio quase apagado
    ctx.globalAlpha = 0.16 * alpha; ctx.strokeStyle = '#D6D9E9'; ctx.lineWidth = f.w;
    ctx.beginPath(); for (let s = 0; s <= 1.0001; s += 0.05) { const [x, y] = at(f, s); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    // pulsos de luz correndo por dentro
    for (const p of f.pulses) {
      const head = (p.p0 + L * p.speed * 0.6) % 1.2 - 0.1;
      for (let k = 0; k < 10; k++) {
        const s0 = head - p.len * (k / 10), s1 = head - p.len * ((k + 1) / 10);
        if (s1 < 0 || s0 > 1) continue;
        const [x0, y0] = at(f, clamp(s0)), [x1, y1] = at(f, clamp(s1)), fall = 1 - k / 10;
        ctx.globalAlpha = alpha * fall * 0.9; ctx.strokeStyle = '#F2F4FA'; ctx.lineWidth = f.w * 1.4;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.globalAlpha = alpha * fall * 0.1; ctx.lineWidth = f.w * 9; ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// Whip: faixas de luz horizontais com rastro, cruzando da direita para a esquerda em `dur` segundos.
const STREAKS = Array.from({ length: 7 }, () => ({ y: 360 + R() * 1100, h: 2 + R() * 9, lag: R() * 0.08, len: 900 + R() * 1400, a: 0.5 + R() * 0.5 }));
export function whip(ctx, L, dur = 0.25) {
  if (L < 0 || L > dur + 0.12) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of STREAKS) {
    const k = ease.inOutSine(seg(L, s.lag * 0.5, s.lag * 0.5 + dur)), head = 1080 + 300 - k * (1080 + 600 + s.len);
    const g = ctx.createLinearGradient(head, 0, head + s.len, 0);
    g.addColorStop(0, 'rgba(242,244,250,0)'); g.addColorStop(0.08, `rgba(242,244,250,${s.a})`); g.addColorStop(1, 'rgba(242,244,250,0)');
    ctx.fillStyle = g; ctx.globalAlpha = 1 - seg(L, dur, dur + 0.12);
    ctx.fillRect(head, s.y - s.h / 2, s.len, s.h);
    ctx.globalAlpha *= 0.12; ctx.fillRect(head, s.y - s.h * 3, s.len, s.h * 6);
  }
  ctx.restore();
}
