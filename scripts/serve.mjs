#!/usr/bin/env node
/**
 * Minimal zero-dependency local static server for previewing Cboard Wrapped 2026.
 * Usage: node scripts/serve.mjs [--port 4173]
 */

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const portIdx = process.argv.indexOf('--port');
const PORT = portIdx >= 0 && process.argv[portIdx + 1] ? Number(process.argv[portIdx + 1]) : Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

const server = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let relPath = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  if (relPath === '/' || relPath === '') relPath = '/index.html';

  // Block hidden dotfiles/directories such as .cache
  if (relPath.split('/').some((seg) => seg.startsWith('.'))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let filePath = resolve(ROOT, '.' + relPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = resolve(filePath, 'index.html');
  }

  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  res.end(readFileSync(filePath));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Cboard Wrapped 2026 serving at http://127.0.0.1:${PORT}`);
});
