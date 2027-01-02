/**
 * The only file that talks to Nebius Token Factory.
 *
 * Token Factory speaks the OpenAI API, so this is deliberately thin: one place
 * for the base URL, the key, retries and the shape of a chat call.
 */
import { CONFIG, requireKey } from './config.js';

// Record and replay. With SANAD_RECORD_DIR set, every response is written to
// disk in call order; with SANAD_MOCK_DIR set, responses are read back in the
// same order and no network call is made. That is how the flow can be shown and
// regression-tested without spending a credit or depending on a live model.
let callIndex = 0;

// Token accounting, so a run can say what it cost instead of guessing.
const usage = { prompt: 0, completion: 0, embedding: 0, calls: 0 };

export function resetUsage() {
  usage.prompt = 0;
  usage.completion = 0;
  usage.embedding = 0;
  usage.calls = 0;
}

export function getUsage() {
  return { ...usage };
}

async function replay() {
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const file = join(CONFIG.mockDir, `${String(callIndex).padStart(3, '0')}.json`);
  const raw = await readFile(file, 'utf8');
  callIndex += 1;
  return JSON.parse(raw);
}

async function record(result) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  await mkdir(CONFIG.recordDir, { recursive: true });
  const file = join(CONFIG.recordDir, `${String(callIndex).padStart(3, '0')}.json`);
  await writeFile(file, JSON.stringify(result, null, 1));
  callIndex += 1;
}

async function post(path, body, { retries = 2 } = {}) {
  if (CONFIG.mockDir) return replay();
  requireKey();
  const url = CONFIG.baseUrl.replace(/\/$/, '') + path;
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      if (CONFIG.recordDir) await record(json);
      return json;
    }
    const text = await res.text();
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= retries) {
      throw new Error(`Token Factory ${path} failed (${res.status}): ${text.slice(0, 400)}`);
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
}

/** Chat completion with an optional JSON schema enforced by the server. */
export async function chat({ model, messages, schema, temperature = 0, maxTokens = 2000 }) {
  const body = { model, messages, temperature, max_tokens: maxTokens };
  if (schema) body.response_format = { type: 'json_schema', json_schema: schema };
  const out = await post('/chat/completions', body);
  const content = out?.choices?.[0]?.message?.content ?? '';
  usage.calls += 1;
  usage.prompt += out?.usage?.prompt_tokens ?? 0;
  usage.completion += out?.usage?.completion_tokens ?? 0;
  return { content, usage: out?.usage ?? null };
}

/**
 * A model that runs out of output tokens leaves the JSON cut in half. Rather
 * than lose the whole chunk, close the structure at the last record that did
 * arrive: a document that yields forty records instead of forty-two is worth
 * more than one that yields none.
 */
function salvageJson(raw) {
  for (let cut = raw.length - 1; cut > 0; cut = raw.lastIndexOf('}', cut - 1)) {
    const head = raw.slice(0, cut + 1);
    for (const suffix of [']}', '}]}', ']}}', '}']) {
      try {
        return JSON.parse(head + suffix);
      } catch {}
    }
    if (cut < raw.length * 0.2) break;
  }
  return null;
}

/** Chat completion that must parse as JSON, with one repair attempt. */
export async function chatJson({ model, messages, schema, maxTokens }) {
  const first = await chat({ model, messages, schema, maxTokens });
  try {
    return { data: JSON.parse(first.content), usage: first.usage };
  } catch {
    const salvaged = salvageJson(first.content);
    if (salvaged) return { data: salvaged, usage: first.usage, salvaged: true };
    // A long document can fill the output limit and cut the JSON in half, so the
    // repair attempt gets more room rather than the same room again.
    const bigger = Math.min(maxTokens * 2, 8000);
    const repair = await chat({
      model,
      maxTokens: bigger,
      messages: [
        ...messages,
        { role: 'assistant', content: first.content },
        { role: 'user', content: 'That was not valid JSON. Return only the JSON object, nothing else.' },
      ],
      schema,
    });
    try {
      return { data: JSON.parse(repair.content), usage: repair.usage };
    } catch {
      const recovered = salvageJson(repair.content);
      if (recovered) return { data: recovered, usage: repair.usage, salvaged: true };
      throw new Error('The model returned JSON that could not be parsed even after a repair attempt.');
    }
  }
}

/** One vector per input string. */
export async function embed(inputs) {
  const out = await post('/embeddings', { model: CONFIG.models.embed, input: inputs });
  usage.calls += 1;
  usage.embedding += out?.usage?.total_tokens ?? 0;
  return (out.data || []).map((d) => d.embedding);
}

/** Cosine similarity, used to shortlist candidates before the model check. */
export function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
