// profile/render.mjs
// Modern GitHub profile README card stack with official language icons
// Exports: headerCard, aboutCard, stackCard, statsCard, languagesCard,
// streakCard, projectsCard, linksCard, footerCard, main

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
// Simple-icons module loader (cached)
// ============================================================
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

function getIconPath(si, key) {
  const icon = si[key];
  if (!icon || !icon.svg) return null;
  const pathMatch = icon.svg.match(/<path[^>]*d="([^"]*)"/);
  return pathMatch ? pathMatch[1] : null;
}

// ============================================================
// Color utilities
// ============================================================
function getLanguageColor(lang) {
  const colors = {
    'HTML': '#E34F26', 'CSS': '#1572B6', 'JavaScript': '#F7DF1E',
    'React': '#61DAFB', 'Tailwind': '#06B6D4', 'Python': '#3776AB',
    'Java': '#ED8B00', 'SQL': '#4479A1', 'TypeScript': '#3178C6',
    'Rust': '#DEA584', 'C++': '#00599C', 'C#': '#239120',
  };
  return colors[lang] || '#888888';
}

// ============================================================
// Inline SVG paths for languages not in simple-icons
// ============================================================
const INLINE_ICONS = {
  SI_JAVA: 'M12 2C6.48 2 2 6.48 2 12c0 4.48 2.94 8.24 6.91 9.48L13 15v-3h4v-3h-4V6h3V2H12zm0 18c-3.97 0-7.33-2.52-8.91-6.49L6.1 19.86C6.74 21.24 9.6 23 12 23s15.26-1.76 15.9-3.14L20.91 14.51C19.93 17.48 16.66 20 12 20z',
  SI_DOTNET: 'M24 8.77h-2.468v7.565h-1.425V8.77h-2.462V7.53H24zm-6.852 7.565h-4.821V7.53h4.63v1.24h-3.205v2.494h2.953v1.234h-2.953v2.604h3.396zm-6.708 0H8.882L4.78 9.863a2.896 2.896 0 0 1-.258-.51h-.036c.032.189.048.592.048 1.21v5.772H3.157V7.53h1.659l3.965 6.32c.167.261.275.442.323.54h.024c-.04-.233-.06-.629-.06-1.185V7.529h1.372zm-8.703-.693a.868.829 0 0 1-.869.829.868.829 0 0 1-.868-.83.868.829 0 0 1 .868-.828.868.829 0 0 1 .869.829Z',
};

// ============================================================
// Modern animation styles (12s loop)
// ============================================================
function modernAnimationStyles() {
  return `
<style>
@keyframes fadeInUp {
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes slideInLeft {
  0% { opacity: 0; transform: translateX(-30px); }
  100% { opacity: 1; transform: translateX(0); }
}
@keyframes slideInRight {
  0% { opacity: 0; transform: translateX(30px); }
  100% { opacity: 1; transform: translateX(0); }
}
@keyframes scaleIn {
  0% { opacity: 0; transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@keyframes iconFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
@keyframes accentPulse {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
svg { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  svg { opacity: 1; }
  * { animation: none !important; transition: none !important; }
}
</style>
`;
}

function cardAnimationStyles() {
  return `
<style>
@keyframes fadeInUp {
  0% { opacity: 0; transform: translateY(15px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes scaleIn {
  0% { opacity: 0; transform: scale(0.95); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes iconFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes barGrow {
  0% { transform: scaleX(0); }
  100% { transform: scaleX(1); }
}
@keyframes ringBreathe {
  0%, 100% { stroke-width: 8; }
  50% { stroke-width: 10; }
}
@keyframes ringBreatheAvatar {
  0%, 100% { stroke-width: 4; }
  50% { stroke-width: 5; }
}
@keyframes ringBreatheSmall {
  0%, 100% { stroke-width: 5; }
  50% { stroke-width: 6; }
}
@keyframes accentPulse {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
@keyframes todayPulse {
  0%, 100% { stroke-width: 1.5; }
  50% { stroke-width: 2.5; }
}
svg { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  svg { opacity: 1; }
  * { animation: none !important; }
}
</style>
`;
}

// ============================================================
// Gradient definitions for modern cards
// ============================================================
function getGradients(themeName) {
  const theme = themes[themeName];
  const isDark = themeName === 'dark';

  return `
<defs>
  <!-- Main card gradient -->
  <linearGradient id="cardGradient" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="${theme.card || theme.bg}" />
    <stop offset="100%" stop-color="${isDark ? '#161B22' : '#F6F8FA'}" />
  </linearGradient>

  <!-- Accent gradient -->
  <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="#58A6FF" />
    <stop offset="100%" stop-color="#A371F7" />
  </linearGradient>

  <!-- Text gradient for headlines -->
  <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${theme.text}" />
    <stop offset="100%" stop-color="${theme.secondary}" />
  </linearGradient>

  <!-- Glow effect -->
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
    <feMerge>
      <feMergeNode in="coloredBlur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  </filter>

  <!-- Soft shadow -->
  <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="${isDark ? '#010409' : '#57606A'}" flood-opacity="${isDark ? '0.45' : '0.12'}"/>
  </filter>

  <!-- Language icon gradient -->
  <linearGradient id="langGradient" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#58A6FF" />
    <stop offset="100%" stop-color="#A371F7" />
  </linearGradient>

  <!-- Stats bar gradient -->
  <linearGradient id="statGradient" x1="0%" y1="100%" x2="0%" y2="0%">
    <stop offset="0%" stop-color="#58A6FF" />
    <stop offset="100%" stop-color="#A371F7" />
  </linearGradient>
</defs>
`;
}

// ============================================================
// 1. Header Card - 1280x420
// Modern hero with avatar, name, role, location, and stats badges
// ============================================================
export async function headerCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 420;
  const padding = 60;
  const isDark = themeName === 'dark';

  let inner = '';
  inner += getGradients(themeName);

  // Background pattern - subtle geometric shapes
  const seed = config.github.username.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rng = mulberry32(seed);

  for (let i = 0; i < 30; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const size = 20 + rng() * 60;
    const opacity = isDark ? 0.03 : 0.05;
    const delay = rng() * 2;

    inner += el('circle', {
      cx: x, cy: y, r: size,
      fill: theme.text,
      opacity: opacity,
      style: `animation: iconFloat 4s ease-in-out ${delay}s infinite;`,
    });
  }

  // Avatar area - left side
  const avatarX = padding;
  const avatarY = height / 2;
  const avatarR = 100;

  // Avatar ring
  inner += el('circle', {
    cx: avatarX + avatarR,
    cy: avatarY,
    r: avatarR + 8,
    fill: 'none',
    stroke: 'url(#accentGradient)',
    'stroke-width': 4,
    style: 'animation: fadeInUp 0.8s ease-out 0.2s both, ringBreatheAvatar 3s ease-in-out 1s infinite; filter: url(#glow);',
  });

  // Avatar placeholder (circle with initials)
  inner += el('circle', {
    cx: avatarX + avatarR,
    cy: avatarY,
    r: avatarR,
    fill: 'url(#cardGradient)',
    stroke: theme.border,
    'stroke-width': 2,
    style: 'animation: fadeInUp 0.8s ease-out 0.3s both; filter: url(#softShadow);',
  });

  // Initials in avatar
  inner += el('text', {
    x: avatarX + avatarR,
    y: avatarY + 12,
    'font-family': 'JetBrains Mono',
    'font-size': 48,
    fill: theme.text,
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    'font-weight': 700,
    style: 'animation: fadeInUp 0.8s ease-out 0.4s both;',
  }, 'SEB');

  // Content area - right of avatar
  const contentX = avatarX + avatarR * 2 + 50;
  let contentY = avatarY - 60;

  // Name
  inner += el('text', {
    x: contentX,
    y: contentY,
    'font-family': 'JetBrains Mono',
    'font-size': 42,
    fill: theme.text,
    'font-weight': 700,
    style: 'animation: fadeInUp 0.6s ease-out 0.3s both;',
  }, config.name);
  contentY += 55;

  // Role
  inner += el('text', {
    x: contentX,
    y: contentY,
    'font-family': 'JetBrains Mono',
    'font-size': 20,
    fill: theme.secondary,
    'font-weight': 400,
    style: 'animation: fadeInUp 0.6s ease-out 0.4s both;',
  }, config.role);
  contentY += 40;

  // Location with icon
  inner += el('g', {
    style: 'animation: fadeInUp 0.6s ease-out 0.5s both;',
  }, `
    <circle cx="${contentX}" cy="${contentY - 4}" r="8" fill="url(#accentGradient)" />
    <text x="${contentX + 18}" y="${contentY + 4}" font-family="JetBrains Mono" font-size="16" fill="${theme.secondary}">${config.location}</text>
  `);
  contentY += 40;

  // Stats badges
  const badges = [
    { label: `${data.counts.repos} Repos`, color: '#58A6FF' },
    { label: `${data.counts.stars} Stars`, color: '#A371F7' },
    { label: `${data.counts.commits} Commits`, color: '#3FB950' },
  ];

  badges.forEach((badge, i) => {
    const bx = contentX + i * 180;
    const by = contentY;

    inner += el('g', {
      style: `animation: scaleIn 0.5s ease-out ${0.6 + i * 0.1}s both;`,
    }, `
      <rect x="${bx}" y="${by}" width="160" height="44" rx="22" fill="${theme.card || theme.bg}" stroke="${theme.border}" stroke-width="1" filter="url(#softShadow)" />
      <rect x="${bx}" y="${by}" width="4" height="44" rx="2" fill="${badge.color}" />
      <text x="${bx + 80}" y="${by + 28}" font-family="JetBrains Mono" font-size="14" fill="${theme.text}" text-anchor="middle" font-weight="500">${badge.label}</text>
    `);
  });

  // Username at bottom right
  inner += el('text', {
    x: width - padding,
    y: height - padding,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.secondary,
    'text-anchor': 'end',
    opacity: 0.7,
    style: 'animation: fadeIn 0.6s ease-out 0.8s both;',
  }, `@${config.github.username}`);

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: padding,
      y: height - 20,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = config.name + ' ' + config.role + ' ' + config.location + ' ' + config.github.username + ' ' + badges.map(b => b.label).join(' ');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 2. About Card - 1280x420
// Modern terminal-style about section
// ============================================================
export async function aboutCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 360;
  const padding = 40;
  const isDark = themeName === 'dark';

  let inner = '';
  inner += getGradients(themeName);

  const termX = padding;
  const termY = 32;
  const termW = width - padding * 2;
  const termH = height - termY - 32;
  const headerH = 42;

  inner += el('rect', {
    x: termX, y: termY,
    width: termW, height: termH,
    rx: 16, ry: 16,
    fill: isDark ? '#0D1117' : '#F6F8FA',
    stroke: theme.border,
    'stroke-width': 1,
    filter: 'url(#softShadow)',
    style: 'animation: fadeInUp 0.6s ease-out 0.1s both;',
  });

  inner += el('rect', {
    x: termX, y: termY,
    width: termW, height: headerH,
    rx: 16, ry: 16,
    fill: isDark ? '#161B22' : '#EAEEF2',
  });
  inner += el('rect', {
    x: termX, y: termY + headerH - 10,
    width: termW, height: 10,
    fill: isDark ? '#161B22' : '#EAEEF2',
  });

  const lightColors = ['#FF5F57', '#FEBC2E', '#3FB950'];
  lightColors.forEach((color, i) => {
    inner += el('circle', {
      cx: termX + 20 + i * 18,
      cy: termY + 22,
      r: 6,
      fill: color,
      style: `animation: scaleIn 0.3s ease-out ${0.15 + i * 0.05}s both;`,
    });
  });

  inner += el('text', {
    x: termX + termW / 2,
    y: termY + 27,
    'font-family': 'JetBrains Mono',
    'font-size': 16,
    fill: theme.secondary,
    'text-anchor': 'middle',
    'font-weight': 500,
    style: 'animation: fadeIn 0.4s ease-out 0.3s both;',
  }, 'SEB / about.txt');

  const columnDividerX = 660;
  inner += el('text', {
    x: termX + 36,
    y: termY + 88,
    'font-family': 'JetBrains Mono',
    'font-size': 19,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.4s ease-out 0.4s both;',
  }, '$ cat about.txt');

  let aboutY = termY + 124;
  config.about.forEach((line, i) => {
    const wrappedLines = wrapText(line, 520, 20);
    wrappedLines.forEach((wrappedLine, lineIndex) => {
      inner += el('text', {
        x: termX + 36,
        y: aboutY,
        'font-family': 'JetBrains Mono',
        'font-size': 20,
        fill: theme.text,
        style: `animation: fadeInUp 0.45s ease-out ${0.5 + i * 0.12 + lineIndex * 0.04}s both;`,
      }, wrappedLine);
      aboutY += 31;
    });
  });

  inner += el('line', {
    x1: columnDividerX,
    y1: termY + 62,
    x2: columnDividerX,
    y2: termY + termH - 24,
    stroke: theme.border,
    'stroke-width': 1,
    style: 'animation: fadeIn 0.5s ease-out 0.65s both;',
  });

  inner += el('text', {
    x: columnDividerX + 36,
    y: termY + 88,
    'font-family': 'JetBrains Mono',
    'font-size': 19,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.4s ease-out 0.7s both;',
  }, '$ git status');

  const statusLines = [
    { text: 'On branch main', color: '#3FB950' },
    { text: 'HEAD -> main', color: '#58A6FF' },
    { text: "Your branch is up to date with 'origin/main'.", color: theme.text },
    { text: 'nothing to commit, working tree clean', color: '#3FB950' },
  ];
  statusLines.forEach((line, i) => {
    inner += el('text', {
      x: columnDividerX + 36,
      y: termY + 126 + i * 35,
      'font-family': 'JetBrains Mono',
      'font-size': 17,
      fill: line.color,
      style: `animation: fadeInUp 0.4s ease-out ${0.8 + i * 0.1}s both;`,
    }, line.text);
  });

  inner += el('rect', {
    x: columnDividerX + 420,
    y: termY + 126 + 3 * 35 - 17,
    width: 10,
    height: 18,
    rx: 2,
    fill: '#3FB950',
    style: 'animation: accentPulse 1s steps(2, start) 1.3s infinite;',
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 10,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = config.about.join(' ') + ' cat about.txt git status On branch main HEAD origin main up to date nothing to commit working tree clean';
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 3. Stack Card - 630x420 (half-width)
// Modern grid of technology cards with official icons
// ============================================================
export async function stackCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 450;
  const padding = 24;
  const isDark = themeName === 'dark';

  const { simpleIcons } = await getSimpleIcons();
  const si = simpleIcons || {};

  const ICON_MAP = {
    'html5': 'siHtml5', 'html': 'siHtml5', 'css': 'siCss3', 'css3': 'siCss3',
    'javascript': 'siJavascript', 'react': 'siReact',
    'tailwindcss': 'siTailwindcss', 'tailwind': 'siTailwindcss',
    'python': 'siPython', 'java': 'SI_JAVA', 'sql': 'siMysql',
    'typescript': 'siTypescript', 'rust': 'siRust',
    'cplusplus': 'siCplusplus', 'c++': 'siCplusplus',
    'csharp': 'siDotnet', 'c#': 'siDotnet', 'dotnet': 'siDotnet',
  };

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 44,
    'font-family': 'JetBrains Mono',
    'font-size': 22,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Tech Stack');

  // Subtitle
  inner += el('text', {
    x: padding,
    y: 70,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, `${config.stack.length} technologies • ${config.stack.filter(s => s.level === 'advanced').length} advanced`);

  // Grid layout
  const cols = 4;
  const rows = 3;
  const tileW = (width - padding * 2 - (cols - 1) * 16) / cols;
  const tileH = (height - 100 - (rows - 1) * 16) / rows;
  const startY = 95;

  config.stack.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padding + col * (tileW + 16);
    const y = startY + row * (tileH + 16);
    const delay = 0.15 + i * 0.06;
    const langColor = getLanguageColor(item.name);

    // Tile background
    inner += el('rect', {
      x, y,
      width: tileW,
      height: tileH,
      rx: 16, ry: 16,
      fill: theme.card || theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      filter: 'url(#softShadow)',
      style: `animation: scaleIn 0.4s ease-out ${delay}s both; transition: transform 0.2s ease;`,
    });

    // Color accent bar at top
    inner += el('rect', {
      x, y,
      width: tileW,
      height: 4,
      rx: 16, ry: 0,
      fill: langColor,
      style: `animation: fadeIn 0.6s ease-out ${delay + 0.2}s both, accentPulse 3.5s ease-in-out ${delay + 1}s infinite;`,
    });

    // Icon
    const iconKey = ICON_MAP[item.slug.toLowerCase()] || ICON_MAP[item.name.toLowerCase()];
    let iconPath = null;
    if (iconKey && INLINE_ICONS[iconKey]) {
      iconPath = INLINE_ICONS[iconKey];
    } else if (iconKey) {
      iconPath = getIconPath(si, iconKey);
    }
    const iconSize = 40;
    const iconX = x + (tileW - iconSize) / 2;
    const iconY = y + 20;

    if (iconPath) {
      inner += el('g', {
        transform: `translate(${iconX}, ${iconY}) scale(0.8)`,
        style: `animation: iconFloat 3s ease-in-out ${delay + 0.5}s infinite;`,
      }, el('path', {
        d: iconPath,
        fill: langColor,
      }));
    } else {
      // Fallback: first letter
      inner += el('text', {
        x: x + tileW / 2,
        y: y + 45,
        'font-family': 'JetBrains Mono',
        'font-size': 28,
        fill: langColor,
        'text-anchor': 'middle',
        'font-weight': 700,
        style: `animation: fadeInUp 0.4s ease-out ${delay + 0.2}s both;`,
      }, item.name[0]);
    }

    // Name
    inner += el('text', {
      x: x + tileW / 2,
      y: y + tileH - 18,
      'font-family': 'JetBrains Mono',
      'font-size': 13,
      fill: theme.text,
      'text-anchor': 'middle',
      'font-weight': 500,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.15}s both;`,
    }, item.name);

    // Level badge
    const levelColors = { beginner: '#D29922', intermediate: '#3FB950', advanced: '#F85149' };
    const levelColor = levelColors[item.level] || levelColors.intermediate;
    inner += el('g', {
      transform: `translate(${x + tileW - 8}, ${y + 8})`,
      style: `animation: scaleIn 0.3s ease-out ${delay + 0.3}s both;`,
    }, `
      <rect x="-36" y="0" width="36" height="18" rx="9" fill="${levelColor}" opacity="0.2" />
      <text x="-18" y="12" font-family="JetBrains Mono" font-size="9" fill="${levelColor}" text-anchor="middle" font-weight="600">${item.level.toUpperCase()}</text>
    `);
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
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = config.stack.map(s => s.name).join(' ') + ' tech stack';
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 4. Stats Card - 630x420 (half-width)
// Modern stat cards with animated progress rings
// ============================================================
export function statsCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 270;
  const padding = 24;

  const stats = [
    { label: 'Repositories', value: data.counts.repos, icon: 'repo', color: '#58A6FF', max: 100 },
    { label: 'Stars Earned', value: data.counts.stars, icon: 'star', color: '#A371F7', max: 500 },
    { label: 'Commits', value: data.counts.commits, icon: 'commit', color: '#3FB950', max: 1000 },
    { label: 'Pull Requests', value: data.counts.prs, icon: 'pr', color: '#3FB950', max: 200 },
    { label: 'Issues', value: data.counts.issues, icon: 'issue', color: '#D29922', max: 100 },
    { label: 'Contributions', value: data.contributions.total, icon: 'contrib', color: '#F0883E', max: 2000 },
  ];

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 36,
    'font-family': 'JetBrains Mono',
    'font-size': 24,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Statistics');

  inner += el('text', {
    x: padding,
    y: 59,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, 'A quick look at my GitHub activity');

  const cols = 3;
  const cardGap = 12;
  const cardW = (width - padding * 2 - cardGap * (cols - 1)) / cols;
  const cardH = 76;
  const startY = 82;

  stats.forEach((stat, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padding + col * (cardW + cardGap);
    const y = startY + row * (cardH + cardGap);
    const delay = 0.15 + i * 0.08;
    const pct = Math.min(100, (stat.value / stat.max) * 100);
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - pct / 100);
    const cx = x + cardW - 30;
    const cy = y + cardH / 2;
    const ringAnimation = `ringDraw${i}`;

    inner += `<style>@keyframes ${ringAnimation} { from { stroke-dashoffset: ${circumference}; } to { stroke-dashoffset: ${offset}; } }</style>`;

    inner += el('rect', {
      x, y,
      width: cardW,
      height: cardH,
      rx: 12, ry: 12,
      fill: theme.card || theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      filter: 'url(#softShadow)',
      style: `animation: scaleIn 0.4s ease-out ${delay}s both;`,
    });

    inner += el('rect', {
      x,
      y: y + 12,
      width: 3,
      height: cardH - 24,
      rx: 2,
      fill: stat.color,
      style: `animation: fadeIn 0.4s ease-out ${delay + 0.1}s both, accentPulse 3s ease-in-out ${delay + 1}s infinite;`,
    });

    inner += el('circle', {
      cx, cy, r: radius,
      fill: 'none',
      stroke: theme.border,
      'stroke-width': 5,
      style: `animation: fadeIn 0.5s ease-out ${delay + 0.1}s both;`,
    });

    inner += el('circle', {
      cx, cy, r: radius,
      fill: 'none',
      stroke: stat.color,
      'stroke-width': 5,
      'stroke-linecap': 'round',
      'stroke-dasharray': circumference,
      'stroke-dashoffset': offset,
      transform: `rotate(-90 ${cx} ${cy})`,
      style: `animation: ${ringAnimation} 1s ease-out ${delay + 0.2}s both, ringBreatheSmall 3s ease-in-out ${delay + 1.3}s infinite;`,
    });

    inner += el('text', {
      x: x + 14,
      y: y + 36,
      'font-family': 'JetBrains Mono',
      'font-size': 25,
      fill: theme.text,
      'font-weight': 700,
      style: `animation: fadeInUp 0.5s ease-out ${delay + 0.3}s both;`,
    }, stat.value.toLocaleString());

    inner += el('text', {
      x: x + 14,
      y: y + 59,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      'font-weight': 500,
      style: `animation: fadeInUp 0.5s ease-out ${delay + 0.35}s both;`,
    }, stat.label);

    inner += el('text', {
      x: cx,
      y: cy + 3,
      'font-family': 'JetBrains Mono',
      'font-size': 8,
      fill: stat.color,
      'text-anchor': 'middle',
      'font-weight': 600,
      style: `animation: fadeIn 0.5s ease-out ${delay + 0.4}s both;`,
    }, `${Math.round(pct)}%`);
  });

  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 5,
      'font-family': 'JetBrains Mono',
      'font-size': 9,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = stats.map(s => s.label + ' ' + s.value).join(' ');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 5. Languages Card - 630x420 (half-width)
// Modern language breakdown with official icons
// ============================================================
export async function languagesCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 24;
  const isDark = themeName === 'dark';

  const { simpleIcons } = await getSimpleIcons();
  const si = simpleIcons || {};

  const total = data.languages.reduce((a, l) => a + l.size, 0);
  const langData = data.languages
    .map(l => ({ ...l, pct: Math.round((l.size / total) * 100) }))
    .sort((a, b) => b.pct - a.pct);

  const LANG_ICON_MAP = {
    'javascript': 'siJavascript', 'typescript': 'siTypescript',
    'python': 'siPython', 'rust': 'siRust', 'java': 'SI_JAVA',
    'cplusplus': 'siCplusplus', 'c++': 'siCplusplus', 'c': 'siC',
    'css': 'siCss3', 'css3': 'siCss3', 'html': 'siHtml5', 'html5': 'siHtml5',
    'sql': 'siMysql', 'mysql': 'siMysql', 'go': 'siGolang',
    'csharp': 'siDotnet', 'c#': 'siDotnet', 'dotnet': 'siDotnet',
  };

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 44,
    'font-family': 'JetBrains Mono',
    'font-size': 22,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Languages');

  inner += el('text', {
    x: padding,
    y: 70,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, `All ${langData.length} languages • ${total.toLocaleString()} bytes`);

  // Language rows
  const rowH = 30;
  const startY = 95;
  const maxBarW = width - padding * 2 - 140;

  langData.forEach((lang, i) => {
    const y = startY + i * rowH;
    const delay = 0.15 + i * 0.06;
    const langColor = getLanguageColor(lang.name);
    const barW = (lang.pct / 100) * maxBarW;
    const iconKey = LANG_ICON_MAP[lang.name.toLowerCase()];
    let iconPath = null;
    if (iconKey && INLINE_ICONS[iconKey]) {
      iconPath = INLINE_ICONS[iconKey];
    } else if (iconKey) {
      iconPath = getIconPath(si, iconKey);
    }

    // Row background (hover effect area)
    inner += el('rect', {
      x: padding, y: y - 4,
      width: width - padding * 2, height: rowH - 4,
      rx: 8, ry: 8,
      fill: 'transparent',
      style: `animation: fadeInUp 0.4s ease-out ${delay}s both;`,
    });

    // Language icon
    const iconX = padding + 12;
    const iconY = y + 12;
    if (iconPath) {
      inner += el('g', {
        transform: `translate(${iconX}, ${iconY}) scale(0.6)`,
        style: `animation: scaleIn 0.3s ease-out ${delay + 0.1}s both;`,
      }, el('path', {
        d: iconPath,
        fill: langColor,
      }));
    } else {
      inner += el('circle', {
        cx: iconX + 8, cy: iconY + 8, r: 8,
        fill: langColor,
        style: `animation: scaleIn 0.3s ease-out ${delay + 0.1}s both;`,
      });
    }

    // Language name
    inner += el('text', {
      x: padding + 44,
      y: y + 20,
      'font-family': 'JetBrains Mono',
      'font-size': 13,
      fill: theme.text,
      'font-weight': 500,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.05}s both;`,
    }, lang.name);

    // Progress bar background
    const barX = padding + 140;
    const barY = y + 4;
    const barH = 12;
    inner += el('rect', {
      x: barX, y: barY,
      width: maxBarW, height: barH,
      rx: 6, ry: 6,
      fill: theme.border,
      style: `animation: fadeIn 0.4s ease-out ${delay + 0.1}s both;`,
    });

    // Progress bar foreground
    inner += el('rect', {
      x: barX, y: barY,
      width: barW, height: barH,
      rx: 6, ry: 6,
      fill: langColor,
      style: `transform-box: fill-box; transform-origin: left center; animation: barGrow 0.8s ease-out ${delay + 0.2}s both;`,
    });

    // Percentage
    inner += el('text', {
      x: width - padding,
      y: y + 20,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      'text-anchor': 'end',
      'font-weight': 600,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.15}s both;`,
    }, `${lang.pct}%`);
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
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = langData.map(l => l.name + ' ' + l.pct).join(' ');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 6. Streak Card - 1280x420 (full-width)
// Modern contribution calendar with streak highlights
// ============================================================
export function streakCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 286;
  const padding = 40;
  const isDark = themeName === 'dark';

  const calendar = data.contributions.calendar;
  const currentStreak = data.contributions.currentStreak.count;
  const longestStreak = data.contributions.longestStreak.count;
  const total = data.contributions.total;

  const firstDate = calendar.length
    ? new Date(`${calendar[0].date}T00:00:00Z`)
    : new Date();
  const dayOffset = (firstDate.getUTCDay() + 6) % 7;
  const weeks = Math.ceil((calendar.length + dayOffset) / 7);
  const days = 7;
  const squareSize = 13;
  const gap = 4;
  const pitch = squareSize + gap;
  const startX = 70;
  const startY = 90;

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 38,
    'font-family': 'JetBrains Mono',
    'font-size': 24,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Contribution calendar');

  inner += el('text', {
    x: padding,
    y: 61,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, `${total.toLocaleString()} contributions · last 12 months`);

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  dayLabels.forEach((label, day) => {
    if (day % 2 === 0) {
      inner += el('text', {
        x: startX - 12,
        y: startY + day * pitch + squareSize / 2 + 4,
        'font-family': 'JetBrains Mono',
        'font-size': 11,
        fill: theme.secondary,
        'text-anchor': 'end',
        style: 'animation: fadeIn 0.4s ease-out 0.3s both;',
      }, label);
    }
  });

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = '';
  let lastMonthX = -Infinity;
  calendar.forEach((day, idx) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const monthKey = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    if (monthKey === lastMonth) return;
    lastMonth = monthKey;

    const week = Math.floor((idx + dayOffset) / 7);
    const x = startX + week * pitch;
    if (x - lastMonthX < 34) return;
    lastMonthX = x;

    inner += el('text', {
      x,
      y: startY - 13,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      style: 'animation: fadeIn 0.4s ease-out 0.35s both;',
    }, monthNames[date.getUTCMonth()]);
  });

  const legendY = startY + days * pitch + 16;
  const legendLabels = ['No activity', '1-3', '4-6', '7-9', '10+'];
  theme.squares.forEach((color, i) => {
    const lx = startX + i * 112;
    inner += el('rect', {
      x: lx, y: legendY,
      width: 13, height: 13,
      rx: 2, ry: 2,
      fill: color,
      stroke: theme.border,
      'stroke-width': 0.5,
      style: `animation: fadeInUp 0.3s ease-out ${0.4 + i * 0.05}s both;`,
    });
    inner += el('text', {
      x: lx + 19,
      y: legendY + 11,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
    }, legendLabels[i]);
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
    const position = idx + dayOffset;
    const week = Math.floor(position / 7);
    const dayOfWeek = position % 7;
    const x = startX + week * pitch;
    const y = startY + dayOfWeek * pitch;

    let level = 0;
    if (day.count > 0) {
      level = Math.min(4, Math.ceil(day.count / 3));
    }

    const inCurrentStreak = idx >= streakStartIdx && idx <= streakEndIdx && day.count > 0;
    const inLongestStreak = longestStart >= 0 && idx >= longestStart && idx <= longestEnd && day.count > 0;
    const outline = inCurrentStreak
      ? (isDark ? '#58A6FF' : '#0969DA')
      : inLongestStreak
        ? (isDark ? '#A371F7' : '#8250DF')
        : 'none';
    const delay = Math.min(idx * 0.002, 0.8);
    const isToday = idx === calendar.length - 1 && day.count > 0;

    inner += el('rect', {
      x, y,
      width: squareSize,
      height: squareSize,
      fill: theme.squares[level],
      rx: 2, ry: 2,
      stroke: outline,
      'stroke-width': outline === 'none' ? 0 : 1.5,
      'data-date': day.date,
      'data-count': day.count,
      'aria-label': `${day.date}: ${day.count} contributions`,
      style: `animation: scaleIn 0.2s ease-out ${delay}s both${isToday ? ', todayPulse 3s ease-in-out 1.5s infinite' : ''};`,
    });
  });

  const statsX = startX + weeks * pitch + 30;
  const statsWidth = width - statsX - padding;

  inner += el('line', {
    x1: statsX - 16,
    y1: 82,
    x2: statsX - 16,
    y2: 244,
    stroke: theme.border,
    'stroke-width': 1,
    style: 'animation: fadeIn 0.5s ease-out 0.4s both;',
  });

  inner += el('text', {
    x: statsX,
    y: 129,
    'font-family': 'JetBrains Mono',
    'font-size': 42,
    fill: theme.text,
    'font-weight': 700,
    style: 'animation: fadeInUp 0.6s ease-out 0.5s both;',
  }, String(total));
  inner += el('text', {
    x: statsX,
    y: 153,
    'font-family': 'JetBrains Mono',
    'font-size': 13,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.6s ease-out 0.55s both;',
  }, 'total contributions');

  [
    { label: 'Current streak', value: `${currentStreak} days`, color: isDark ? '#58A6FF' : '#0969DA' },
    { label: 'Longest streak', value: `${longestStreak} days`, color: isDark ? '#A371F7' : '#8250DF' },
  ].forEach((stat, i) => {
    const y = 172 + i * 42;
    inner += el('rect', {
      x: statsX,
      y,
      width: statsWidth,
      height: 34,
      rx: 9,
      fill: theme.card || theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      style: `animation: scaleIn 0.4s ease-out ${0.65 + i * 0.1}s both;`,
    });
    inner += el('text', {
      x: statsX + 10,
      y: y + 22,
      'font-family': 'JetBrains Mono',
      'font-size': 11,
      fill: theme.secondary,
      style: `animation: fadeInUp 0.4s ease-out ${0.7 + i * 0.1}s both;`,
    }, stat.label);
    inner += el('text', {
      x: statsX + statsWidth - 10,
      y: y + 22,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: stat.color,
      'text-anchor': 'end',
      'font-weight': 600,
      style: `animation: fadeInUp 0.4s ease-out ${0.75 + i * 0.1}s both;`,
    }, stat.value);
  });

  // Sample data label
  if (data.sample) {
    inner += el('text', {
      x: width - padding,
      y: height - 8,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.secondary,
      'text-anchor': 'end',
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = `contributions ${total} streak ${currentStreak} longest ${longestStreak}`;
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 7. Projects Card - 630x420 (half-width)
// Modern project showcase cards
// ============================================================
export function projectsCard(index, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 24;
  const isDark = themeName === 'dark';

  const projects = config.projects;

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 44,
    'font-family': 'JetBrains Mono',
    'font-size': 22,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Featured Projects');

  inner += el('text', {
    x: padding,
    y: 70,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, `${projects.length} repositories • open links in README`);

  // 2x2 grid
  const cardW = (width - padding * 2 - 16) / 2;
  const cardH = (height - 100 - 16) / 2;

  projects.forEach((proj, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = padding + col * (cardW + 16);
    const y = 95 + row * (cardH + 16);
    const delay = 0.15 + i * 0.1;
    const langColor = getLanguageColor(proj.language);

    // Card background
    inner += el('rect', {
      x, y,
      width: cardW,
      height: cardH,
      rx: 16, ry: 16,
      fill: theme.card || theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      filter: 'url(#softShadow)',
      style: `animation: scaleIn 0.4s ease-out ${delay}s both;`,
    });

    // Language color accent top bar
    inner += el('rect', {
      x, y,
      width: cardW,
      height: 4,
      rx: 16, ry: 0,
      fill: langColor,
      style: `animation: fadeIn 0.6s ease-out ${delay + 0.2}s both, accentPulse 3.5s ease-in-out ${delay + 1}s infinite;`,
    });

    let textY = y + 30;

    // Project name
    inner += el('text', {
      x: x + 20,
      y: textY,
      'font-family': 'JetBrains Mono',
      'font-size': 16,
      fill: theme.text,
      'font-weight': 600,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.1}s both;`,
    }, proj.name);
    textY += 28;

    // Description (wrapped)
    const descLines = wrapText(proj.description, cardW - 40, 12);
    descLines.slice(0, 3).forEach((line, li) => {
      inner += el('text', {
        x: x + 20,
        y: textY,
        'font-family': 'JetBrains Mono',
        'font-size': 12,
        fill: theme.secondary,
        style: `animation: fadeInUp 0.4s ease-out ${delay + 0.15 + li * 0.05}s both;`,
      }, line);
      textY += 18;
    });
    textY += 12;

    // Language badge
    inner += el('g', {
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.3}s both;`,
    }, `
      <circle cx="${x + 20 + 6}" cy="${textY - 4}" r="6" fill="${langColor}" />
      <text x="${x + 40}" y="${textY + 3}" font-family="JetBrains Mono" font-size="11" fill="${theme.text}" font-weight="500">${proj.language}</text>
    `);
    textY += 24;

    // Tags
    const tagsText = proj.tags.slice(0, 3).join(' · ');
    inner += el('text', {
      x: x + 20,
      y: textY,
      'font-family': 'JetBrains Mono',
      'font-size': 10,
      fill: theme.secondary,
      opacity: 0.8,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.35}s both;`,
    }, tagsText);

    // Link indicator
    inner += el('g', {
      transform: `translate(${x + cardW - 50}, ${y + cardH - 40})`,
      style: `animation: fadeIn 0.4s ease-out ${delay + 0.4}s both; opacity: 0.6;`,
    }, `
      <rect x="0" y="0" width="40" height="40" rx="8" fill="${theme.border}" />
      <path d="M10 20 L18 28 L30 12" stroke="${theme.text}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    `);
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
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = projects.map(p => p.name + ' ' + p.language).join(' ');
  return embedFont(svg, subsetText, theme);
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
// Modern social links with platform icons
// ============================================================
export function linksCard(index, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 630;
  const height = 420;
  const padding = 24;
  const isDark = themeName === 'dark';

  const links = config.links;

  let inner = '';
  inner += getGradients(themeName);

  // Header
  inner += el('text', {
    x: padding,
    y: 44,
    'font-family': 'JetBrains Mono',
    'font-size': 22,
    fill: theme.text,
    'font-weight': 600,
    style: 'animation: fadeInUp 0.5s ease-out 0.1s both;',
  }, 'Connect');

  inner += el('text', {
    x: padding,
    y: 70,
    'font-family': 'JetBrains Mono',
    'font-size': 12,
    fill: theme.secondary,
    style: 'animation: fadeInUp 0.5s ease-out 0.2s both;',
  }, `${links.length} platforms • Open to collaboration`);

  // Platform colors and icons (inline SVG paths for common platforms)
  const platformData = {
    'Instagram': { color: '#E1306C', icon: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z' },
    'GitHub': { color: '#24292E', icon: 'M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z' },
    'LinkedIn': { color: '#0077B5', icon: 'M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z' },
    'Email': { color: '#EA4335', icon: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z' },
  };

  const btnW = width - padding * 2;
  const btnH = 64;
  const gap = 16;
  const startY = 95;

  links.forEach((link, i) => {
    const y = startY + i * (btnH + gap);
    const delay = 0.15 + i * 0.08;
    const platform = platformData[link.label] || { color: theme.text, icon: '' };
    const cleanUrl = link.url.replace(/^https?:\/\//, '').replace(/^mailto:/, '');

    // Button background
    inner += el('rect', {
      x: padding, y,
      width: btnW, height: btnH,
      rx: 16, ry: 16,
      fill: theme.card || theme.bg,
      stroke: theme.border,
      'stroke-width': 1,
      filter: 'url(#softShadow)',
      style: `animation: scaleIn 0.4s ease-out ${delay}s both;`,
    });

    // Platform color accent left bar
    inner += el('rect', {
      x: padding, y,
      width: 5, height: btnH,
      rx: 16, ry: 0,
      fill: platform.color,
      style: `animation: fadeIn 0.5s ease-out ${delay + 0.1}s both, accentPulse 3.5s ease-in-out ${delay + 1}s infinite;`,
    });

    // Platform icon
    if (platform.icon) {
      inner += el('path', {
        d: platform.icon,
        fill: platform.color,
        transform: `translate(${padding + 20}, ${y + 16}) scale(0.5)`,
        style: `animation: fadeInUp 0.4s ease-out ${delay + 0.15}s both;`,
      });
    }

    // Label
    inner += el('text', {
      x: padding + 55,
      y: y + btnH / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 18,
      fill: theme.text,
      'dominant-baseline': 'middle',
      'font-weight': 600,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.1}s both;`,
    }, link.label);

    // URL
    inner += el('text', {
      x: width - padding - 20,
      y: y + btnH / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 12,
      fill: theme.secondary,
      'text-anchor': 'end',
      'dominant-baseline': 'middle',
      opacity: 0.7,
      style: `animation: fadeInUp 0.4s ease-out ${delay + 0.2}s both;`,
    }, cleanUrl);

    // Arrow indicator
    inner += el('path', {
      d: 'M0 0 L8 10 L0 20',
      stroke: theme.secondary,
      'stroke-width': 2,
      fill: 'none',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      transform: `translate(${width - padding - 55}, ${y + btnH / 2 - 10})`,
      opacity: 0.5,
      style: `animation: fadeIn 0.4s ease-out ${delay + 0.25}s both;`,
    });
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
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = links.map(l => l.label + ' ' + l.url).join(' ');
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 9. Footer Card - 1280x120
// Modern footer with animated git command
// ============================================================
export function footerCard(data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 120;
  const isDark = themeName === 'dark';

  let inner = '';
  inner += getGradients(themeName);

  // Centered git command
  const cmd = 'git push origin main';
  const cmdX = width / 2;
  const cmdY = height / 2 - 8;

  // Animated typing effect
  inner += el('text', {
    x: cmdX,
    y: cmdY,
    'font-family': 'JetBrains Mono',
    'font-size': 28,
    fill: theme.text,
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    'font-weight': 500,
    style: 'animation: fadeInUp 0.6s ease-out 0.2s both;',
  }, cmd);

  // Status message
  inner += el('text', {
    x: cmdX,
    y: cmdY + 40,
    'font-family': 'JetBrains Mono',
    'font-size': 14,
    fill: '#3FB950',
    'text-anchor': 'middle',
    'font-weight': 500,
    style: 'animation: fadeInUp 0.6s ease-out 0.6s both;',
  }, 'Everything up-to-date');

  // Animated progress dots
  const dotCount = 12;
  const dotSize = 6;
  const dotGap = 12;
  const totalW = dotCount * (dotSize + dotGap) - dotGap;
  const startX = (width - totalW) / 2;
  const dotY = height - 20;

  for (let i = 0; i < dotCount; i++) {
    const x = startX + i * (dotSize + dotGap);
    const delay = i * 0.1;
    inner += el('circle', {
      cx: x, cy: dotY, r: dotSize,
      fill: theme.text,
      opacity: 0.3,
      style: `animation: scaleIn 0.3s ease-out ${delay}s both, pulse 2s ease-in-out ${delay + 1}s infinite;`,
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
      opacity: 0.6,
    }, 'Sample data');
  }

  const svg = cardShell(width, height, theme, inner + cardAnimationStyles());
  const subsetText = cmd + ' Everything up-to-date';
  return embedFont(svg, subsetText, theme);
}

// ============================================================
// 10. Divider Card - 1280x60
// Clean section divider
// ============================================================
export function dividerCard(text, data, config, themeName = 'light') {
  const theme = themes[themeName];
  const width = 1280;
  const height = 60;
  const padding = 40;

  let inner = '';
  inner += getGradients(themeName);

  inner += el('g', {},
    el('line', {
      x1: padding,
      y1: height / 2,
      x2: width - padding,
      y2: height / 2,
      stroke: theme.border,
      'stroke-width': 1,
      'stroke-dasharray': '8,4',
    }),
    el('rect', {
      x: width / 2 - 100,
      y: height / 2 - 18,
      width: 200,
      height: 36,
      rx: 8, ry: 8,
      fill: theme.card || theme.bg,
    }),
    el('text', {
      x: width / 2,
      y: height / 2 + 5,
      'font-family': 'JetBrains Mono',
      'font-size': 13,
      fill: theme.secondary,
      'text-anchor': 'middle',
      'font-weight': 600,
    }, text.toUpperCase())
  );

  return cardShell(width, height, theme, inner + cardAnimationStyles());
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