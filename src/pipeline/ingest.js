/**
 * Turns a PDF into pages: the text where the PDF has it, an image where it
 * does not. Scanned paper is the normal case for the people this is for, so the
 * image path is not an afterthought.
 */
import { readFile } from 'node:fs/promises';

export async function readPdf(path) {
  const data = new Uint8Array(await readFile(path));
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = content.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
    // A page with fewer than this many characters is treated as an image and
    // sent to the vision model instead.
    pages.push({ page: n, text: text.length >= 120 ? text : '', needsVision: text.length < 120 });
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
