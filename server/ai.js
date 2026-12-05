/* Claude API wrapper used by the shared core (ctx.ai). */
'use strict';
const Anthropic = require('@anthropic-ai/sdk');

const MODEL = process.env.AI_MODEL || 'claude-opus-5-5';

function parseJson(text) {
  const t = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch (e) { /* fall through */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('The AI answer was not valid JSON. Please try again.');
}

function makeAi() {
  const enabled = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const client = enabled ? new Anthropic() : null;
  async function ai(system, prompt, opts) {
    opts = opts || {};
    if (!client) { const e = new Error('AI is not switched on yet. Add an ANTHROPIC_API_KEY on the server.'); e.code = 'ai_off'; throw e; }
    // Streaming keeps long generations (a full week of materials) under HTTP time limits.
    // Server-side fallback: if a request is declined by a safety filter, the API retries it on a fallback model.
    const stream = client.beta.messages.stream({
      model: MODEL,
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
  }
  ai.enabled = enabled;
  return ai;
}

module.exports = { makeAi, parseJson };
