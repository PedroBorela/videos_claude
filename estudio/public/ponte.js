// Ponte do Ensaio: injetada na página do filme quando ele roda dentro do Estúdio (iframe em outra porta).
// Recebe {tipo:'seek', t} por postMessage, pinta o quadro com window.render/seek e responde {tipo:'pintado', t}.
// Se chegarem vários pedidos enquanto um quadro pinta, só o mais recente é atendido (scrub fluido).
(() => {
  let ocupado = false, pendente = null;
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  const responder = (m) => parent.postMessage({ estudio: true, ...m }, '*');
  async function prontoParaPintar() {
    for (let i = 0; i < 3000 && !(window.render || window.seek); i++) await dorme(30);
    if (window.ready && typeof window.ready.then === 'function') await window.ready;
    for (let i = 0; i < 3000 && window.ready === false; i++) await dorme(30);
    if ('__ready' in window) for (let i = 0; i < 3000 && !window.__ready; i++) await dorme(30);
    if (document.fonts) await document.fonts.ready;
  }
  async function pintar(t) {
    if (ocupado) { pendente = t; return; }
    ocupado = true;
    const t0 = performance.now();
    try { await (window.render || window.seek)(t); responder({ tipo: 'pintado', t, ms: performance.now() - t0 }); }
    catch (e) { responder({ tipo: 'erro', t, erro: String(e && e.stack || e).slice(0, 600) }); }
    ocupado = false;
    if (pendente != null) { const p = pendente; pendente = null; pintar(p); }
  }
  addEventListener('message', (e) => { const m = e.data; if (m && m.estudio && m.tipo === 'seek') pintar(+m.t || 0); });
  addEventListener('error', (e) => responder({ tipo: 'erro', erro: String(e.message || e) }));
  addEventListener('load', async () => {
    await prontoParaPintar();
    responder({ tipo: 'ola', dur: window.DUR || null, api: window.render ? 'render' : 'seek', w: innerWidth, h: innerHeight });
  });
})();
