#!/usr/bin/env node
/**
 * Rasterise assets/icon.svg into every icon size iOS and Android need.
 * Usage: npm run icons   (re-run whenever assets/icon.svg changes; commit the PNGs)
 *
 * Outputs to public/icons/:
 *   icon-192.png, icon-512.png          manifest "any"
 *   icon-maskable-512.png               manifest "maskable" (artwork scaled into the 80% safe zone)
 *   apple-touch-icon-180.png            iOS home screen (opaque, no transparency)
 *   favicon-32.png, favicon.svg         browser tab
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
const svg = await readFile(join(root, 'assets', 'icon.svg'), 'utf8');

const targets = [
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.78 },
  { file: 'apple-touch-icon-180.png', size: 180, scale: 0.92 },
  { file: 'favicon-32.png', size: 32, scale: 1 },
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  for (const { file, size, scale } of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<html><body style="margin:0"><div style="width:${size}px;height:${size}px;--s:${scale}">${svg.replace(
        '<svg ',
        `<svg width="${size}" height="${size}" `,
      )}</div></body></html>`,
    );
    await writeFile(join(outDir, file), await page.screenshot({ omitBackground: false }));
    await page.close();
    console.log(`wrote public/icons/${file}`);
  }
} finally {
  await browser.close();
}
await writeFile(join(outDir, 'favicon.svg'), svg);
console.log('wrote public/icons/favicon.svg');
