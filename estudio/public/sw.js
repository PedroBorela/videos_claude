// Service worker mínimo: só existe para o Estúdio ser instalável como aplicativo.
// Nada é guardado em cache: os dados vêm sempre do servidor local.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
