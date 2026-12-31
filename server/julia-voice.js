/* Mrs Julia AI speaks with Julia's own cloned voice (ElevenLabs). Off until both keys are on the server:
 * ELEVENLABS_API_KEY and JULIA_VOICE_ID. Without them the phone's own voice reads the answer.
 * About $0.05 per 1,000 characters with the Flash model; answers are cut to 300 characters. */
'use strict';
function makeJuliaVoice(env, get) {
  const key = env.ELEVENLABS_API_KEY, voice = env.JULIA_VOICE_ID, model = env.JULIA_VOICE_MODEL || 'eleven_flash_v2_5', base = env.ELEVENLABS_API_BASE || 'https://api.elevenlabs.io';
  const enabled = !!(key && /^[\w-]{6,60}$/.test(voice || ''));
  return {
    enabled,
    async speak(text) {
      if (!enabled) return null;
      const r = await (get || fetch)(base + '/v1/text-to-speech/' + voice + '?output_format=mp3_44100_64', { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': key }, body: JSON.stringify({ text, model_id: model }), signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('ElevenLabs ' + r.status + ': ' + (await r.text()).slice(0, 200));
      return Buffer.from(await r.arrayBuffer()).toString('base64');
    }
  };
}
module.exports = { makeJuliaVoice };
