/* Julia Polyglot service worker: makes the site installable as an app (phone + computer)
 * and shows a friendly page when there is no internet.
 * Our own pages and scripts: always the newest from the network, cached copy only when offline.
 * Libraries, icons and fonts: from the cache (they rarely change), so the app opens faster.
 * API calls, uploaded files and QR pages are never cached. */
'use strict';
const VERSION = 'jp-v5'; // v5: front page, sign-up and login in the new look
const SHELL = VERSION + '-shell';
const LIBS = VERSION + '-libs';
const PRECACHE = ['/offline.html', '/icons/icon-192.png', '/icons/favicon-32.png', '/logo.svg', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function isLib(url) {
  return url.pathname.startsWith('/vendor/') || url.pathname.startsWith('/icons/') || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !isLib(url)) return;
  if (same && /^\/(api|files|qr|speaking)(\/|$)/.test(url.pathname)) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }
  if (isLib(url)) {
    e.respondWith(caches.open(LIBS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }))));
    return;
  }
  if (/\.(js|css|svg|png|webmanifest)$/.test(url.pathname)) {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); } return res; }).catch(() => caches.match(req)));
  }
});
