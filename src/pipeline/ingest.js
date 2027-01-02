/**
 * Turns a PDF into pages: the text where the PDF has it, an image where it
 * does not. Scanned paper is the normal case for the people this is for, so the
 * image path is not an afterthought.
 */
import { readFile } from 'node:fs/promises';

// Arabic and Hebrew pages come out of a PDF text layer in visual order: the
// words of a line are reversed, and so are the letters inside each word. The
// text is there but it cannot be read or quoted, so an RTL page is treated like
// a scan and read by the vision model instead, which returns logical order.
const RTL_CHARS = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function isRtlDominant(text) {
  const letters = text.replace(/[^\p{L}]/gu, '');
  if (letters.length === 0) return false;
  const rtl = (letters.match(new RegExp(RTL_CHARS, 'g')) || []).length;
  return rtl / letters.length > 0.5;
}

export async function readPdf(path) {
  const data = new Uint8Array(await readFile(path));
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = content.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
    // A page with fewer than this many characters, or one whose text layer is
    // right-to-left, is treated as an image and sent to the vision model.
    const usable = text.length >= 120 && !isRtlDominant(text);
    pages.push({
      page: n,
      text: usable ? text : '',
      needsVision: !usable,
      reason: usable ? 'text layer' : text.length < 120 ? 'no text layer' : 'rtl text layer',
    });
  }
  await doc.destroy();
  return pages;
}

/** Renders one page to a PNG data URL for the vision model. */
export async function renderPagePng(path, pageNumber, scale = 2) {
  const data = new Uint8Array(await readFile(path));
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const { createCanvas } = await import('@napi-rs/canvas');
  const canvas = createCanvas(viewport.width, viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const png = canvas.toBuffer('image/png');
  await doc.destroy();
  return `data:image/png;base64,${png.toString('base64')}`;
}
