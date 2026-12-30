// profile/lib/svg.mjs
// SVG building utilities for the profile README card stack.
// - cardShell: wraps content in a themed background + border
// - embedFont: base64-embeds a subset of JetBrains Mono in every card
// - loopStyles: 12s keyframes with prefers-reduced-motion guard

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..');
const JETBRAINS_WOFF2_PATH = join(
  PROJECT_ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
);

// The full font as base64 (will be subset per card)
const fullFontBase64 = Buffer.from(readFileSync(JETBRAINS_WOFF2_PATH)).toString('base64');

// Available theme objects (light/dark), plus square colors
export const themes = {
  light: {
    bg: '#F7F7F4',
    border: '#E2E4DE',
    text: '#252922',
    secondary: '#70766D',
    accent: '#58745F',
    accentSoft: '#82927D',
    squares: ['#ECEDE8', '#D6E2D3', '#B4C9B0', '#88A686', '#58745F'],
  },
  dark: {
    bg: '#121512',
    border: '#303630',
    text: '#E8EBE5',
    secondary: '#A0A79D',
    accent: '#91AA91',
    accentSoft: '#B1BBA5',
    squares: ['#202520', '#354437', '#4E684F', '#709171', '#9FBA9D'],
  },
};

// Extract: escape attribute values that may contain quotes
function esc(str) {
  return str.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Create a generic SVG element string
export function el(tag, attrs, ...children) {
  const attrsStr = attrs
    ? Object.entries(attrs)
        .map(([k, v]) => `${k}="${esc(String(v))}"`)
        .join(' ')
    : '';
  const childrenStr = children.join('');
  if (tag === 'svg') {
    return `<svg ${attrsStr}>${childrenStr}</svg>`;
  }
  return `<${tag} ${attrsStr}>${childrenStr}</${tag}>`;
}

// Returns the square color for a given fill level (0-4) and theme
export function squareScale(theme) {
  const colors = theme === 'light' ? themes.light.squares : themes.dark.squares;
  return (level) => colors[level] ?? theme.bg;
}

// Generate the CSS keyframes for the 12-second loop animation.
// Timeline: build (0-2s) → hold (2-10s) → clear (10-11s) → build (11-13s) → hold (13-12s/next loop)
export function loopStyles() {
  return `
<style>
@keyframes cardBuild {
  0%   { opacity: 0; }
  17%  { opacity: 1; }
  83%  { opacity: 1; }
  92%  { opacity: 0; }
  100% { opacity: 0; }
}
svg { animation: cardBuild 12s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  svg { animation: none; opacity: 1; }
}
</style>
`;
}

// Cache for subset fonts to avoid repeated subsetting
const subsetCache = new Map();

// Embed a subset of JetBrains Mono font into an SVG.
// subset-text: the characters needed for this card's content.
// Returns the SVG string with @font-face containing base64-woff2 inside a <style> element.
export async function embedFont(svgString, subsetText, theme) {
  // Check cache first
  const cacheKey = subsetText;
  if (subsetCache.has(cacheKey)) {
    const cached = subsetCache.get(cacheKey);
    const fontFace = `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(data:application/font/woff2;base64,${cached}) format('woff2');
}`;
    return injectFontFace(svgString, fontFace);
  }

  // Load subset-font and fontverter
  const { convert, detectFormat } = await import('fontverter');
  const { createRequire } = await import('module');
  const require = createRequire(import.meta.url);
  const subsetFont = require('subset-font');

  const fontBuffer = readFileSync(JETBRAINS_WOFF2_PATH);

  // Detect format and convert woff2 -> sfnt (true type) for subsetting
  const fromFormat = detectFormat(fontBuffer);
  const sfntBuffer = await convert(fontBuffer, 'sfnt', fromFormat);

  // Subset the font
  const subsetBuffer = await subsetFont(sfntBuffer, subsetText, 'woff2');

  // Convert to base64
  const subsetBase64 = Buffer.from(subsetBuffer).toString('base64');

  // Cache the result
  subsetCache.set(cacheKey, subsetBase64);

  const fontFace = `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(data:application/font/woff2;base64,${subsetBase64}) format('woff2');
}`;

  return injectFontFace(svgString, fontFace);
}

// Inject @font-face CSS into SVG's <style> element (or create one)
function injectFontFace(svgString, fontFaceCss) {
  const styleElement = `<style>${fontFaceCss}</style>`;
  // Insert after opening <svg> tag (before any other content)
  const svgOpenEnd = svgString.indexOf('>');
  if (svgOpenEnd === -1) {
    return styleElement + svgString; // fallback
  }
  return svgString.slice(0, svgOpenEnd + 1) + styleElement + svgString.slice(svgOpenEnd + 1);
}

// Create a card shell: background rect, border rect, and content.
// width, height: pixel dimensions
// theme: 'light' or 'dark' (uses themes.light/dark), or an object with card/border colors
// inner: the content HTML (cards, text, etc.)
export function cardShell(width, height, theme, inner) {
  const t = typeof theme === 'string' ? themes[theme] ?? themes.light : theme;
  // Support both 'bg' (internal) and 'card' (external API) property names
  const bgColor = t.card || t.bg;

  // The bg rect covers the entire card
  // The border is a rect with stroke (or we could use a slightly smaller inner rect)
  const bgRect = el('rect', {
    width: width,
    height: height,
    fill: bgColor,
  });

  // Border: stroke on the outside edge
  // Using a rectangle with stroke instead of a separate border rect
  const borderRect = el('rect', {
    x: 0,
    y: 0,
    width: width,
    height: height,
    fill: 'none',
    stroke: t.border,
    'stroke-width': 1,
  });

  // Wrap content in an SVG with proper viewBox
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${bgRect}
${borderRect}
${inner}
</svg>
`.trim();
}