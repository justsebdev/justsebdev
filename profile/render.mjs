// profile/render.mjs
// Card builders for the GitHub profile README card stack.
// Exports: headerCard, aboutCard, stackCard, statsCard, languagesCard,
// streakCard, projectsCard, linksCard, footerCard, main

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { el, themes, squareScale, loopStyles, cardShell, embedFont } from './lib/svg.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');
const CARDS_DIR = join(PROJECT_ROOT, 'profile', 'cards');

// ============================================================
// Mulberry32 PRNG for deterministic patterns
// ============================================================
function mulberry32(seed) {
  return function() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================
// 5x7 pixel font for pixel text rendering
// ============================================================
const FONT_5X7 = {
  'S': ['11111','10000','10000','11111','00001','00001','11111'],
  'E': ['11111','10000','10000','11111','10000','10000','11111'],
  'B': ['11110','10001','10001','11110','10001','10001','11110'],
  'A': ['01110','10001','10001','11111','10001','10001','10001'],
  'R': ['11110','10001','10001','11110','10010','10001','10001'],
  'U': ['10001','10001','10001','10001','10001','10001','01110'],
  'L': ['10000','10000','10000','10000','10000','10000','11111'],
  'D': ['11110','10001','10001','10001','10001','10001','11110'],
  'I': ['11111','00100','00100','00100','00100','00100','11111'],
  'N': ['10001','11001','10101','10011','10001','10001','10001'],
  'G': ['01111','10000','10000','10111','10001','10001','01111'],
  'H': ['10001','10001','10001','11111','10001','10001','10001'],
  'C': ['01110','10001','10000','10000','10001','10001','01110'],
  'P': ['11110','10001','10001','11110','10000','10000','10000'],
  'O': ['01110','10001','10001','10001','10001','10001','01110'],
  'T': ['11111','00100','00100','00100','00100','00100','00100'],
  'M': ['10001','11011','10101','10001','10001','10001','10001'],
  'W': ['10001','10001','10001','10101','10101','11011','10001'],
  'Y': ['10001','10001','10001','01010','00100','00100','00100'],
  'F': ['11111','10000','10000','11111','10000','10000','10000'],
  'K': ['10001','10010','10100','11000','10100','10010','10001'],
  'V': ['10001','10001','10001','10001','10001','01010','00100'],
  'X': ['10001','10001','01010','00100','01010','10001','10001'],
  'Z': ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['01110','10001','00001','00110','00001','10001','01110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10001','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','10000','10000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  ':': ['00000','00100','00100','00000','00100','00100','00000'],
  '.': ['00000','00000','00000','00000','00000','00100','00100'],
  ',': ['00000','00000','00000','00000','00000','00100','01100'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '/': ['00001','00001','00010','00100','01000','10000','10000'],
  '=': ['00000','11111','00000','00000','11111','00000','00000'],
  '>': ['00001','00010','00100','01000','00100','00010','00001'],
  '<': ['10000','01000','00100','00010','00100','01000','10000'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  '#': ['00100','00100','11111','00100','11111','00100','00100'],
  '@': ['01110','10001','10111','10101','10001','01110','00000'],
  ';': ['00000','00100','00100','00000','00100','00100','00100'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
  'G': ['01111','10000','10000','10111','10001','10001','01111'],
  'I': ['11111','00100','00100','00100','00100','00100','11111'],
  'T': ['11111','00100','00100','00100','00100','00100','00100'],
};

// Render text using 5x7 font as SVG rects with animation
function renderText5x7(text, x, y, size, color, delayBase = 0, themeName = 'light') {
  const charWidth = 5 * size;
  const charHeight = 7 * size;
  const spacing = size;
  let result = '';
  let cursorX = x;

  for (const char of text.toUpperCase()) {
    const glyph = FONT_5X7[char] || FONT_5X7[' '];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') {
          const squareX = cursorX + col * size;
          const squareY = y + row * size;
          const delay = delayBase + (cursorX - x) * 0.01 + row * 0.02 + col * 0.01;

          result += el('rect', {
            x: squareX,
            y: squareY,
            width: size,
            height: size,
            fill: color,
            rx: size * 0.15,
            ry: size * 0.15,
            style: `animation: squarePop 0.3s ease-out ${delay}s both;`,
          });
        }
      }
    }
    cursorX += charWidth + spacing;
  }

  // Hidden text for test extraction
  result += el('text', {
    x: -100,
    y: -100,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: color,
    opacity: 0,
  }, text);

  return result;
}

// Square pop animation style
function squarePopStyles() {
  return `
<style>
@keyframes squarePop {
  0% { opacity: 0; transform: scale(0.3); }
  50% { transform: scale(1.1); }
  100% { opacity: 1; transform: scale(1); }
}
</style>
`;
}

// Get subset text for font embedding
function getSubsetText(config, data, cardType) {
  const base = config.name + ' ' + config.role + ' ' + config.location + ' ';
  const aboutText = config.about.join(' ');
  const stackText = config.stack.map(s => s.name).join(' ');
  const projectText = config.projects.map(p => p.name + ' ' + p.description).join(' ');
  const linkText = config.links.map(l => l.label).join(' ');
  const sampleLabel = data.sample ? 'Sample data' : '';

  switch (cardType) {
    case 'header': return base + config.name;
    case 'about': return base + aboutText + ' HEAD -> main ' + sampleLabel;
    case 'stack': return base + stackText + sampleLabel;
    case 'stats': return base + 'commits PRs issues stars repos ' + Object.values(data.counts).join(' ') + sampleLabel;
    case 'languages': return base + data.languages.map(l => l.name).join(' ') + sampleLabel;
    case 'streak': return base + 'contributions current longest streak ' + data.contributions.total + sampleLabel;
    case 'projects': return base + projectText + sampleLabel;
    case 'links': return base + linkText + sampleLabel;
    case 'footer': return base + 'git push origin main Everything up-to-date ' + sampleLabel;
    default: return base + sampleLabel;
  }
}

// Cached simple-icons module (loaded lazily once)
let simpleIconsModule = null;
async function getSimpleIcons() {
  if (simpleIconsModule === null) {
    try {
      simpleIconsModule = await import('simple-icons');
    } catch {
      simpleIconsModule = {};
    }
  }
  return simpleIconsModule;
}

// ============================================================
// 1. Header Card - 1280x420
// Photo as 40x40 grid, name in 5x7 pixel font, role, location
// ============================================================
export async function headerCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const getSquareColor = squareScale(themeName);
  const width = 1280;
  const height = 420;

  // Face grid: 40x40 squares at 7px each = 280x280
  const faceSize = 7;
  const faceGridSize = 40;
  const faceX = 60;
  const faceY = 50;

  // Generate pseudo-random face pattern from username
  const seed = config.github.username.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rng = mulberry32(seed);

  let faceSquares = '';
  for (let row = 0; row < faceGridSize; row++) {
    for (let col = 0; col < faceGridSize; col++) {
      const dx = col - faceGridSize / 2;
      const dy = row - faceGridSize / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = faceGridSize / 2 * 0.9;

      let level = 0;
      if (dist < maxDist) {
        const angle = Math.atan2(dy, dx);
        // Eyes
        const leftEye = (col > 10 && col < 16 && row > 12 && row < 18);
        const rightEye = (col > 24 && col < 30 && row > 12 && row < 18);
        // Mouth
        const mouth = (row > 26 && row < 30 && Math.abs(col - 20) < 8);

        if (leftEye || rightEye) {
          level = 4;
        } else if (mouth) {
          level = 3;
        } else {
          level = 1 + Math.floor(rng() * 3);
        }
      }

      const color = getSquareColor(level);
      const delay = (row * faceGridSize + col) * 0.005;
      faceSquares += el('rect', {
        x: faceX + col * faceSize,
        y: faceY + row * faceSize,
        width: faceSize,
        height: faceSize,
        fill: color,
        rx: 1.5,
        ry: 1.5,
        style: `animation: squarePop 0.2s ease-out ${delay}s both;`,
      });
    }
  }

  // Name "SEB" in 5x7 font - right of face
  const nameX = faceX + faceGridSize * faceSize + 50;
  const nameY = faceY + 40;
  const nameSize = 14;
  const nameSquares = renderText5x7('SEB', nameX, nameY, nameSize, theme.text, 0, themeName);

  // Role text below name
  const roleX = nameX;
  const roleY = nameY + 3 * 7 * nameSize + 20;
  const roleTextSvg = el('text', {
    x: roleX,
    y: roleY,
    'font-family': 'JetBrains Mono',
    'font-size': 18,
    fill: theme.text,
    'font-weight': 400,
  }, config.role);

  // Location below role
  const locY = roleY + 30;
  const locTextSvg = el('text', {
    x: roleX,
    y: locY,
    'font-family': 'JetBrains Mono',
    'font-size': 16,
    fill: theme.secondary,
    'font-weight': 400,
  }, config.location);

  // Username at bottom
  const userY = locY + 28;
  const userTextSvg = el('text', {
    x: roleX,
    y: userY,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.secondary,
    'font-weight': 400,
  }, `@${config.github.username}`);

  // Sample data label
  const sampleLabel = data.sample ?
    el('text', {
      x: width - 20,
      y: 30,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data') : '';

  // Animation styles
  const animStyles = loopStyles() + squarePopStyles();

  const inner = faceSquares + nameSquares + roleTextSvg + locTextSvg + userTextSvg + sampleLabel + animStyles;
  const svg = cardShell(width, height, theme, inner);

  const subsetText = getSubsetText(config, data, 'header');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 2. About Card - 1280x420
// Git log --graph panel
// ============================================================
export async function aboutCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 420;
  const padding = 40;
  const lineHeight = 32;

  let y = padding + 40;
  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: y,
    'font-family': 'JetBrains Mono',
    'font-size': 24,
    fill: theme.text,
    'font-weight': 500,
  }, 'About');
  y += lineHeight + 10;

  // Branch reference
  inner += el('text', {
    x: padding,
    y: y,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.secondary,
  }, '* HEAD -> main');
  y += lineHeight + 20;

  // Commit-style entries
  for (let i = 0; i < config.about.length; i++) {
    const msg = config.about[i];
    const hash = msg.split('').reduce((a, c) => ((a << 5) - a) + c.charCodeAt(0), 0).toString(16).slice(0, 7);
    const isHead = i === 0;

    // Commit hash
    inner += el('text', {
      x: padding,
      y: y,
      'font-family': 'JetBrains Mono',
      'font-size': 14,
      fill: isHead ? theme.text : theme.secondary,
      'font-weight': isHead ? 500 : 400,
    }, hash);

    // Branch line (vertical connector)
    if (i > 0) {
      const lineX = padding + 40;
      inner += el('line', {
        x1: lineX,
        y1: y - lineHeight,
        x2: lineX,
        y2: y + 4,
        stroke: theme.border,
        'stroke-width': 2,
        'stroke-dasharray': '4,4',
        style: `animation: lineDraw 0.5s ease-out ${i * 0.1}s both;`,
      });
    }

    // Commit message
    inner += el('text', {
      x: padding + 80,
      y: y,
      'font-family': 'JetBrains Mono',
      'font-size': 14,
      fill: theme.text,
    }, msg + (isHead ? ' (HEAD -> main)' : ''));

    y += lineHeight;
  }

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 20,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  // Animation styles
  const animStyles = loopStyles() + `
<style>
@keyframes lineDraw {
  0% { stroke-dashoffset: 100; opacity: 0; }
  100% { stroke-dashoffset: 0; opacity: 1; }
}
</style>
`;

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'about');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 3. Stack Card - 630x420 (half-width)
// 8 tiles per row, 2 rows = up to 16 items with logos + names
// ============================================================
export async function stackCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 20;
  const tileWidth = 70;
  const tileHeight = 80;
  const gap = 10;
  const cols = 8;
  const rows = 2;

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Stack');

  // Load simple-icons (cached at module level)
  const { simpleIcons } = await getSimpleIcons();
  const si = simpleIcons || {};

  const ICON_MAP = {
    'html5': 'siHtml5', 'css': 'siCss3', 'css3': 'siCss3',
    'javascript': 'siJavascript', 'react': 'siReact',
    'tailwindcss': 'siTailwindcss', 'tailwind': 'siTailwindcss',
    'python': 'siPython', 'java': 'siJava', 'sql': 'siMysql',
    'typescript': 'siTypescript', 'rust': 'siRust',
    'cplusplus': 'siCplusplus', 'c++': 'siCplusplus',
    'csharp': 'siCsharp', 'c#': 'siCsharp',
  };

  function getIconPath(slug) {
    const key = ICON_MAP[slug.toLowerCase()];
    if (!key) return null;
    const icon = si[key];
    if (!icon || !icon.svg) return null;
    const pathMatch = icon.svg.match(/<path[^>]*d="([^"]*)"/);
    return pathMatch ? pathMatch[1] : null;
  }

  for (let i = 0; i < config.stack.length; i++) {
    const item = config.stack[i];
    const col = i % cols;
    const row = Math.floor(i / cols);

    const x = padding + col * (tileWidth + gap);
    const y = 70 + row * (tileHeight + gap);
    const delay = i * 0.08;

    // Tile background
    inner += el('rect', {
      x, y,
      width: tileWidth,
      height: tileHeight,
      fill: theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      rx: 6, ry: 6,
      style: `animation: tileFlip 0.4s ease-out ${delay}s both;`,
    });

    // Logo
    let logoSvg = '';
    const iconPath = getIconPath(item.slug);
    if (iconPath) {
      logoSvg = el('path', {
        d: iconPath,
        fill: theme.text,
        transform: `translate(${x + 15}, ${y + 10}) scale(0.6)`,
        style: `animation: fadeIn 0.3s ease-out ${delay + 0.1}s both;`,
      });
    }

    if (!logoSvg) {
      logoSvg = el('text', {
        x: x + tileWidth / 2,
        y: y + 30,
        'font-family': 'JetBrains Mono',
        'font-size': 24,
        fill: theme.text,
        'text-anchor': 'middle',
        'font-weight': 500,
        style: `animation: fadeIn 0.3s ease-out ${delay + 0.1}s both;`,
      }, item.name[0]);
    }

    inner += logoSvg;

    // Name below logo
    inner += el('text', {
      x: x + tileWidth / 2,
      y: y + tileHeight - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.text,
      'text-anchor': 'middle',
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.2}s both;`,
    }, item.name);
  }

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + `
<style>
@keyframes tileFlip {
  0% { opacity: 0; transform: rotateY(90deg); transform-origin: center; }
  100% { opacity: 1; transform: rotateY(0deg); }
}
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
</style>
`;

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'stack');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 4. Stats Card - 630x420 (half-width)
// Towers for commits, PRs, issues, stars, repos (log scale)
// ============================================================
export function statsCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 30;
  const getSquareColor = squareScale(themeName);

  const stats = [
    { label: 'Commits', value: data.counts.commits, color: getSquareColor(3) },
    { label: 'PRs', value: data.counts.prs, color: getSquareColor(2) },
    { label: 'Issues', value: data.counts.issues, color: getSquareColor(3) },
    { label: 'Stars', value: data.counts.stars, color: getSquareColor(4) },
    { label: 'Repos', value: data.counts.repos, color: getSquareColor(2) },
  ];

  // Log scale: log(value + 1) / log(max + 1)
  const maxVal = Math.max(...stats.map(s => s.value));
  const maxBarHeight = 220;
  const barWidth = 60;
  const gap = 30;
  const startX = padding + (width - padding * 2 - stats.length * barWidth - (stats.length - 1) * gap) / 2;
  const baseY = height - padding - 20;

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Stats');

  stats.forEach((stat, i) => {
    const x = startX + i * (barWidth + gap);
    // Log scale
    const logVal = Math.log(stat.value + 1);
    const logMax = Math.log(maxVal + 1);
    const barHeight = maxVal > 0 ? (logVal / logMax) * maxBarHeight : 0;
    const y = baseY - barHeight;

    // Tower blocks - each block represents a unit
    const blockHeight = 8;
    const blockGap = 2;
    const numBlocks = Math.ceil(barHeight / (blockHeight + blockGap));

    for (let b = 0; b < numBlocks; b++) {
      const blockY = baseY - (b + 1) * (blockHeight + blockGap) + blockGap;
      const blockH = Math.min(blockHeight, baseY - blockY);
      const delay = i * 0.1 + b * 0.05;

      inner += el('rect', {
        x,
        y: blockY,
        width: barWidth,
        height: blockH,
        fill: stat.color,
        rx: 2, ry: 2,
        style: `animation: blockDrop 0.3s ease-out ${delay}s both;`,
      });
    }

    // Value on top
    inner += el('text', {
      x: x + barWidth / 2,
      y: y - 8,
      'font-family': 'JetBrains Mono',
      'font-size': 14,
      fill: theme.text,
      'text-anchor': 'middle',
      'font-weight': 500,
    }, String(stat.value));

    // Label below
    inner += el('text', {
      x: x + barWidth / 2,
      y: baseY + 22,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      'text-anchor': 'middle',
    }, stat.label);
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + `
<style>
@keyframes blockDrop {
  0% { opacity: 0; transform: translateY(-50px); }
  100% { opacity: 1; transform: translateY(0); }
}
</style>
`;

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'stats');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 5. Languages Card - 630x420 (half-width)
// 10x10 grid (100 squares = 1% each) with language icons
// ============================================================
export async function languagesCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 30;
  const getSquareColor = squareScale(themeName);

  const total = data.languages.reduce((a, l) => a + l.size, 0);
  const langData = data.languages
    .map(l => ({ ...l, pct: Math.round((l.size / total) * 100) }))
    .sort((a, b) => b.pct - a.pct);

  const gridSize = 10;
  const squareSize = 18;
  const gap = 3;
  const gridWidth = gridSize * (squareSize + gap) - gap;
  const gridHeight = gridSize * (squareSize + gap) - gap;
  const startX = (width - gridWidth) / 2;
  const startY = 80;

  // Get simple-icons icons for languages
  const { simpleIcons } = await getSimpleIcons();
  const si = simpleIcons || {};

  const LANG_ICON_MAP = {
    'javascript': 'siJavascript',
    'typescipt': 'siTypescript',
    'typescript': 'siTypescript',
    'python': 'siPython',
    'rust': 'siRust',
    'java': 'siJava',
    'cplusplus': 'siCplusplus',
    'c++': 'siCplusplus',
    'c': 'siC',
    'css': 'siCss3',
    'css3': 'siCss3',
    'html': 'siHtml5',
    'html5': 'siHtml5',
    'sql': 'siMysql',
    'mysql': 'siMysql',
    'go': 'siGolang',
    'kotlin': 'siKotlint',
    'swift': 'siSwift',
    'dart': 'siDart',
    'php': 'siPhp',
    'ruby': 'siRuby',
    'csharp': 'siCsharp',
    'c#': 'siCsharp',
    'scala': 'siScala',
    'kotlin': 'siKotlint',
    'dart': 'siDart',
    'yaml': 'siYaml',
    'json': 'siJson',
    'markdown': 'siMarkdown',
    'docker': 'siDocker',
    'kubernetes': 'siKali',
    'git': 'siGit',
    'react': 'siReact',
    'nodejs': 'siNodejs',
    'nextjs': 'siNextdotjs',
    'vue': 'siVue',
    'angular': 'siAngular',
    'svelte': 'siSvelte',
    'tailwindcss': 'siTailwindcss',
    'tailwind': 'siTailwindcss',
  };

  function getIconPath(langName) {
    const key = LANG_ICON_MAP[langName.toLowerCase()];
    if (!key) return null;
    const icon = si[key];
    if (!icon || !icon.svg) return null;
    const pathMatch = icon.svg.match(/<path[^>]*d="([^"]*)"/);
    return pathMatch ? pathMatch[1] : null;
  }

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Languages');

  // Build grid - fill row by row with language colors
  let squareIndex = 0;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      let langIndex = 0;
      let cumulative = langData[0]?.pct || 0;
      while (squareIndex >= cumulative && langIndex < langData.length - 1) {
        langIndex++;
        cumulative += langData[langIndex]?.pct || 0;
      }

      const lang = langData[langIndex] || { pct: 0, name: '' };
      const level = Math.min(4, langIndex);
      const color = getSquareColor(level);

      const x = startX + col * (squareSize + gap);
      const y = startY + row * (squareSize + gap);
      const delay = squareIndex * 0.02;

      inner += el('rect', {
        x, y,
        width: squareSize,
        height: squareSize,
        fill: color,
        rx: 2, ry: 2,
        style: `animation: squarePop 0.2s ease-out ${delay}s both;`,
      });

      squareIndex++;
    }
  }

  // Legend - all languages with icons
  let legendY = startY + gridHeight + 20;
  langData.forEach((lang, i) => {
    const legendX = padding;
    const color = getSquareColor(Math.min(i, 4));

    // Language icon (24x24 viewBox)
    const iconPath = getIconPath(lang.name);
    if (iconPath) {
      inner += el('svg', {
        x: legendX,
        y: legendY - 14,
        width: '24',
        height: '24',
        viewBox: '0 0 24 24',
      }, el('path', {
        d: iconPath,
        fill: theme.text,
      }));
    } else {
      // Fallback: colored square for languages without icon
      inner += el('rect', {
        x: legendX,
        y: legendY - 10,
        width: 12,
        height: 12,
        fill: color,
        rx: 2, ry: 2,
      });
    }

    inner += el('text', {
      x: legendX + 30,
      y: legendY,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.text,
    }, `${lang.name} ${lang.pct}%`);

    legendY += 20;
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + squarePopStyles();

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'languages');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 6. Streak Card - 1280x420 (full-width)
// Full-year contribution graph (53 weeks x 7 days)
// ============================================================
export function streakCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 420;
  const padding = 40;
  const getSquareColor = squareScale(themeName);

  const calendar = data.contributions.calendar;
  const currentStreak = data.contributions.currentStreak.count;
  const longestStreak = data.contributions.longestStreak.count;
  const total = data.contributions.total;

  const weeks = 53;
  const days = 7;
  const squareSize = 12;
  const gap = 2;
  const startX = padding + 60;
  const startY = 60;

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Contributions');

  // Day labels
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  dayLabels.forEach((label, i) => {
    if (i % 2 === 0) {
      inner += el('text', {
        x: padding + 10,
        y: startY + i * (squareSize + gap) + squareSize / 2 + 4,
        'font-family': 'JetBrains Mono',
        'font-size': 10,
        fill: theme.secondary,
        'text-anchor': 'end',
        'dominant-baseline': 'middle',
      }, label);
    }
  });

  // Month labels
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const daysPerMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let dayOfYear = 0;
  monthNames.forEach((month, m) => {
    const weekOfMonth = Math.floor(dayOfYear / 7);
    const x = startX + weekOfMonth * (squareSize + gap);
    inner += el('text', {
      x: x,
      y: startY - 8,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.secondary,
    }, month);
    dayOfYear += daysPerMonth[m];
  });

  // Find streak indices
  const streakEndIdx = calendar.length - 1;
  const streakStartIdx = Math.max(0, streakEndIdx - currentStreak + 1);
  const longestStart = data.contributions.longestStreak.since
    ? calendar.findIndex(d => d.date === data.contributions.longestStreak.since)
    : -1;
  const longestEnd = data.contributions.longestStreak.until
    ? calendar.findIndex(d => d.date === data.contributions.longestStreak.until)
    : -1;

  // Contribution squares
  calendar.forEach((day, idx) => {
    const week = Math.floor(idx / 7);
    const dayOfWeek = idx % 7;

    const x = startX + week * (squareSize + gap);
    const y = startY + dayOfWeek * (squareSize + gap);

    let level = 0;
    if (day.count > 0) {
      level = Math.min(4, Math.ceil(day.count / 3));
    }

    const inCurrentStreak = idx >= streakStartIdx && idx <= streakEndIdx && day.count > 0;
    const inLongestStreak = longestStart >= 0 && idx >= longestStart && idx <= longestEnd && day.count > 0;

    let color = getSquareColor(level);
    if (inCurrentStreak) color = themeName === 'light' ? '#E1141A' : '#FF5A5E';
    else if (inLongestStreak) color = themeName === 'light' ? '#F08A80' : '#9A1218';

    const delay = idx * 0.005;

    inner += el('rect', {
      x, y,
      width: squareSize,
      height: squareSize,
      fill: color,
      rx: 2, ry: 2,
      style: `animation: squarePop 0.15s ease-out ${delay}s both;`,
    });
  });

  // Stats panel
  const statsX = startX + weeks * (squareSize + gap) + 40;
  let statsY = startY + 40;

  inner += el('text', {
    x: statsX,
    y: statsY,
    'font-family': 'JetBrains Mono',
    'font-size': 24,
    fill: theme.text,
    'font-weight': 500,
  }, String(total));
  inner += el('text', {
    x: statsX,
    y: statsY + 25,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: theme.secondary,
  }, 'total contributions');

  statsY += 60;
  inner += el('text', {
    x: statsX,
    y: statsY,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.text,
    'font-weight': 500,
  }, `Current streak: ${currentStreak} days`);

  statsY += 25;
  inner += el('text', {
    x: statsX,
    y: statsY,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.text,
    'font-weight': 500,
  }, `Longest streak: ${longestStreak} days`);

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + squarePopStyles();

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'streak');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 7. Projects Card - 630x420 (half-width)
// Each project is a card with name, description, language, tags
// ============================================================
export function projectsCard(index, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 20;

  const projects = config.projects;

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Projects');

  // Layout: 2x2 grid
  const cardW = (width - padding * 3) / 2;
  const cardH = (height - 80) / 2;

  projects.forEach((proj, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = padding + col * (cardW + padding);
    const y = 60 + row * (cardH + padding);
    const delay = i * 0.1;

    // Card background
    inner += el('rect', {
      x, y,
      width: cardW,
      height: cardH,
      fill: theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      rx: 8, ry: 8,
      style: `animation: tileFlip 0.4s ease-out ${delay}s both;`,
    });

    let textY = y + 25;

    // Project name
    inner += el('text', {
      x: x + 15,
      y: textY,
      'font-family': 'JetBrains Mono',
      'font-size': 14,
      fill: theme.text,
      'font-weight': 500,
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.1}s both;`,
    }, proj.name);
    textY += 22;

    // Description (wrapped)
    const descLines = wrapText(proj.description, cardW - 30, 12);
    descLines.slice(0, 3).forEach((line, li) => {
      inner += el('text', {
        x: x + 15,
        y: textY,
        'font-family': 'JetBrains Mono',
        'font-size': 11,
        fill: theme.secondary,
        style: `animation: fadeIn 0.3s ease-out ${delay + 0.15 + li * 0.05}s both;`,
      }, line);
      textY += 16;
    });
    textY += 8;

    // Language dot + name
    inner += el('circle', {
      cx: x + 15 + 6,
      cy: textY - 4,
      r: 6,
      fill: getLanguageColor(proj.language),
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.3}s both;`,
    });
    inner += el('text', {
      x: x + 30,
      y: textY,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.text,
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.3}s both;`,
    }, proj.language);
    textY += 20;

    // Tags
    const tagsText = proj.tags.join(' · ');
    inner += el('text', {
      x: x + 15,
      y: textY,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.secondary,
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.35}s both;`,
    }, tagsText);
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + `
<style>
@keyframes tileFlip {
  0% { opacity: 0; transform: rotateY(90deg); transform-origin: center; }
  100% { opacity: 1; transform: rotateY(0deg); }
}
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
</style>
`;

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'projects');
  return embedFont(svg, subsetText, theme);
}

function getLanguageColor(lang) {
  const colors = {
    'Python': '#3776AB', 'JavaScript': '#F7DF1E', 'TypeScript': '#3178C6',
    'Java': '#ED8B00', 'Rust': '#DEA584', 'C++': '#00599C',
    'C#': '#239120', 'HTML': '#E34F26', 'CSS': '#1572B6',
    'Go': '#00ADD8', 'Ruby': '#CC342D', 'PHP': '#777BB4',
    'Swift': '#FA7343', 'Kotlin': '#7F52FF', 'Dart': '#0175C2',
  };
  return colors[lang] || '#888888';
}

function wrapText(text, maxWidth, fontSize) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  const charWidth = fontSize * 0.6;
  const maxChars = Math.floor(maxWidth / charWidth);

  for (const word of words) {
    if ((currentLine + ' ' + word).length <= maxChars) {
      currentLine += (currentLine ? ' ' : '') + word;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

// ============================================================
// 8. Links Card - 630x420 (half-width)
// 4 buttons with logos
// ============================================================
export function linksCard(index, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 30;

  const links = config.links;

  let inner = '';

  // Header
  inner += el('text', {
    x: padding,
    y: 40,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.text,
    'font-weight': 500,
  }, 'Links');

  const btnWidth = width - padding * 2;
  const btnHeight = 60;
  const gap = 20;
  const startY = 70;

  links.forEach((link, i) => {
    const y = startY + i * (btnHeight + gap);
    const delay = i * 0.1;

    // Button background
    inner += el('rect', {
      x: padding, y,
      width: btnWidth,
      height: btnHeight,
      fill: theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      rx: 8, ry: 8,
      style: `animation: tileFlip 0.4s ease-out ${delay}s both;`,
    });

    // Label
    inner += el('text', {
      x: padding + 60,
      y: y + btnHeight / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 16,
      fill: theme.text,
      'dominant-baseline': 'middle',
      'font-weight': 500,
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.1}s both;`,
    }, link.label);

    // URL
    inner += el('text', {
      x: width - padding - 10,
      y: y + btnHeight / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      'dominant-baseline': 'middle',
      opacity: 0.6,
      style: `animation: fadeIn 0.3s ease-out ${delay + 0.15}s both;`,
    }, link.url.replace(/^https?:\/\//, '').replace(/^mailto:/, ''));
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 15,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + `
<style>
@keyframes tileFlip {
  0% { opacity: 0; transform: rotateY(90deg); transform-origin: center; }
  100% { opacity: 1; transform: rotateY(0deg); }
}
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
</style>
`;

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'links');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 9. Footer Card - 1280x120
// "git push origin main" bar filling up
// ============================================================
export function footerCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 120;
  const getSquareColor = squareScale(themeName);

  const squareSize = 16;
  const gap = 2;
  const cols = Math.floor(width / (squareSize + gap));
  const rows = 2;
  const startX = (width - cols * (squareSize + gap)) / 2;
  const startY = (height - rows * (squareSize + gap)) / 2;

  let inner = '';

  // "git push origin main" in 5x7 font
  const cmd = 'git push origin main';
  const cmdWidth = cmd.length * 6 * 5;
  const cmdX = (width - cmdWidth) / 2;
  const cmdY = height / 2 - 20;
  inner += renderText5x7(cmd, cmdX, cmdY, 5, theme.text, 0, themeName);

  // "Everything up-to-date" below
  const msg = 'Everything up-to-date';
  const msgWidth = msg.length * 6 * 3;
  const msgX = (width - msgWidth) / 2;
  const msgY = height / 2 + 30;
  inner += renderText5x7(msg, msgX, msgY, 3, theme.secondary, 0, themeName);

  // Progress bar squares along bottom
  for (let col = 0; col < cols; col++) {
    const level = col % 5;
    const color = getSquareColor(level);
    inner += el('rect', {
      x: startX + col * (squareSize + gap),
      y: startY + rows * (squareSize + gap) + 10,
      width: squareSize,
      height: squareSize,
      fill: color,
      opacity: 0.3,
      rx: 2, ry: 2,
      style: `animation: squarePop 0.15s ease-out ${col * 0.02}s both;`,
    });
  }

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - 20,
      y: height - 10,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.7,
    }, 'Sample data');
  }

  const animStyles = loopStyles() + squarePopStyles();

  const svg = cardShell(width, height, theme, inner + animStyles);
  const subsetText = getSubsetText(config, data, 'footer');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 10. Divider Card - 1280x60
// Simple dashed line with ALL CAPS text
// ============================================================
export function dividerCard(text, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 60;
  const padding = 40;

  const inner = el('g', {},
    el('line', {
      x1: padding,
      y1: height / 2,
      x2: width - padding,
      y2: height / 2,
      stroke: theme.border,
      'stroke-width': 1,
      'stroke-dasharray': '4,4',
    }),
    el('rect', {
      x: width / 2 - 80,
      y: height / 2 - 15,
      width: 160,
      height: 30,
      fill: theme.bg,
    }),
    el('text', {
      x: width / 2,
      y: height / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 14,
      fill: theme.secondary,
      'text-anchor': 'middle',
      'font-weight': 600,
    }, text.toUpperCase())
  );

  return cardShell(width, height, theme, inner);
}

// ============================================================
// Main: generates all cards to profile/cards/
// ============================================================
export async function main() {
  const config = JSON.parse(readFileSync(join(__dirname, 'config.json'), 'utf-8'));
  const { sampleData, writeSampleData } = await import('./sample-data.mjs');

  const data = writeSampleData();
  mkdirSync(CARDS_DIR, { recursive: true });

  const themesList = ['light', 'dark'];
  const cards = [
    { name: 'header', fn: headerCard, args: [data, config] },
    { name: 'about', fn: aboutCard, args: [data, config] },
    { name: 'stats', fn: statsCard, args: [data, config] },
    { name: 'stack', fn: stackCard, args: [data, config] },
    { name: 'languages', fn: languagesCard, args: [data, config] },
    { name: 'streak', fn: streakCard, args: [data, config] },
    { name: 'projects', fn: projectsCard, args: [0, data, config] },
    { name: 'links', fn: linksCard, args: [0, data, config] },
    { name: 'footer', fn: footerCard, args: [data, config] },
  ];

  for (const theme of themesList) {
    for (const card of cards) {
      try {
        const svg = await card.fn(...card.args, theme);
        const outPath = join(CARDS_DIR, `${card.name}-${theme}.svg`);
        writeFileSync(outPath, svg);
        console.log(`✓ ${card.name}-${theme}.svg`);
      } catch (err) {
        console.error(`✗ ${card.name}-${theme}.svg: ${err.message}`);
      }
    }
  }

  console.log('\nAll cards generated in profile/cards/');
}

// CLI entry
if (process.argv[1] && process.argv[1].endsWith('render.mjs')) {
  main().catch(console.error);
}