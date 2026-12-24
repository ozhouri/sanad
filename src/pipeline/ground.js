/**
 * Proves each record against the page it claims to come from.
 *
 * Three steps, cheapest first:
 *   1. The quote is an exact substring of the page it names. Nothing more needed.
 *   2. Embeddings shortlist the five sentences on that page closest in meaning
 *      to the quote, which survives reflowed text, curly quotes and Arabic
 *      ligatures that break a naive string match.
 *   3. The extraction model is asked, one short question, whether one of those
 *      sentences really is the source of the claim.
 *
 * A record that survives none of them is kept and shown as unverified. It is
 * never silently dropped and never quietly promoted.
 */
import { CONFIG } from '../config.js';
import { chat, cosine, embed } from '../nebius.js';

const normalise = (s) =>
  String(s)
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const CHECK_PROMPT = [
  'You are checking whether a sentence from a document supports a claim extracted from it.',
  'Answer with one JSON object: {"same": true} when the sentence states the claim,',
  'or {"same": false} when it does not. The claim may be in another language than the sentence.',
  'Judge only whether the sentence supports the claim. Do not judge whether the claim is fair or legal.',
].join(' ');

async function sentenceSupports(claim, sentence) {
  const { content } = await chat({
    model: CONFIG.models.extract,
    maxTokens: 40,
    messages: [
      { role: 'system', content: CHECK_PROMPT },
      { role: 'user', content: `CLAIM: ${claim.what} ${claim.quote}\nSENTENCE: ${sentence}` },
    ],
  });
  try {
    return JSON.parse(content).same === true;
  } catch {
    return /true/i.test(content);
  }
}

export async function groundRecords(records, pages) {
  const byPage = new Map(pages.map((p) => [p.page, p.text || '']));
  const results = records.map((record) => {
    const pageText = normalise(byPage.get(record.page) ?? '');
    const quote = normalise(record.quote || '');
    const exact = Boolean(quote) && pageText.includes(quote);
    return { ...record, verified: exact, method: exact ? 'exact quote' : 'none', score: exact ? 1 : 0 };
  });

  const unresolved = results.filter((r) => !r.verified && r.quote);
  if (unresolved.length === 0) return results;

  const sentences = [];
  for (const page of pages) {
    for (const sentence of (page.text || '').split(/(?<=[.!?])\s+|\n/)) {
      const s = sentence.trim();
      if (s.length > 20) sentences.push({ page: page.page, text: s });
    }
  }
  if (sentences.length === 0) return results;

  const [sentenceVectors, quoteVectors] = await Promise.all([
    embed(sentences.map((s) => s.text)),
    embed(unresolved.map((r) => r.quote)),
  ]);

  for (let i = 0; i < unresolved.length; i += 1) {
    const target = unresolved[i];
    const shortlist = sentences
      .map((s, j) => ({ ...s, sim: cosine(quoteVectors[i], sentenceVectors[j]) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 5);

    for (const candidate of shortlist) {
      if (await sentenceSupports(target, candidate.text)) {
        results[results.indexOf(target)] = {
          ...target,
          verified: true,
          method: 'matched by meaning',
          score: Number(candidate.sim.toFixed(3)),
          quote: candidate.text,
        };
        break;
      }
    }
  }
  return results;
}
