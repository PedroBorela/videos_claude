// O que muda de um sistema operacional para outro: achar o navegador e abrir coisas no programa padrão.
import path from 'node:path';

// onde costumam morar os navegadores que aceitam --app
export function navegadores(plataforma = process.platform, env = process.env) {
  if (plataforma === 'win32') {
    const bases = [env.LOCALAPPDATA, env.PROGRAMFILES, env['PROGRAMFILES(X86)']].filter(Boolean);
    return bases.flatMap((b) => [path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), path.join(b, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')]);
  }
  if (plataforma === 'darwin') return ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`);
  const nomes = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  return (env.PATH || '').split(':').filter(Boolean).flatMap((d) => nomes.map((n) => path.join(d, n)));
}

// comando do sistema para abrir um arquivo, pasta ou endereço no programa padrão
export function comandoAbrir(alvo, plataforma = process.platform) {
  if (plataforma === 'win32') return ['cmd', ['/c', 'start', '', alvo]];
  if (plataforma === 'darwin') return ['open', [alvo]];
  return ['xdg-open', [alvo]];
}
