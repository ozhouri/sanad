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
  'You extract obligations from business documents into records.',
  'Rules:',
  '- One record per distinct obligation, deadline, payment, penalty, renewal or notice window.',
  '- `quote` must be copied verbatim from the page text, in the original language, and be the sentence that proves the record.',
  '- `dueOn` is an ISO date only when the document states it or it follows from a stated date; otherwise null.',
  '- `windowDays` is the number of days in a notice or payment window when the document states a duration; otherwise null.',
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
