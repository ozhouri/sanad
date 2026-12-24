/**
 * Proves each record against the page it claims to come from.
 *
 * A record is only trusted when its quote appears in the page text. When the
 * quote is not an exact substring — a reflowed PDF, a different apostrophe, an
 * Arabic ligature — the embedding shortlist plus the reranker decide whether it
 * is the same sentence. Anything that cannot be proven is marked unverified
 * rather than quietly kept.
 */
import { cosine, embed, rerank } from '../nebius.js';

const normalise = (s) =>
  s
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

export async function groundRecords(records, pages) {
  const byPage = new Map(pages.map((p) => [p.page, p.text || '']));
  const results = [];

  for (const record of records) {
    const pageText = byPage.get(record.page) ?? '';
    const quote = normalise(record.quote || '');
    if (quote && normalise(pageText).includes(quote)) {
      results.push({ ...record, verified: true, method: 'exact', score: 1 });
      continue;
    }
    results.push({ ...record, verified: false, method: 'none', score: 0, pageText });
  }

  const unresolved = results.filter((r) => !r.verified && r.quote);
  if (unresolved.length === 0) return results;

  // Split every page into sentences once, then match the unresolved quotes.
  const sentences = [];
  for (const page of pages) {
    for (const sentence of (page.text || '').split(/(?<=[.!?])\s+/)) {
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
    const scored = sentences
      .map((s, j) => ({ ...s, sim: cosine(quoteVectors[i], sentenceVectors[j]) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 5);

    let best = { score: 0, sentence: null };
    try {
      const ranked = await rerank(target.quote, scored.map((s) => s.text), 1);
      if (ranked.length > 0) {
        const candidate = scored[ranked[0].index];
        best = { score: ranked[0].score, sentence: candidate };
      }
    } catch {
      // Reranking is a second opinion, not the only one: fall back to the
      // embedding score rather than failing the whole document.
      if (scored[0]) best = { score: scored[0].sim, sentence: scored[0] };
    }

    const threshold = best.sentence && best.sentence.page === target.page ? 0.35 : 0.55;
    if (best.sentence && best.score >= threshold) {
      results[results.indexOf(target)] = {
        ...target,
        verified: true,
        method: 'embedding+rerank',
        score: best.score,
        quote: best.sentence.text,
      };
    }
  }
  return results.map(({ pageText, ...rest }) => rest);
}
