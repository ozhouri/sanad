/**
 * Page text in, records out.
 *
 * Two model roles here: vision for pages that are images, then the extraction
 * model with a strict schema. Nothing downstream ever sees free prose.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CONFIG } from '../config.js';
import { chat, chatJson } from '../nebius.js';
import { EXTRACTION_SCHEMA } from './schema.js';

const VISION_PROMPT = [
  'You are reading one page of a business document.',
  'Transcribe the page exactly, in its original language, keeping every number,',
  'date, amount, duration and clause reference. Do not summarise. Do not explain.',
  'If the page is blank or unreadable, reply with the single word: UNREADABLE',
].join(' ');

const EXTRACT_PROMPT = [
  'You extract the facts a business owner must act on from a business document.',
  'Each fact becomes one record. Choose the type by what the fact is about:',
  '- payment: money owed, an invoice, an amount to pay, payment terms, interest on late payment.',
  '- delivery: goods or services to be delivered, with a delivery window.',
  '- deadline: a date or a number of days by which something must be done, when it is not about a delivery, a payment, a notice or a renewal.',
  '- notice: a notice or cancellation window (how many days before a date one must write).',
  '- renewal: a contract term, its duration, or its automatic renewal.',
  '- penalty: a penalty, a fine, or a percentage charged for late performance.',
  '- obligation: anything else one party must do.',
  'Rules:',
  '- One record per distinct fact. A clause that states both a duration and a notice window is two records: a renewal and a notice.',
  '- `quote` must be copied verbatim from the page text, in the original language, and be the sentence that proves the record.',
  '- `dueOn` is an ISO date only when the document states that calendar date in words. If the document only states a number of days, leave `dueOn` null and put the number in `windowDays`; do not do the arithmetic yourself.',
  '- `windowDays` is the number of days in a delivery, payment or notice window when the document states a duration; otherwise null.',
  '- `amount` is a money figure only: a sum of money the record is about, as a number, without a currency symbol. A count of goods, palettes, months or days is not an amount. For a percentage use the rate as a decimal (0.5 percent is 0.005).',
  '- When the document states the sum at stake (an order total, an amount claimed, a rent), record it as its own payment record with that amount, quoting the sentence that states it, even when another record quotes the same sentence.',
  '- Never invent an amount, a date or a party. If the document does not say it, use null.',
  '- `page` is the page number the quote came from.',
  'Return only the JSON object.',
].join('\n');

/** Reads a page that has no text layer. */
export async function readImagePage(dataUrl) {
  const { content } = await chat({
    model: CONFIG.models.vision,
    maxTokens: 3000,
    messages: [
      { role: 'system', content: VISION_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Transcribe this page.' },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
  });
  return content.trim();
}

// A document long enough to blow the output limit is read in chunks of pages.
// The model is asked for records, not for a summary, so the chunks do not need
// to overlap: a clause lives on a page, and the page number travels with it.
const CHUNK_CHARS = 6000;
const CONCURRENCY = 12;

function chunkPages(pages) {
  const chunks = [];
  let current = [];
  let size = 0;
  for (const page of pages) {
    const length = (page.text || '').length;
    if (size + length > CHUNK_CHARS && current.length > 0) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(page);
    size += length;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

// A hundred pages is a dozen or more calls, and a run that dies in the middle
// should not pay for the same pages twice. With SANAD_CACHE_DIR set, each chunk
// result is kept on disk and reused on the next run.
const CACHE_DIR = process.env.SANAD_CACHE_DIR || '';

async function chunkOnce(cacheKey, run) {
  if (!CACHE_DIR) return run();
  const file = join(CACHE_DIR, `${cacheKey}.json`);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {}
  const value = await run();
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(file, JSON.stringify(value));
  return value;
}

const recordKey = (r) => `${r.type}|${r.page}|${(r.quote || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120)}`;

/** Turns the pages of one document into records. */
export async function extractRecords(pages) {
  const chunks = chunkPages(pages);
  const records = [];
  const seen = new Set();
  let document = null;
  let usage = null;

  // Chunks are independent, so they run a few at a time rather than one after
  // another: a hundred pages is a dozen calls, and waiting for each in turn is
  // most of the wall-clock time.
  const results = new Array(chunks.length);
  let next = 0;
  async function worker() {
    while (next < chunks.length) {
      const index = next;
      next += 1;
      const chunk = chunks[index];
      const pageBlocks = chunk
        .map((p) => `--- PAGE ${p.page} ---\n${p.text || '[no text layer]'}`)
        .join('\n\n');
      const key = createHash('sha1').update(EXTRACT_PROMPT).update(pageBlocks).digest('hex').slice(0, 16);
      results[index] = await chunkOnce(key, () => chatJson({
        model: CONFIG.models.extract,
        maxTokens: 6000,
        schema: EXTRACTION_SCHEMA,
        messages: [
          { role: 'system', content: EXTRACT_PROMPT },
          { role: 'user', content: pageBlocks },
        ],
      }));
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, worker));

  for (const result of results) {
    if (!document) document = result.data.document;
    usage = result.usage;
    for (const record of result.data.records || []) {
      const key = recordKey(record);
      if (seen.has(key)) continue;
      seen.add(key);
      records.push(record);
    }
  }

  return { document, records, usage, chunks: chunks.length };
}
