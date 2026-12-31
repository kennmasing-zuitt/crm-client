#!/usr/bin/env node
// Contrast check (WCAG 2.2; DESIGN.md + design/contrast-report.md): reads the colour tokens from
// src/styles/tokens.css and checks every pair the components use. Text needs 4.5:1; control
// edges, the focus ring and status marks (non-text, 1.4.11) need 3:1. Hairline rules are
// decorative and exempt. A theme that changes token values must still pass.
// It also scans every stylesheet under src (the kit sheets and the module-local ones, DECISIONS
// 20): a rule that sets `color: var(--fg)` is checked as text against the background token the
// same rule sets, or against the light page backgrounds when it sets none. A rule whose text sits
// on a background set elsewhere names it in a comment: `/* contrast-on: ink */`. Rules for
// disabled controls are exempt (WCAG 1.4.3 inactive components).
// `--self-test` swaps in planted failing values and a planted sheet, and fails unless each is caught.
import { execFileSync } from 'node:child_process';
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

const FG = /(?:^|[;{\s])color:\s*var\(--([a-z0-9-]+)\)/;
const BG = /background(?:-color)?:\s*var\(--([a-z0-9-]+)\)/;
const ON = /contrast-on:\s*([a-z0-9-]+)/;
const DISABLED = /:disabled|aria-disabled/;

/** Text-colour failures in one stylesheet: "path: selector: fg on bg r:1 < 4.5". */
export function checkSheet(path, css, tokens) {
  const problems = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1]
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim()
      .replace(/\s+/g, ' ');
    const body = m[2];
    const fg = FG.exec(body.replace(/\/\*[\s\S]*?\*\//g, ''))?.[1];
    if (!fg || DISABLED.test(selector)) continue;
    const bg = BG.exec(body)?.[1] ?? ON.exec(body)?.[1] ?? ON.exec(m[1])?.[1];
    if (!tokens[fg]) {
      problems.push(`${path}: ${selector}: --${fg} is not a colour token`);
      continue;
    }
    for (const back of bg ? [bg] : LIGHT) {
      if (!tokens[back]) {
        problems.push(`${path}: ${selector}: background --${back} is not a colour token`);
        continue;
      }
      const r = ratio(tokens[fg], tokens[back]);
      if (r < TEXT) {
        problems.push(`${path}: ${selector}: ${fg} on ${back} ${r.toFixed(2)}:1 < ${TEXT}`);
      }
    }
  }
  return problems;
}

function sheets() {
  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', 'src'],
    { encoding: 'utf8' },
  );
  return listed
    .split('\n')
    .filter((path) => path.endsWith('.css') && path !== 'src/styles/tokens.css');
}

const PLANTED_SHEET = `
.planted-amber-words { color: var(--waiting); }
.planted-white-on-amber { color: var(--on-primary); background: var(--waiting); }
.planted-off-dark { color: var(--surface); /* contrast-on: rule */ }
.planted-ok { color: var(--ink); }
.planted-off:disabled { color: var(--rule-strong); }
`;

const tokens = tokensOf(readFileSync('src/styles/tokens.css', 'utf8'));

if (process.argv.includes('--self-test')) {
  // Planted negatives: amber marks used as text, a pale control edge, white on a light primary.
  const planted = { 'waiting-text': '#b26b00', 'border-control': '#c9ced3', primary: '#6b9be0' };
  const caught = Object.keys(planted).filter((key) =>
    check({ ...tokens, [key]: planted[key] }).some((line) => line.includes(planted[key])),
  );
  const missed = Object.keys(planted).filter((key) => !caught.includes(key));
  const sheet = checkSheet('planted.css', PLANTED_SHEET, tokens);
  const want = ['.planted-amber-words', '.planted-white-on-amber', '.planted-off-dark'];
  const sheetMissed = want.filter((sel) => !sheet.some((line) => line.includes(`${sel}:`)));
  const extra = sheet.filter((line) => !want.some((sel) => line.includes(`${sel}:`)));
  if (missed.length || sheetMissed.length || extra.length || check(tokens).length) {
    console.error(
      `check-contrast self-test: missed ${[...missed, ...sheetMissed].join(', ') || 'none'}; ` +
        `false alarms ${extra.length}; real tokens fail: ${check(tokens).length}`,
    );
    process.exit(1);
  }
  console.log(
    `check-contrast self-test: ${caught.length} planted token failures and ${want.length} planted sheet rules caught.`,
  );
} else {
  const files = sheets();
  const problems = [
    ...check(tokens),
    ...files.flatMap((path) => checkSheet(path, readFileSync(path, 'utf8'), tokens)),
  ];
  if (problems.length) {
    console.error(`check-contrast: ${problems.length} failing pair(s)\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(
    `check-contrast: ${PAIRS.length} pairs pass (${Object.keys(tokens).length} colour tokens); ` +
      `${files.length} stylesheets scanned, text colours pass.`,
  );
}
