import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

const token = (name: string): string => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(css);
  if (!m?.[1]) throw new Error(`token --${name} not found as #rrggbb in tokens.css`);
  return m[1];
};

const channel = (hex: string, i: number): number => {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string): number =>
  0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground, background] token pairs that carry text in the UI.
const pairs: readonly (readonly [string, string])[] = [
  ['navy', 'sky'],
  ['navy', 'cream'],
  ['navy', 'white'],
  ['navy', 'blue-soft'],
  ['navy', 'butter'],
  ['navy', 'butter-soft'],
  ['navy', 'flag'],
  ['mute', 'white'],
  ['mute', 'sky'],
  ['mute', 'cream'],
  ['white', 'blue'],
  ['white', 'blue-deep'],
  ['blue', 'blue-soft'],
  ['blue', 'white'],
  ['gold-text', 'butter-soft'],
  ['danger', 'white'],
  ['danger', 'cream'],
];

describe('theme tokens: WCAG AA text contrast', () => {
  it.each(pairs)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });
});
