// Rodar no navegador (javascript_tool) com a página do reel aberta, sem login.
// Fecha o modal de cadastro, dá play mudo para o player carregar os segmentos DASH e devolve:
//   cap: legenda do post (og:description), a: URL do áudio (HE-AAC), v: URL do vídeo de maior bitrate.
// As URLs saem sem bytestart/byteend, então baixam o arquivo inteiro. Elas expiram em alguns dias.
// Depois: bash acervo/tools/fetch_reel.sh <pasta> '<a>' '<v>'
await new Promise(r => setTimeout(r, 2500));
const btn = [...document.querySelectorAll('[role=dialog] [aria-label]')].find(e => /fechar|close/i.test(e.getAttribute('aria-label')));
if (btn) (btn.closest('[role=button],button') || btn).click();
await new Promise(r => setTimeout(r, 800));
let v = document.querySelector('video');
if (!v) { document.querySelector('main')?.click(); await new Promise(r => setTimeout(r, 1500)); v = document.querySelector('video'); }
if (v) { v.muted = true; try { await v.play() } catch (e) {} }
await new Promise(r => setTimeout(r, 3500));
const dec = n => { try { return atob(decodeURIComponent(new URL(n).searchParams.get('efg'))) } catch (e) { return '' } };
const clean = n => { const x = new URL(n); x.searchParams.delete('bytestart'); x.searchParams.delete('byteend'); return x.toString() };
const u = [...new Set(performance.getEntriesByType('resource').map(e => e.name).filter(n => /\.mp4/.test(n)).map(clean))];
const a = u.find(n => dec(n).includes('audio')) || '-';
const vs = u.filter(n => !dec(n).includes('audio')).sort((p, q) => (+(dec(q).match(/bitrate":(\d+)/) || [0, 0])[1]) - (+(dec(p).match(/bitrate":(\d+)/) || [0, 0])[1]));
JSON.stringify({ cap: (document.querySelector('meta[property="og:description"]') || {}).content, a, v: vs[0] })
