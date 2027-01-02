/**
 * Page text in, records out.
 *
 * Two model roles here: vision for pages that are images, then the extraction
 * model with a strict schema. Nothing downstream ever sees free prose.
 */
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

/** Turns the pages of one document into records. */
export async function extractRecords(pages) {
  const pageBlocks = pages
    .map((p) => `--- PAGE ${p.page} ---\n${p.text || '[no text layer]'}`)
    .join('\n\n');

  const { data, usage } = await chatJson({
    model: CONFIG.models.extract,
    maxTokens: 4000,
    schema: EXTRACTION_SCHEMA,
    messages: [
      { role: 'system', content: EXTRACT_PROMPT },
      { role: 'user', content: pageBlocks },
    ],
  });
  return { ...data, usage };
}
