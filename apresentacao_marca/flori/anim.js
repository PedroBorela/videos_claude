// Mini-relógio das telas: tudo deriva de performance.now() (a captura congela e avança esse relógio).
let T0 = performance.now();
// A captura chama isto ao congelar o relógio, para a tela começar do zero no frame 0.
window.__animStart = () => { T0 = performance.now(); };
export const k = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const loop = (paint) => { const f = () => { paint((performance.now() - T0) / 1000); requestAnimationFrame(f); }; f(); };
export const typed = (s, t, a, cps = 18) => s.slice(0, Math.max(0, Math.floor((t - a) * cps)));
export const $ = (id) => document.getElementById(id);
