#!/usr/bin/env node
// Contrast check (WCAG 2.2; DESIGN.md + design/contrast-report.md): reads the colour tokens from
// src/styles/tokens.css and checks every pair the components use. Text needs 4.5:1; control
// edges, the focus ring and status marks (non-text, 1.4.11) need 3:1. Hairline rules are
// decorative and exempt. A theme that changes token values must still pass.
// `--self-test` swaps in planted failing values and fails unless each planted pair is caught.
import { readFileSync } from 'node:fs';

const TEXT = 4.5;
const MARK = 3;
const LIGHT = ['page', 'surface', 'selected'];

/** [foreground, background, minimum, where] — background tokens are the ones the fg sits on. */
export const PAIRS = [
  ...['ink', 'support'].flatMap((fg) => LIGHT.map((bg) => [fg, bg, TEXT, 'body and meta text'])),
  ...LIGHT.map((bg) => ['primary', bg, TEXT, 'links, active nav']),
  ['primary', 'accent-tint', TEXT, 'active nav item, active filter chip'],
  ['on-primary', 'primary', TEXT, 'primary button'],
  ['on-primary', 'primary-hover', TEXT, 'primary button hover'],
  ['on-primary', 'primary-pressed', TEXT, 'primary button pressed'],
  ['on-primary', 'danger', TEXT, 'danger button'],
  ['on-primary', 'danger-hover', TEXT, 'danger button hover'],
  ['success', 'success-tint', TEXT, 'status chip: success'],
  ['waiting-text', 'waiting-tint', TEXT, 'status chip: waiting (amber words)'],
  ['danger', 'danger-tint', TEXT, 'status chip and error banner'],
  ['closed', 'closed-tint', TEXT, 'status chip: closed'],
  ...['success', 'waiting-text', 'danger'].flatMap((fg) =>
    ['surface', 'page'].map((bg) => [fg, bg, TEXT, 'status words']),
  ),
  ...['border-control', 'primary'].flatMap((fg) =>
    LIGHT.map((bg) => [fg, bg, MARK, 'control edge, focus ring']),
  ),
  ...['success', 'waiting', 'danger', 'closed'].flatMap((fg) =>
    ['surface', 'page'].map((bg) => [fg, bg, MARK, 'status dot']),
  ),
];

export function tokensOf(css) {
  const out = {};
  for (const m of css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,6})\s*;/gi)) out[m[1]] = m[2];
  return out;
}

function luminance(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Failures for a token map: "fg on bg 3.21:1 < 4.5 (where)" lines. */
export function check(tokens) {
  const problems = [];
  for (const [fg, bg, min, where] of PAIRS) {
    if (!tokens[fg] || !tokens[bg]) {
      problems.push(`${fg} on ${bg}: token missing (${where})`);
      continue;
    }
    const r = ratio(tokens[fg], tokens[bg]);
    if (r < min)
      problems.push(
        `${fg} ${tokens[fg]} on ${bg} ${tokens[bg]} ${r.toFixed(2)}:1 < ${min} (${where})`,
      );
  }
  return problems;
}

const tokens = tokensOf(readFileSync('src/styles/tokens.css', 'utf8'));

if (process.argv.includes('--self-test')) {
  // Planted negatives: amber marks used as text, a pale control edge, white on a light primary.
  const planted = { 'waiting-text': '#b26b00', 'border-control': '#c9ced3', primary: '#6b9be0' };
  const caught = Object.keys(planted).filter((key) =>
    check({ ...tokens, [key]: planted[key] }).some((line) => line.includes(planted[key])),
  );
  const missed = Object.keys(planted).filter((key) => !caught.includes(key));
  if (missed.length || check(tokens).length) {
    console.error(
      `check-contrast self-test: missed ${missed.join(', ') || 'none'}; real tokens fail: ${check(tokens).length}`,
    );
    process.exit(1);
  }
  console.log(`check-contrast self-test: ${caught.length} planted failures caught.`);
} else {
  const problems = check(tokens);
  if (problems.length) {
    console.error(`check-contrast: ${problems.length} failing pair(s)\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(
    `check-contrast: ${PAIRS.length} pairs pass (${Object.keys(tokens).length} colour tokens).`,
  );
}
