// Tempos do filme derivados da VO (audio/transcript.json, faster-whisper com word timestamps).
// Dados puros: o filme (browser) e o mixer (via audio/cues.json) leem daqui.
import TX from './audio/transcript.json' with { type: 'json' };

export const BPM = 120, BEAT = 60 / BPM, DUR = 46;

const WORDS = TX.flatMap((s) => s.words);
// Início da primeira palavra que casa com re, a partir de `after` segundos.
export const wordAt = (re, after = 0) => {
  const w = WORDS.find((x) => x.s >= after && re.test(x.w));
  if (!w) throw new Error(`palavra ${re} não encontrada depois de ${after}`);
  return w.s;
};
const segEnd = (re) => TX.find((s) => re.test(s.text)).e;
// Corte na batida imediatamente anterior a (fala - 0,25 s).
const cutBefore = (s) => Math.floor((s - 0.25) / BEAT) * BEAT;

const speech = {
  hook: 0,
  cura: wordAt(/natur/i),
  andre: wordAt(/campanha/i) - 0.3, // "Pá" antes de "Campanha"
  flori: wordAt(/^p/i, 20),
  gsap: wordAt(/^e$/i, 29.5),
  mosaic: wordAt(/land/i),
  close: wordAt(/agenda/i, 39),
};
const cut = {
  name: 1.5, // match-cut do hook para a bolha
  cura: cutBefore(speech.cura),
  andre: cutBefore(speech.andre),
  bridge: Math.floor(segEnd(/andr/i) / BEAT) * BEAT,
  flori: cutBefore(speech.flori),
  gsap: cutBefore(speech.gsap),
  mosaic: cutBefore(speech.mosaic),
  close: cutBefore(speech.close),
};
const ids = ['hook', 'name', 'cura', 'andre', 'bridge', 'flori', 'gsap', 'mosaic', 'close'];
export const SCENES = ids.map((id, i) => ({
  id,
  t0: i === 0 ? 0 : cut[id],
  t1: i === ids.length - 1 ? DUR : cut[ids[i + 1]],
  speechAt: id === 'hook' || id === 'name' || id === 'bridge' ? null : speech[id],
}));
export const scene = (id) => SCENES.find((s) => s.id === id);

// Linhas de texto na tela. kind: title | sub | readout | item | agenda | url.
// build = tempo de montagem (glifos; readouts esperam +0,3 s do leader). Saída padrão 0,3 s antes do corte.
const line = (sceneId, kind, text, t0, t1) => {
  const s = scene(sceneId), end = t1 ?? (s.t1 === DUR ? DUR : s.t1 - 0.3);
  const build = Math.min(0.9, 0.05 * text.length) + (kind === 'readout' ? 0.3 : 0);
  return { scene: sceneId, kind, text, t0, t1: end, build, hold: end - (t0 + build) };
};
const landing = wordAt(/land/i);
export const LINES = [
  line('name', 'title', 'Pedro Borela', 2.1),
  line('name', 'sub', 'Desenvolvimento full-stack · Manhuaçu, MG', 2.6),
  line('cura', 'title', 'Natureza em Cura', 7.4),
  line('cura', 'sub', 'Yoga, meditação e terapias', 7.8),
  line('cura', 'readout', 'Agendamento pelo WhatsApp', 8.6),
  line('cura', 'readout', 'Serviços e terapias', 10.2),
  line('andre', 'title', 'André Português', 13.4),
  line('andre', 'sub', 'Campanha · acessível em Libras', 13.8),
  line('andre', 'readout', 'Propostas', 15.6, 19.7),
  line('andre', 'readout', 'Agenda oficial', 16.9, 19.7),
  line('andre', 'readout', 'Tradução em Libras', 17.2, 19.7),
  line('flori', 'title', 'FloriEntregas', 20.4, 22.9),
  line('flori', 'sub', 'Do pedido à entrega', 20.7, 22.9),
  line('gsap', 'title', 'Animação sob medida', 30.0),
  // Os 4 itens entram em sequência a partir da 1ª palavra (não um por palavra), para o último ficar >= 1,2 s parado.
  ...['Landing pages', 'catálogos', 'acervos', 'painéis'].map((w, i) => line('mosaic', 'item', w, landing + i * 0.35)),
  line('close', 'agenda', 'Agenda aberta para novos projetos', 40.0),
  line('close', 'url', 'pedroborela.dev', 41.5),
];
export const linesOf = (sceneId, kind) => LINES.filter((l) => l.scene === sceneId && (!kind || l.kind === kind));

// `node cues.mjs` → audio/cues.json para o mixer em Python.
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('cues.mjs')) {
  const fs = await import('node:fs');
  fs.writeFileSync(new URL('./audio/cues.json', import.meta.url), JSON.stringify({ BPM, BEAT, DUR, SCENES, LINES, words: WORDS }, null, 1));
  console.table(SCENES);
}
