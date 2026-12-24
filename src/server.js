/**
 * A local web app. No framework, no build step: the interface is one HTML file
 * and this is the only route it needs.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from './config.js';
import { runDocument } from './pipeline/run.js';

const here = dirname(fileURLToPath(import.meta.url));

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/?'))) {
      const html = await readFile(join(here, 'ui/index.html'), 'utf8');
      return send(res, 200, html, 'text/html; charset=utf-8');
    }

    if (req.method === 'POST' && req.url === '/api/run') {
      const pdf = await readBody(req);
      if (pdf.length === 0) return send(res, 400, { error: 'Empty upload.' });
      const dir = await mkdtemp(join(tmpdir(), 'sanad-'));
      const path = join(dir, 'document.pdf');
      await writeFile(path, pdf);
      const result = await runDocument(path);
      return send(res, 200, result);
    }

    if (req.method === 'GET' && req.url === '/api/health') {
      return send(res, 200, {
        ok: true,
        keyPresent: Boolean(CONFIG.apiKey),
        models: CONFIG.models,
      });
    }

    return send(res, 404, { error: 'Not found.' });
  } catch (error) {
    return send(res, 500, { error: error.message });
  }
});

server.listen(CONFIG.port, () => {
  console.log(`Sanad on http://localhost:${CONFIG.port}`);
  if (!CONFIG.apiKey) console.log('No NEBIUS_API_KEY set: /api/run will refuse until one is.');
});
