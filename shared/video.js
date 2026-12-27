/* Lesson videos: YouTube or Bunny Stream.
 * In a lesson's `video` field write one of:
 *   - a YouTube link or its 11-letter id ('https://youtu.be/XXXX', 'XXXXXXXXXXX')
 *   - a Bunny Stream video: its Video ID (GUID), 'bunny:GUID', or the embed link
 *     'https://player.mediadelivery.net/embed/LIBRARY_ID/GUID' (copy it from Bunny → Stream → video → Embed).
 * Bunny videos play only on Julia's site: the server signs a short-lived link (server/video.js),
 * using BUNNY_LIBRARY_ID and BUNNY_TOKEN_KEY from Render's environment variables. */
(function (root) {
  'use strict';
  const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const bunny = (lib, guid) => GUID.test(guid) ? { kind: 'bunny', lib: lib || '', guid: guid.toLowerCase() } : null;
  function parse(v) {
    v = String(v == null ? '' : v).trim(); if (!v) return null;
    let m = /^bunny:(?:(\d+)\/)?([0-9a-f-]{36})$/i.exec(v); if (m) return bunny(m[1], m[2]);
    m = /^https:\/\/(?:player|iframe)\.mediadelivery\.net\/(?:embed|play)\/(\d+)\/([0-9a-f-]{36})(?:[/?#].*)?$/i.exec(v); if (m) return bunny(m[1], m[2]);
    if (GUID.test(v)) return bunny('', v);
    if (/mediadelivery\.net/i.test(v)) return null;
    m = /^[\w-]{11}$/.test(v) ? [v, v] : /(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/.exec(v);
    return m ? { kind: 'youtube', id: m[1] } : null;
  }
  // A link the server signed for the browser (only Bunny's player host is accepted).
  const isPlayerUrl = (u) => /^https:\/\/player\.mediadelivery\.net\/embed\/\d+\/[0-9a-f-]{36}(\?[\w=&.%-]*)?$/i.test(String(u || ''));
  const withParams = (u, q) => u + (u.indexOf('?') < 0 ? '?' : '&') + q;
  const api = { parse, isPlayerUrl, withParams };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LessonVideo = api;
})(typeof window !== 'undefined' ? window : globalThis);
