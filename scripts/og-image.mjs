#!/usr/bin/env node
/**
 * Writes assets/og-card.png (the link-preview image) by screenshotting scripts/og-card.html
 * in headless Chrome. Needs Google Chrome installed; set CHROME_PATH to override.
 */

import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'assets/og-card.png');
const PORT = 4179;

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) {
  console.error('Could not find Chrome. Set CHROME_PATH.');
  process.exit(1);
}

const server = spawn(process.execPath, [resolve(ROOT, 'scripts/serve.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
try {
  execFileSync(chrome, [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    '--virtual-time-budget=8000',
    `--screenshot=${OUT}`,
    `http://localhost:${PORT}/scripts/og-card.html`
  ], { stdio: 'inherit' });
  console.log(`Wrote ${OUT}`);
} finally {
  server.kill();
}
