import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'profile', 'data');
const SAMPLE_PATH = join(DATA_DIR, 'github.json');

describe('sample data', () => {
  before(async () => {
    await import('../profile/sample-data.mjs').then(m => m.writeSampleData());
  });

  test('sample file exists and has expected structure', () => {
    assert.ok(existsSync(SAMPLE_PATH), 'sample file should exist');
    const data = JSON.parse(readFileSync(SAMPLE_PATH, 'utf8'));
    assert.strictEqual(data.sample, true, 'sample flag must be true');
    assert.ok(data.contributions?.calendar?.length >= 371, 'calendar must have ~371 days');
    assert.ok(typeof data.counts?.commits === 'number' && data.counts.commits >= 0);
    assert.ok(typeof data.counts?.prs === 'number' && data.counts.prs >= 0);
    assert.ok(typeof data.counts?.issues === 'number' && data.counts.issues >= 0);
    assert.ok(typeof data.counts?.stars === 'number' && data.counts.stars >= 0);
    assert.ok(typeof data.counts?.repos === 'number' && data.counts.repos >= 0);
    assert.ok(Array.isArray(data.languages) && data.languages.length > 0);
    assert.ok(typeof data.contributions?.total === 'number');
    assert.ok(data.contributions?.currentStreak?.count >= 0);
    assert.ok(data.contributions?.longestStreak?.count >= 0);
  });
});

describe('fetch.mjs without GITHUB_TOKEN', () => {
  test('exits 0, prints message, writes sample file', async () => {
    // Ensure clean state
    if (existsSync(SAMPLE_PATH)) rmSync(SAMPLE_PATH);
    delete process.env.GITHUB_TOKEN;

    const { execSync } = await import('node:child_process');
    const output = execSync('node profile/fetch.mjs', {
      cwd: join(__dirname, '..'),
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Should print the "no token" message
    assert.ok(output.includes('GITHUB_TOKEN') || output.includes('no token') || output.includes('without token'),
      `expected no-token message, got: ${output.trim()}`);

    // Should have written the sample file
    assert.ok(existsSync(SAMPLE_PATH), 'fetch should write sample github.json');
    const data = JSON.parse(readFileSync(SAMPLE_PATH, 'utf8'));
    assert.strictEqual(data.sample, true);
  });
});
