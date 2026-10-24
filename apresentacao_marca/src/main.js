// Entrada do filme: carrega as sequências, monta palco + HUD e expõe window.seek(t).
import { Stage } from './stage.js';
import { FrameSeq } from './seq.js';
import { paint } from './scenes.js';
import { glyphString } from './hud.js';

const IDS = ['cura', 'andre', 'andre_m', 'gsap', 'pedro', 'flori_shop', 'flori_pedido', 'flori_producao', 'flori_rastreio', 'liso', 'sineira', 'coffea', 'constrular', 'contminas', 'trilha'];

const stage = new Stage(document.getElementById('stage'));
const hud = document.getElementById('hud').getContext('2d');
const seqs = {};
await Promise.all(IDS.map(async (id) => { seqs[id] = await new FrameSeq(`capture/${id}`).load(); }));

window.DUR = 46;
window.__tests = window.__tests || {};
window.__tests.hud = () => { const s = 'Agenda aberta para novos projetos'; return { before: glyphString(s, 9.9, 10), mid: glyphString(s, 10.6, 10), mid2: glyphString(s, 10.6, 10), end: glyphString(s, 10.91, 10) }; };
window.seek = async (t) => {
  hud.clearRect(0, 0, 1080, 1920);
  await paint(t, { stage, hud, seqs });
  stage.render();
};
// Canvas não dispara o carregamento das fontes: carregar todas as faces antes da 1ª frame.
await Promise.all(['500 40px "General Sans"', '600 40px "General Sans"', '700 40px "General Sans"', '400 40px "JetBrains Mono"', '500 40px "JetBrains Mono"'].map((f) => document.fonts.load(f, 'AéçãÂ·→')));
await document.fonts.ready;
window.__ready = true;
