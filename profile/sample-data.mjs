// profile/sample-data.mjs
// Deterministic sample GitHub data used when there is no GITHUB_TOKEN.
// sample: true so render.mjs labels cards "Sample data".

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = join(__dirname, 'data');
export const SAMPLE_PATH = join(DATA_DIR, 'github.json');

// Mulberry32 deterministic PRNG so sample data is reproducible.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Consecutive-day streaks, computed from a calendar of { date, count }.
// Used by both sample data and fetched data so the two agree.
export function streaksFromCalendar(calendar) {
  const lastDate = calendar[calendar.length - 1]?.date ?? null;

  // Longest streak anywhere in the range.
  let longest = { count: 0, since: calendar[0]?.date ?? null, until: calendar[0]?.date ?? null };
  let runStart = -1;
  for (let i = 0; i < calendar.length; i++) {
    if (calendar[i].count > 0) {
      if (runStart === -1) runStart = i;
      const len = i - runStart + 1;
      if (len > longest.count) {
        longest = { count: len, since: calendar[runStart].date, until: calendar[i].date };
      }
    } else {
      runStart = -1;
    }
  }

  // Current streak: the run of consecutive active days ending at the last day.
  const current = { count: 0, since: lastDate };
  let j = calendar.length - 1;
  while (j >= 0 && calendar[j].count > 0) {
    current.count++;
    j--;
  }
  if (current.count > 0) current.since = calendar[j + 1].date;

  return { currentStreak: current, longestStreak: longest };
}

function buildCalendar() {
  // 371 days ending today, with quiet baseline + activity bursts.
  const rng = mulberry32(0x5e0d);
  const days = 371;
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));

  const calendar = [];
  let burstRemaining = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    let count;
    if (burstRemaining > 0) {
      count = 1 + Math.floor(rng() * 4);
      burstRemaining--;
    } else {
      const roll = rng();
      if (roll < 0.05) {
        burstRemaining = 2 + Math.floor(rng() * 6);
        count = 1 + Math.floor(rng() * 5);
      } else if (roll < 0.4) {
        count = 1 + Math.floor(rng() * 3);
      } else {
        count = 0;
      }
    }
    calendar.push({ date: d.toISOString().slice(0, 10), count });
  }
  return calendar;
}

function buildCounts() {
  const rng = mulberry32(0x20261230);
  return {
    commits: 312 + Math.floor(rng() * 40),
    prs: 21 + Math.floor(rng() * 10),
    issues: 9 + Math.floor(rng() * 8),
    stars: 14 + Math.floor(rng() * 20),
    repos: 9,
    followers: 2,
  };
}

function buildLanguages() {
  const raw = {
    JavaScript: 4_100_000,
    TypeScript: 2_750_000,
    Python: 1_900_000,
    Rust: 880_000,
    Java: 640_000,
    'C++': 320_000,
    C: 210_000,
    CSS: 540_000,
    HTML: 480_000,
    SQL: 190_000,
    Other: 300_000,
  };
  return Object.entries(raw).map(([name, size]) => ({ name, size }));
}

export function sampleData() {
  const calendar = buildCalendar();
  const { currentStreak, longestStreak } = streaksFromCalendar(calendar);
  const total = calendar.reduce((a, c) => a + c.count, 0);
  return {
    sample: true,
    avatarUrl: 'https://avatars.githubusercontent.com/u/148692805?v=4',
    contributions: { total, calendar, currentStreak, longestStreak },
    counts: buildCounts(),
    languages: buildLanguages(),
  };
}

export function writeSampleData() {
  mkdirSync(DATA_DIR, { recursive: true });
  const payload = sampleData();
  writeFileSync(SAMPLE_PATH, JSON.stringify(payload, null, 2));
  return payload;
}

// CLI entry: `node profile/sample-data.mjs`
if (process.argv[1] && process.argv[1].endsWith('sample-data.mjs')) {
  const payload = writeSampleData();
  console.log(`Wrote sample data to ${SAMPLE_PATH}`);
  console.log(`  total contributions: ${payload.contributions.total}`);
  console.log(`  current streak: ${payload.contributions.currentStreak.count}`);
  console.log(`  longest streak: ${payload.contributions.longestStreak.count}`);
}
