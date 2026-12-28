/* Signs Bunny Stream embed links so lesson videos play only through Julia's site.
 * Render → Environment: BUNNY_LIBRARY_ID (Stream library id), BUNNY_TOKEN_KEY (library → Security →
 * "Token authentication" key; keep it secret, never in the repo), BUNNY_TOKEN_TTL (seconds, default 4 hours).
 * Bunny's rule: token = SHA256_HEX(key + videoId + expires), expires = unix seconds. */
'use strict';
const crypto = require('crypto');
const LessonVideo = require('../shared/video.js');

function videoSigner(env = process.env) {
  const lib = String(env.BUNNY_LIBRARY_ID || '').trim(), key = String(env.BUNNY_TOKEN_KEY || '').trim();
  const ttl = Number(env.BUNNY_TOKEN_TTL) > 60 ? Math.floor(Number(env.BUNNY_TOKEN_TTL)) : 4 * 3600;
  // value from a lesson → what the browser gets: a YouTube id, a signed Bunny player link, or '' when it can't play.
  return function videoUrl(value, nowMs = Date.now()) {
    const p = LessonVideo.parse(value); if (!p) return '';
    if (p.kind === 'youtube') return p.id;
    const l = p.lib || lib; if (!l) return '';
    const u = 'https://player.mediadelivery.net/embed/' + l + '/' + p.guid;
    if (!key) return u; // token authentication is off in Bunny: the allowed-domain rule still protects the video
    const expires = Math.floor(nowMs / 1000) + ttl;
    return u + '?token=' + crypto.createHash('sha256').update(key + p.guid + expires).digest('hex') + '&expires=' + expires;
  };
}

module.exports = { videoSigner };
