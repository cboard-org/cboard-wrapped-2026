#!/usr/bin/env node
/**
 * Screenshots personal share cards with headless Chrome, for reviewing the design.
 * Usage: node scripts/render-cards.mjs <out-dir> [login ...]   (no logins = every contributor)
 * A login may carry preview options, e.g. "shayc?noavatar=1" or "shayc?rename=a-very-long-name".
 * Needs Google Chrome installed; set CHROME_PATH to override.
 */

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [outArg, ...logins] = process.argv.slice(2);
if (!outArg) {
  console.error('Usage: node scripts/render-cards.mjs <out-dir> [login ...]');
  process.exit(1);
}
const OUT = resolve(outArg);
mkdirSync(OUT, { recursive: true });
const PORT = 4180;

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean).find((p) => existsSync(p));
if (!chrome) {
  console.error('Could not find Chrome. Set CHROME_PATH.');
  process.exit(1);
}

const all = JSON.parse(readFileSync(resolve(ROOT, 'data/wrapped-2026.json'), 'utf8')).contributors.map((c) => c.login);
const targets = logins.length ? logins : all;

const server = spawn(process.execPath, [resolve(ROOT, 'scripts/serve.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
try {
  for (const target of targets) {
    const [login, extra] = target.split('?');
    const file = extra ? `${login}-${extra.replace(/[^a-z0-9]+/gi, '-')}` : login;
    execFileSync(chrome, [
      '--headless=new',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1200,630',
      '--virtual-time-budget=8000',
      `--screenshot=${resolve(OUT, `${file}.png`)}`,
      `http://localhost:${PORT}/scripts/card-preview.html?login=${encodeURIComponent(login)}${extra ? `&${extra}` : ''}`
    ], { stdio: 'ignore' });
    console.log(`${file}.png`);
  }
} finally {
  server.kill();
}
