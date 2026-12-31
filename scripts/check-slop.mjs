#!/usr/bin/env node
// No-slop check (DESIGN.md "Don't" list, PHILOSOPHY.md; brief s0-shell deliverable 8).
// Scans src/**/*.{css,vue,ts} and fails on:
//   colour     a colour literal (hex, rgb(), hsl()) outside src/styles/tokens.css
//   hue        any colour in the banned hue band 255-345 (purple/violet/magenta), tokens included
//   px         a length of 3px or more outside tokens.css and @media lines (sizes are tokens)
//   gradient   any CSS gradient
//   shadow     box-shadow other than var(--shadow-overlay) in an overlay sheet (no card shadows)
//   style      a <style> block in a .vue file (components read only the shared sheets)
//   emoji      an emoji or pictograph in source text
//   hint       placeholder text, hint/helper props or classes (labels only, no hint text)
// `--self-test` runs every rule against the planted negatives in scripts/fixtures/slop and fails
// unless each rule fires there (LESSONS rule 24: a check that never fires proves nothing).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TOKENS = 'src/styles/tokens.css';
const OVERLAY_SHEETS = [
  'src/styles/overlay.css',
  'src/styles/toast.css',
  'src/styles/record.css',
  'src/styles/shell-responsive.css',
];
const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const FUNC = /\b(rgba?|hsla?)\(([^)]*)\)/gi;
const EMOJI = /\p{Extended_Pictographic}/u;

/** Hue in degrees of a colour literal, or null for greys and unparsable values. */
export function hueOf(literal) {
  let r;
  let g;
  let b;
  const hex = /^#([0-9a-f]+)$/i.exec(literal);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else {
    const fn = /^(rgba?|hsla?)\((.*)\)$/i.exec(literal);
    if (!fn) return null;
    const parts = fn[2]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(parseFloat);
    if (fn[1].toLowerCase().startsWith('hsl'))
      return parts[1] === 0 ? null : ((parts[0] % 360) + 360) % 360;
    [r, g, b] = parts;
  }
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 8) return null; // grey: no meaningful hue
  const d = max - min;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function colours(line) {
  return [...line.matchAll(HEX)].map((m) => m[0]).concat([...line.matchAll(FUNC)].map((m) => m[0]));
}

/** Findings for one file: { rule, line, text }[]. `path` decides the allowances. */
export function scanText(path, text) {
  const found = [];
  const add = (rule, line, detail) => found.push({ rule, line, text: detail });
  const isTokens = path.endsWith(TOKENS) || path.endsWith('tokens.css');
  const isCss = path.endsWith('.css');
  const isVue = path.endsWith('.vue');
  text.split('\n').forEach((raw, i) => {
    const n = i + 1;
    const line = raw.replace(/\/\/.*$|\/\*.*?\*\//g, (c) => (EMOJI.test(c) ? c : ''));
    const styleish = isCss || isVue;
    for (const literal of styleish || /['"`]#[0-9a-f]{3,8}['"`]/i.test(line) ? colours(line) : []) {
      const hue = hueOf(literal);
      if (hue !== null && hue >= 255 && hue <= 345)
        add('hue', n, `${literal} (hue ${Math.round(hue)})`);
      if (!isTokens) add('colour', n, literal);
    }
    if (
      styleish &&
      !isTokens &&
      !/@media/.test(line) &&
      /(?<![\w-])([3-9]|\d{2,})(\.\d+)?px\b/.test(line)
    ) {
      add('px', n, raw.trim());
    }
    if (/(linear|radial|conic)-gradient\(/i.test(line)) add('gradient', n, raw.trim());
    if (/box-shadow\s*:/.test(line)) {
      const okSheet = OVERLAY_SHEETS.some((sheet) => path.endsWith(sheet));
      if (!okSheet || !/box-shadow\s*:\s*var\(--shadow-overlay\)\s*;?\s*$/.test(line.trim())) {
        add('shadow', n, raw.trim());
      }
    }
    if (isVue && /^<style\b/.test(raw.trim())) add('style', n, raw.trim());
    if (EMOJI.test(raw)) add('emoji', n, raw.trim());
    if (
      /\splaceholder=|:placeholder=|placeholder:\s*['"`]/.test(line) ||
      /\b(hint|helper|help-text|helpText)\s*[=:]/.test(line) ||
      /class="[^"]*\b(l-hint|l-help|hint|helper)\b/.test(line)
    ) {
      add('hint', n, raw.trim());
    }
  });
  return found;
}

const RULES = ['colour', 'hue', 'px', 'gradient', 'shadow', 'style', 'emoji', 'hint'];

function sourceFiles() {
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src'], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(
      (p) => /\.(css|vue|ts)$/.test(p) && !/(^|\/)generated\//.test(p) && !p.endsWith('.test.ts'),
    );
}

function selfTest() {
  const dir = join('scripts', 'fixtures', 'slop');
  const fired = new Set();
  for (const name of readdirSync(dir)) {
    for (const f of scanText(join(dir, name), readFileSync(join(dir, name), 'utf8')))
      fired.add(f.rule);
  }
  const silent = RULES.filter((rule) => !fired.has(rule));
  const clean = scanText(
    'src/styles/ok.css',
    '.a { color: var(--ink); border: 1px solid var(--rule); }\n',
  );
  if (silent.length || clean.length) {
    console.error(`check-slop self-test: rules that never fired: ${silent.join(', ') || 'none'}`);
    if (clean.length)
      console.error(`check-slop self-test: clean sample flagged: ${JSON.stringify(clean)}`);
    process.exit(1);
  }
  console.log(`check-slop self-test: all ${RULES.length} rules fire on the planted negatives.`);
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const files = sourceFiles();
  const findings = files.flatMap((path) =>
    scanText(path, readFileSync(path, 'utf8')).map(
      (f) => `${path}:${f.line} [${f.rule}] ${f.text}`,
    ),
  );
  if (findings.length) {
    console.error(`check-slop: ${findings.length} finding(s)\n  ${findings.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`check-slop: ${files.length} files clean (${RULES.join(', ')}).`);
}
