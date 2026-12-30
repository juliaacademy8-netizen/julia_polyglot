/* AI wrapper used by the shared core (ctx.ai).
 * Two providers:
 *  - GROQ_API_KEY      → Groq free tier (no card, no charges; daily limits only). Used first if set.
 *  - ANTHROPIC_API_KEY → Anthropic Claude API (paid).
 */
'use strict';

const CLAUDE_MODEL = process.env.AI_MODEL || 'claude-opus-5-5';
// Groq models have separate daily limits, so if one is used up the next one is tried.
const GROQ_MODELS = (process.env.GROQ_MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b')
  .split(',').map(s => s.trim()).filter(Boolean);
const GROQ_MAX_TOKENS = 7000; // free tier allows ~8K tokens per minute per model

function parseJson(text) {
  const t = String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch (e) { /* fall through */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('The AI answer was not valid JSON. Please try again.');
}

function makeGroq() {
  const key = process.env.GROQ_API_KEY;
  return async function groq(system, prompt, opts) {
    const sys = opts.json ? system + '\n\nAnswer with one valid JSON object only, no other text.' : system;
    const messages = [{ role: 'system', content: sys }].concat(
      Array.isArray(prompt) ? prompt : [{ role: 'user', content: String(prompt) }]);
    let lastErr = null;
    for (const model of GROQ_MODELS) {
      const body = {
        model, messages, temperature: 0.4,
        max_completion_tokens: Math.min(opts.maxTokens || 4000, GROQ_MAX_TOKENS)
      };
      if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
      if (opts.json) body.response_format = { type: 'json_object' };
      let r;
      try {
        r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify(body)
        });
      } catch (e) { lastErr = e; continue; }
      if (r.status === 429 || r.status === 413 || r.status >= 500 || r.status === 404 || r.status === 400) {
        lastErr = new Error('Groq ' + r.status + ': ' + (await r.text()).slice(0, 300));
        continue; // try the next free model
      }
      if (!r.ok) throw new Error('AI error (' + r.status + '). ' + (await r.text()).slice(0, 300));
      const data = await r.json();
      const text = ((data.choices || [])[0] || {}).message ? data.choices[0].message.content || '' : '';
      try { return opts.json ? parseJson(text) : text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim(); }
      catch (e) { lastErr = e; continue; }
    }
    console.error('Groq failed on all models:', lastErr && lastErr.message);
    const e = new Error('The free AI limit for today is used up or the AI is busy. Please try again later (the limit resets every day).');
    e.code = 'ai_busy';
    throw e;
  };
}

function makeClaude() {
  const Anthropic = require('@anthropic-ai/sdk');
  const client = new Anthropic();
  return async function claude(system, prompt, opts) {
    // Streaming keeps long generations (a full week of materials) under HTTP time limits.
    const stream = client.beta.messages.stream({
      model: CLAUDE_MODEL,
      max_tokens: opts.maxTokens || 8000,
      thinking: { type: 'adaptive' },
      output_config: { effort: opts.effort || 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: [{ role: 'user', content: prompt }]
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new Error('The AI declined this request. Please rephrase it.');
    const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return opts.json ? parseJson(text) : text;
  };
}

function makeAi() {
  const provider = process.env.GROQ_API_KEY ? 'groq'
    : (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) ? 'claude' : null;
  const impl = provider === 'groq' ? makeGroq() : provider === 'claude' ? makeClaude() : null;
  async function ai(system, prompt, opts) {
    if (!impl) { const e = new Error('AI is not switched on yet. Add a free GROQ_API_KEY on the server.'); e.code = 'ai_off'; throw e; }
    return impl(system, prompt, opts || {});
  }
  ai.enabled = !!provider;
  ai.provider = provider;
  return ai;
}


/* Speech to text with Groq Whisper (free tier). Works for any browser/phone recording. */
/* language: 'en' by default (speaking tasks); pass 'auto' to let Whisper detect it (Instagram voice messages). */
async function transcribe(buffer, filename, mime, language) {
  const key = process.env.GROQ_API_KEY;
  if (!key || !buffer || !buffer.length) return null;
  const models = (process.env.GROQ_STT_MODELS || 'whisper-large-v3-turbo,whisper-large-v3').split(',').map(x => x.trim()).filter(Boolean);
  for (const model of models) {
    const fd = new FormData();
    fd.append('file', new Blob([buffer], { type: mime || 'audio/webm' }), filename || 'speaking.webm');
    fd.append('model', model);
    if (language !== 'auto') fd.append('language', language || 'en');
    fd.append('temperature', '0');
    fd.append('response_format', 'json');
    try {
      const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
      if (!r.ok) { console.error('Groq STT ' + model + ' ' + r.status + ': ' + (await r.text()).slice(0, 200)); continue; }
      const d = await r.json();
      return String(d.text || '').trim();
    } catch (e) { console.error('Groq STT error:', e.message); }
  }
  return null;
}

module.exports = { makeAi, parseJson, transcribe };
