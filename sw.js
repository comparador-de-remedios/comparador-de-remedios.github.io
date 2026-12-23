// Guarda as páginas do site para o atalho abrir na hora, mesmo sem internet.
// Pelo atalho: mostra a guardada e atualiza por trás. No resto: internet primeiro.
const CAIXA = "site-1";
const ARQUIVOS = ["./", "site.css", "site.js", "privacidade.html", "manifest.webmanifest", "icones/icone.svg"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CAIXA).then((c) => c.addAll(ARQUIVOS))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CAIXA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const chave = url.origin + url.pathname;
  const daRede = fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(CAIXA)).put(chave, r.clone()); return r; });
  const guardada = () => caches.match(chave);
  if (url.searchParams.has("atalho")) {
    e.waitUntil(daRede.catch(() => {}));
    e.respondWith(guardada().then((g) => g || daRede));
  } else e.respondWith(daRede.catch(async (erro) => { const g = await guardada(); if (g) return g; throw erro; }));
});
