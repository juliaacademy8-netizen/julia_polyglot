/* Lesson videos: YouTube stays as it was, Bunny Stream links are signed (npm test) */
'use strict';
const assert = require('assert'), crypto = require('crypto');
const V = require('../shared/video.js'), { videoSigner } = require('../server/video.js');
const G = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

assert.deepEqual(V.parse('https://youtu.be/dQw4w9WgXcQ'), { kind: 'youtube', id: 'dQw4w9WgXcQ' });
assert.deepEqual(V.parse('dQw4w9WgXcQ'), { kind: 'youtube', id: 'dQw4w9WgXcQ' });
assert.deepEqual(V.parse('bunny:' + G), { kind: 'bunny', lib: '', guid: G });
assert.deepEqual(V.parse(G.toUpperCase()), { kind: 'bunny', lib: '', guid: G });
assert.deepEqual(V.parse('https://iframe.mediadelivery.net/embed/12345/' + G + '?autoplay=true'), { kind: 'bunny', lib: '12345', guid: G });
assert.deepEqual(V.parse('https://player.mediadelivery.net/play/12345/' + G), { kind: 'bunny', lib: '12345', guid: G });
assert.equal(V.parse('https://player.mediadelivery.net/embed/12345/nope'), null);
assert.equal(V.parse(''), null);

const now = Date.parse('2027-01-10T05:00:00Z'), exp = Math.floor(now / 1000) + 3600;
const signed = videoSigner({ BUNNY_LIBRARY_ID: '777', BUNNY_TOKEN_KEY: 'secret', BUNNY_TOKEN_TTL: '3600' });
assert.equal(signed('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ'); // YouTube: the id, as before
const tok = crypto.createHash('sha256').update('secret' + G + exp).digest('hex');
assert.equal(signed('bunny:' + G, now), 'https://player.mediadelivery.net/embed/777/' + G + '?token=' + tok + '&expires=' + exp);
assert(V.isPlayerUrl(signed(G, now)));
assert.equal(videoSigner({ BUNNY_LIBRARY_ID: '777' })(G), 'https://player.mediadelivery.net/embed/777/' + G); // token auth off
assert.equal(videoSigner({})(G), ''); // no library id: nothing to play
assert(videoSigner({ BUNNY_TOKEN_KEY: 'k' })('https://player.mediadelivery.net/embed/42/' + G).startsWith('https://player.mediadelivery.net/embed/42/' + G + '?token='));
console.log('ok video: YouTube + Bunny Stream signing');
