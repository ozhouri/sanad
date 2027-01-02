/**
 * One document, start to finish.
 *
 * Kept separate from the server so the same pipeline can be run from a script,
 * from the evaluation set, or over a directory of documents in CI.
 */
import { getUsage, resetUsage } from '../nebius.js';
import { readPdf, renderPagePng } from './ingest.js';
import { extractRecords, readImagePage } from './extract.js';
import { groundRecords } from './ground.js';
import { calendarFile, darijaSummary, replyDraft } from './render.js';

export async function runDocument(path, { withSummary = true } = {}) {
  const started = Date.now();
  resetUsage();
  const pages = await readPdf(path);

  // Pages with no text layer are read by the vision model first, so the
  // extraction step always sees text.
  for (const page of pages) {
    if (page.needsVision) {
      try {
        const dataUrl = await renderPagePng(path, page.page);
        page.text = await readImagePage(dataUrl);
        page.readBy = 'vision';
      } catch (error) {
        page.text = '';
        page.readBy = 'failed';
        page.error = error.message;
      }
    } else {
      page.readBy = 'text';
    }
  }

  const extraction = await extractRecords(pages);
  const records = await groundRecords(extraction.records || [], pages);
  const summary = withSummary ? await darijaSummary(extraction.document || {}, records) : '';
  const reply = withSummary ? await replyDraft(extraction.document || {}, records) : '';

  return {
    document: extraction.document || {},
    pages: pages.map((p) => ({ page: p.page, readBy: p.readBy, reason: p.reason, chars: (p.text || '').length, error: p.error })),
    records,
    summary,
    reply,
    calendar: calendarFile(extraction.document || {}, records),
    stats: {
      pages: pages.length,
      records: records.length,
      verified: records.filter((r) => r.verified).length,
      unverified: records.filter((r) => !r.verified).length,
      seconds: Math.round((Date.now() - started) / 1000),
      usage: getUsage(),
    },
  };
}
