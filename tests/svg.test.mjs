// tests/svg.test.mjs — RED tests for profile/lib/svg.mjs
// These tests will FAIL until svg.mjs is implemented.

import { readFileSync } from 'node:fs';
import * as assert from 'node:assert';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMParser } from '@xmldom/xmldom';
import { test } from 'node:test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');

const JETBRAINS_WOFF2_PATH = join(PROJECT_ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');

let fullFontBase64;
let fullFontSize;
try {
  fullFontBase64 = Buffer.from(readFileSync(JETBRAINS_WOFF2_PATH)).toString('base64');
  fullFontSize = fullFontBase64.length;
} catch {
  fullFontBase64 = '';
  fullFontSize = 0;
}

// Helper: parse SVG string as XML
function parseSVG(str) {
  const doc = new DOMParser().parseFromString(str, 'image/svg+xml');
  return doc;
}

// Helper: get attribute
function getAttr(el, name) {
  return el.getAttribute(name);
}

async function loadSvgLib() {
  const lib = await import(`../profile/lib/svg.mjs`);
  return lib;
}

test('cardShell: output parses as valid XML', async () => {
  const { cardShell } = await loadSvgLib();
  const svg = cardShell(1280, 420, 'light', '<rect/>');
  const doc = parseSVG(svg);
  assert.ok(doc.getElementsByTagName('parsererror').length === 0, 'XML parse error');
  assert.ok(svg.includes('<svg'), 'SVG contains <svg>');
});

test('cardShell: contains bg rect with theme card color', async () => {
  const { cardShell } = await loadSvgLib();
  const theme = { card: '#FBF3EC', border: '#EAD3CC' };
  const svg = cardShell(1280, 420, theme, '<circle/>');
  assert.ok(svg.includes('fill="#FBF3EC"') || svg.includes(`fill='${theme.card}'`), 'card bg rect has theme color');
});

test('cardShell: contains border rect with theme border color', async () => {
  const { cardShell } = await loadSvgLib();
  const theme = { card: '#FBF3EC', border: '#EAD3CC' };
  const svg = cardShell(1280, 420, theme, '<circle/>');
  assert.ok(svg.includes('#EAD3CC') || svg.includes(theme.border), 'card border rect has theme border color');
});

test('embedFont: output contains @font-face', async () => {
  const { embedFont } = await loadSvgLib();
  const svg = await embedFont('<circle/>', 'A', 'light');
  assert.ok(svg.includes('@font-face'), 'embedFont output contains @font-face');
});

test('embedFont: output contains base64 in @font-face', async () => {
  const { embedFont } = await loadSvgLib();
  const svg = await embedFont('<circle/>', 'A', 'light');
  assert.ok(svg.includes('base64,'), 'embedFont output contains base64');
});

test('embedFont: output contains JetBrains Mono font-family', async () => {
  const { embedFont } = await loadSvgLib();
  const svg = await embedFont('<circle/>', 'A', 'light');
  const hasFont = svg.includes("font-family: 'JetBrains Mono'") || svg.includes('font-family:"JetBrains Mono"');
  assert.ok(hasFont, 'embedFont output contains JetBrains Mono font-family');
});

test('embedFont: embedded font is subset (smaller than full woff2)', async () => {
  if (fullFontSize === 0) {
    assert.ok(true, 'SKIPPED: full font not found, cannot verify subsetting');
    return;
  }
  const { embedFont } = await loadSvgLib();
  const svg = await embedFont('<circle/>', 'A', 'light');
  const match = svg.match(/data:application\/font\/woff2;base64,([A-Za-z0-9+/=]+)/);
  assert.ok(match, 'Could not find base64 font data in embedFont output');
  if (match) {
    const subsetSize = match[1].length;
    assert.ok(subsetSize < fullFontSize, `Subset font (${subsetSize}) smaller than full (${fullFontSize})`);
    assert.ok(subsetSize > 100, `Subset font suspiciously small: ${subsetSize}`);
  }
});

test('loopStyles: contains @media (prefers-reduced-motion: reduce)', async () => {
  const { loopStyles } = await loadSvgLib();
  const css = loopStyles();
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'loopStyles contains prefers-reduced-motion media query');
});

test('loopStyles: contains keyframes with 12s duration', async () => {
  const { loopStyles } = await loadSvgLib();
  const css = loopStyles();
  assert.ok(css.includes('12s') || css.includes('12 s'), 'loopStyles contains 12s duration');
});

test('card outputs: no <script> tags', async () => {
  const { cardShell, embedFont, loopStyles } = await loadSvgLib();
  const inner = `<style>${loopStyles()}</style>${await embedFont('<circle/>', 'A', 'light')}`;
  const svg = cardShell(1280, 420, 'light', inner);
  assert.ok(!svg.includes('<script'), 'SVG contains no <script tag');
});

test('card outputs: no https:// external references outside alt-free refs', async () => {
  const { cardShell, embedFont, loopStyles } = await loadSvgLib();
  const inner = `<style>${loopStyles()}</style>${await embedFont('<circle/>', 'A', 'light')}`;
  const svg = cardShell(1280, 420, 'light', inner);
  const badRef = /href\s*=\s*["'][^"']*https?:\/\//i;
  assert.ok(!badRef.test(svg), 'SVG contains no external href reference');
});