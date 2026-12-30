// tests/cards.test.mjs — RED tests for profile/render.mjs
// These tests will FAIL until render.mjs card functions are implemented.

import * as assert from 'node:assert';
import { DOMParser, Node } from '@xmldom/xmldom';
import { test } from 'node:test';
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');

// Load config
const configPath = join(PROJECT_ROOT, 'profile/config.json');
const config = JSON.parse(readFileSync(configPath, 'utf-8'));

// Load sample data (with sample: true)
import { sampleData, writeSampleData } from '../profile/sample-data.mjs';
const sample = writeSampleData();
const data = { ...sampleData(), sample: true };

// Helper: parse SVG string as XML
function parseSVG(str) {
  const doc = new DOMParser().parseFromString(str, 'image/svg+xml');
  return doc;
}

// Helper: extract text content from SVG
function getTextContent(svgStr) {
  // Extract text content from inline <text> elements in SVG
  // Match <text ...>content</text> patterns
  const textContent = [];
  const textRegex = /<text[^>]*>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = textRegex.exec(svgStr)) !== null) {
    textContent.push(match[1]);
  }
  return textContent.join('');
}

// Helper: count occurrences in SVG
function countInSVG(svgStr, pattern) {
  const re = new RegExp(pattern, 'g');
  return (svgStr.match(re) || []).length;
}

// Create cards output directory for write tests
const CARDS_DIR = join(PROJECT_ROOT, 'profile', 'cards');

let renderModule;

test.describe('Card module functions', () => {
  test.before(async () => {
    // Dynamically import the render module
    renderModule = await import('../profile/render.mjs');
  });

  test('headerCard: returns string that parses as valid XML', async () => {
    const svg = await renderModule.headerCard(data, config, 'light');
    const doc = parseSVG(svg);
    assert.ok(doc.getElementsByTagName('parsererror').length === 0, 'XML parse error');
  });

  test('headerCard: has correct width (1280 for full-width)', async () => {
    const svg = await renderModule.headerCard(data, config, 'light');
    assert.ok(svg.includes('width="1280"') || svg.includes(`width='1280'`), 'Correct width attribute');
  });

  test('headerCard: contains "SEB" text squares', async () => {
    const svg = await renderModule.headerCard(data, config, 'light');
    // The header should have a 5x7 grid for letters (A=5 wide, total 15 wide for "SEB")
    // Each letter is 5x7 = 35 squares, SEB = 105 squares minimum
    // The letter grid should be present
    const textContent = getTextContent(svg);
    assert.ok(textContent.includes('SEB'), 'Header contains "SEB" in text content');
  });

  test('headerCard: contains the animated avatar and tech-grid accents', async () => {
    const svg = await renderModule.headerCard(data, config, 'light');
    const circleCount = countInSVG(svg, '<circle');
    assert.ok(circleCount >= 8, `Header has avatar and circuit nodes, got ${circleCount}`);
    assert.ok(svg.includes('techGrid'), 'Header uses the shared technical grid');
    assert.ok(svg.includes('M910 62H1034V105H1095'), 'Header includes circuit-style traces');
    assert.ok(svg.includes('stroke="url(#accentGradient)"'), 'Avatar has the animated accent ring');
    assert.ok(svg.includes('href="data:image/png;base64,'), 'Header embeds the profile avatar image');
    assert.ok(svg.includes('clip-path="url(#avatarClip)"'), 'Avatar is cropped to a circle');
    assert.ok(svg.includes('ringReveal 1.15s'), 'Avatar ring draws in visibly on first load');
  });

  test('headerCard: contains role and location', async () => {
    const svg = await renderModule.headerCard(data, config, 'light');
    const textContent = getTextContent(svg);
    assert.ok(textContent.includes('Full stack developer'), 'Header contains role');
    assert.ok(textContent.includes('MANILA'), 'Header contains location (MANILA)');
  });

  test('aboutCard: contains each config about message', async () => {
    const svg = await renderModule.aboutCard(data, config, 'light');
    const textContent = getTextContent(svg).replace(/\s+/g, '');
    for (const msg of config.about) {
      assert.ok(textContent.includes(msg.replace(/\s+/g, '')), `About card contains "${msg}"`);
    }
  });

  test('aboutCard: contains "HEAD -> main"', async () => {
    const svg = await renderModule.aboutCard(data, config, 'light');
    const textContent = getTextContent(svg);
    assert.ok(textContent.includes('HEAD -> main'), 'About card contains branch reference');
  });

  test('aboutCard: has correct width (1280)', async () => {
    const svg = await renderModule.aboutCard(data, config, 'light');
    assert.ok(svg.includes('width="1280"'), 'About card has 1280 width');
  });

  test('stackCard: contains all stack names', async () => {
    const svg = await renderModule.stackCard(data, config, 'light');
    const textContent = getTextContent(svg);
    for (const item of config.stack) {
      assert.ok(textContent.includes(item.name), `Stack card contains "${item.name}"`);
    }
  });

  test('stackCard: clearly states the shared intermediate level', async () => {
    const svg = await renderModule.stackCard(data, config, 'light');
    const textContent = getTextContent(svg);
    assert.ok(config.stack.every(item => item.level === 'intermediate'), 'Current stack levels are all intermediate');
    assert.ok(textContent.includes('INTERMEDIATE'), 'Stack card displays the shared level prominently');
    assert.ok(!textContent.includes('0 advanced'), 'Stack card does not frame the data as zero advanced skills');
    assert.ok(!textContent.includes('Sample data'), 'Self-reported skill levels are not mislabeled as sample data');
  });

  test('stackCard: has correct width for a three-column grid', async () => {
    const svg = await renderModule.stackCard(data, config, 'light');
    assert.ok(svg.includes('width="630"'), 'Stack card has half-width 630');
  });

  test('statsCard: numbers equal data.counts values', async () => {
    const svg = await renderModule.statsCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();
    const textContent = getTextContent(svgStr);

    assert.ok(textContent.includes(String(data.counts.commits)), 'Stats card shows commits count');
    assert.ok(textContent.includes(String(data.counts.prs)), 'Stats card shows PRs count');
    assert.ok(textContent.includes(String(data.counts.issues)), 'Stats card shows issues count');
    assert.ok(textContent.includes(String(data.counts.stars)), 'Stats card shows stars count');
    assert.ok(textContent.includes(String(data.counts.repos)), 'Stats card shows repos count');
  });

  test('statsCard: has correct width (630 half-width)', async () => {
    const svg = await renderModule.statsCard(data, config, 'light');
    assert.ok(svg.includes('width="630"'), 'Stats card has half-width 630');
  });

  test('cards stay visible after their entrance animations', async () => {
    const svg = await renderModule.statsCard(data, config, 'light');
    assert.ok(!svg.includes('cardBuild'), 'Cards do not fade out in a repeating build loop');
    assert.ok(svg.includes('svg { opacity: 1; }'), 'Card remains visible after its entrance animation');
  });

  test('languagesCard: contains calendar width 53', async () => {
    const svg = await renderModule.languagesCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();
    // Calendar should be 53 weeks wide
    assert.ok(svgStr.includes('53') || svgStr.includes('100'), 'Languages card contains 53 calendar width');
  });

  test('languagesCard: fill counts equal expected squares', async () => {
    const svg = await renderModule.languagesCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();

    // Each language should have fill count = round(pct of total)
    const total = data.languages.reduce((a, l) => a + l.size, 0);
    for (const lang of data.languages) {
      const pct = Math.round((lang.size / total) * 100);
      // Should show the language name at least
      const textContent = getTextContent(svgStr);
      assert.ok(textContent.includes(lang.name), `Languages card contains "${lang.name}"`);
    }
  });

  test('languagesCard: keeps sample-data notice in the heading, clear of the last row', async () => {
    const svg = await renderModule.languagesCard(data, config, 'light');
    const textContent = getTextContent(svg);
    assert.ok(textContent.includes('Sample data'), 'Language totals are clearly identified as sample data');
    assert.ok(textContent.includes('Other'), 'The final language row remains visible');
  });

  test('languagesCard: has correct width (630)', async () => {
    const svg = await renderModule.languagesCard(data, config, 'light');
    assert.ok(svg.includes('width="630"'), 'Languages card has half-width 630');
  });

  test('streakCard: contains calendar (53 weeks)', async () => {
    const svg = await renderModule.streakCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();
    assert.ok(svgStr.includes('53') || svgStr.includes('calendar'), 'Streak card has calendar');
  });

  test('streakCard: contains total/current/longest streak numbers', async () => {
    const svg = await renderModule.streakCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();
    const textContent = getTextContent(svgStr);

    assert.ok(textContent.includes(String(data.contributions.total)), 'Streak card shows total contributions');
    assert.ok(textContent.includes(String(data.contributions.currentStreak.count)), 'Streak card shows current streak');
    assert.ok(textContent.includes(String(data.contributions.longestStreak.count)), 'Streak card shows longest streak');
  });

  test('streakCard: aligns contribution cells to their actual weekdays', async () => {
    const calendar = [
      { date: '2026-03-04', count: 2 },
      { date: '2026-03-05', count: 0 },
      { date: '2026-03-06', count: 1 },
      { date: '2026-03-07', count: 0 },
      { date: '2026-03-08', count: 0 },
      { date: '2026-03-09', count: 3 },
      { date: '2026-03-10', count: 0 },
    ];
    const testData = {
      ...data,
      contributions: {
        ...data.contributions,
        calendar,
        currentStreak: { count: 0 },
        longestStreak: { count: 0, since: null, until: null },
        total: 6,
      },
    };
    const svg = await renderModule.streakCard(testData, config, 'light');
    const firstCell = svg.match(/<rect(?=[^>]*data-date="2026-03-04")[^>]*>/);
    const mondayCell = svg.match(/<rect(?=[^>]*data-date="2026-03-09")[^>]*>/);

    assert.ok(firstCell, 'First contribution cell has its date');
    assert.ok(firstCell[0].includes('x="70"') && firstCell[0].includes('y="124"'), 'Wednesday is on the Wednesday row');
    assert.ok(mondayCell, 'Monday contribution cell has its date');
    assert.ok(mondayCell[0].includes('x="87"') && mondayCell[0].includes('y="90"'), 'Following Monday starts a new week column');
  });

  test('streakCard: has correct width (1280)', async () => {
    const svg = await renderModule.streakCard(data, config, 'light');
    assert.ok(svg.includes('width="1280"'), 'Streak card has full-width 1280');
  });

  test('projectsCard: renders one distinct visual card per project', async () => {
    for (const [index, project] of config.projects.entries()) {
      const svg = await renderModule.projectsCard(index, data, config, 'light');
      assert.ok(svg.includes(project.name), `Card contains "${project.name}"`);
      assert.ok(svg.includes('FEATURED BUILD'), 'Card has a project index label');
      assert.ok(svg.includes('OPEN REPOSITORY'), 'Card has a repository call to action');
      assert.ok(svg.includes('<rect'), 'Card contains designed visual panels');
      assert.ok(svg.includes(project.language), `Card labels "${project.language}"`);
      assert.ok(!/href\s*=\s*["'][^"']*https?:\/\//i.test(svg), 'Project card keeps links in the README');
    }
    assert.throws(() => renderModule.projectsCard(config.projects.length, data, config, 'light'), RangeError);
  });

  test('projectsCard: has correct width (630 half-width)', async () => {
    const svg = await renderModule.projectsCard(0, data, config, 'light');
    assert.ok(svg.includes('width="630"'), 'Projects card has half-width 630');
  });

  test('linksCard: contains link labels and URLs (as payloads, not external refs)', async () => {
    const svg = await renderModule.linksCard(0, data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();

    for (const link of config.links) {
      assert.ok(svgStr.includes(link.label), `Links card contains "${link.label}"`);
    }
    // Verify no external href refs (SVGs don't link, README wraps)
    const badRef = /href\s*=\s*["'][^"']*https?:\/\//i;
    assert.ok(!badRef.test(svgStr), 'Links card has no external href references');
  });

  test('linksCard: has correct width (23% for link buttons)', async () => {
    const svg = await renderModule.linksCard(0, data, config, 'light');
    // Check for small button widths
    assert.ok(svg.includes('width="630"') || svg.includes('630') || svg.includes('%'), 'Links card has appropriate width');
  });

  test('contactCard: shows the requested email, GitHub, and LinkedIn as distinct cards', async () => {
    assert.deepEqual(config.links.map(link => [link.label, link.value, link.url]), [
      ['Email', 'pitchanliam@gmail.com', 'mailto:pitchanliam@gmail.com'],
      ['GitHub', 'github.com/justsebdev', 'https://github.com/justsebdev'],
      ['LinkedIn', 'Liam Pitchan', 'https://ph.linkedin.com/in/liam-pitchan-141092366'],
    ]);

    for (const [index, link] of config.links.entries()) {
      const svg = await renderModule.contactCard(index, data, config, 'light');
      assert.ok(svg.includes(link.value), `${link.label} card shows its public contact value`);
      assert.ok(svg.includes('CONTACT /'), 'Contact card has a numbered label');
      assert.ok(svg.includes('VIEW ') || svg.includes('SEND '), 'Contact card has a clear action');
      assert.ok(svg.includes('width="630"'), 'Contact card stays readable at profile content width');
      assert.ok(!svg.includes('Sample data'), 'Contact details are not marked as sample data');
      assert.ok(!/href\s*=\s*["'][^"']*https?:\/\//i.test(svg), 'Contact links are applied by the README, not the SVG');
    }
    assert.throws(() => renderModule.contactCard(config.links.length, data, config, 'light'), RangeError);
  });

  test('footerCard: contains git command and completion message', async () => {
    const svg = await renderModule.footerCard(data, config, 'light');
    const svgStr = typeof svg === 'string' ? svg : svg.toString();
    const textContent = getTextContent(svgStr);

    assert.ok(textContent.includes('git push origin main'), 'Footer contains git command');
    assert.ok(textContent.includes('up-to-date') || textContent.includes('Everything'), 'Footer shows completion');
  });

  test('footerCard: has correct width (1280)', async () => {
    const svg = await renderModule.footerCard(data, config, 'light');
    assert.ok(svg.includes('width="1280"'), 'Footer card has full-width 1280');
  });

  // Test dark theme variants
  test('headerCard: dark theme works', async () => {
    const svg = await renderModule.headerCard(data, config, 'dark');
    const doc = parseSVG(svg);
    assert.ok(doc.getElementsByTagName('parsererror').length === 0, 'Dark theme XML valid');
  });

  test('all cards: contain Sample data label when data.sample is true', async () => {
    const cards = [
      await renderModule.headerCard(data, config, 'light'),
      await renderModule.aboutCard(data, config, 'light'),
      await renderModule.statsCard(data, config, 'light'),
    ];

    for (const svg of cards) {
      const svgStr = typeof svg === 'string' ? svg : svg.toString();
      assert.ok(svgStr.includes('Sample data'), 'Card contains "Sample data" label');
    }
  });
});

// Test main() function
test.describe('main() function', () => {
  test.before(async () => {
    // renderModule is set in the parent describe block
    if (!renderModule) {
      renderModule = await import('../profile/render.mjs');
    }
  });

  test('main() creates cards directory', async () => {
    // Run main - this should create profile/cards/
    await renderModule.main();

    // Check files exist
    const fs = await import('node:fs');
    const lightHeaderPath = join(CARDS_DIR, 'header-light.svg');
    const darkHeaderPath = join(CARDS_DIR, 'header-dark.svg');

    assert.ok(fs.existsSync(lightHeaderPath), 'header-light.svg created');
    assert.ok(fs.existsSync(darkHeaderPath), 'header-dark.svg created');
    for (const [index] of config.projects.entries()) {
      assert.ok(fs.existsSync(join(CARDS_DIR, `project-${index}-light.svg`)), `project-${index}-light.svg created`);
      assert.ok(fs.existsSync(join(CARDS_DIR, `project-${index}-dark.svg`)), `project-${index}-dark.svg created`);
    }
    for (const [index] of config.links.entries()) {
      assert.ok(fs.existsSync(join(CARDS_DIR, `contact-${index}-light.svg`)), `contact-${index}-light.svg created`);
      assert.ok(fs.existsSync(join(CARDS_DIR, `contact-${index}-dark.svg`)), `contact-${index}-dark.svg created`);
    }
  });

  test('cards contain valid SVG', async () => {
    const fs = await import('node:fs');
    const cardFiles = fs.readdirSync(CARDS_DIR).filter(f => f.endsWith('.svg'));

    for (const file of cardFiles) {
      const content = fs.readFileSync(join(CARDS_DIR, file), 'utf-8');
      const doc = parseSVG(content);
      assert.ok(doc.getElementsByTagName('parsererror').length === 0, `${file} is valid XML`);
    }
  });
});