// profile/fetch.mjs
// Pulls public data for the configured GitHub user via the GraphQL API and
// writes profile/data/github.json. Without a GITHUB_TOKEN it prints a message
// and exits 0, writing the deterministic sample dataset instead.

import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { writeSampleData, streaksFromCalendar, DATA_DIR } from './sample-data.mjs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = `${__dirname}/config.json`;
const OUT_PATH = `${DATA_DIR}/github.json`;

const QUERY = /* GraphQL */ `
query ProfileStats($login: String!, $limit: Int!) {
  user(login: $login) {
    login
    avatarUrl
    followers { total }
    repositories: repositories(isFork: false, first: $limit, orderBy: { field: UPDATED, direction: DESC }) {
      total
      nodes {
        name
        stargazersCount
        isArchived
        languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
          nodes { name size }
          sizes
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      calendarWeeks {
        contributions { weekday contributionCount date }
      }
    }
  }
}
`;

// Build a 371-day calendar ({date, count}[]) from GraphQL calendarWeeks.
// Weeks are oldest-first; each contribution entry carries its own ISO date.
export function normalizeCalendar(weeks) {
  const map = new Map();
  for (const week of weeks ?? []) {
    for (const c of week.contributions ?? []) {
      if (c?.date) map.set(c.date, c.contributionCount ?? 0);
    }
  }
  const dates = [...map.keys()].sort();
  return dates.map((date) => ({ date, count: map.get(date) }));
}

// Sum language byte sizes across all repos.
export function normalizeLanguages(repoNodes) {
  const totals = new Map();
  for (const repo of repoNodes ?? []) {
    for (const lang of repo.languages?.nodes ?? []) {
      if (lang?.name) totals.set(lang.name, (totals.get(lang.name) ?? 0) + lang.size);
    }
  }
  return [...totals.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size);
}

// Search-based counts for PRs and issues created by the user.
async function searchCount(token, login, kind) {
  const query =
    kind === 'prs'
      ? `is:pr author:${login} archived:false`
      : `is:issue -is:pr author:${login} archived:false`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: `query($q: String!) { search(query: $q, type: ISSUE, first: 1) { issueCount } }`,
      variables: { q: query },
    }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(`search error: ${body.errors[0].message}`);
  return body.data.search.issueCount;
}

async function fetchRealData(username, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username, limit: 100 } }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(`GraphQL: ${body.errors[0].message}`);
  const user = body.data.user;
  if (!user) throw new Error(`user "${username}" not found or private`);

  const repoNodes = user.repositories.nodes;
  const calendar = normalizeCalendar(user.contributionsCollection.calendarWeeks);
  const { currentStreak, longestStreak } = streaksFromCalendar(calendar);
  const total = calendar.reduce((a, c) => a + c.count, 0);

  const [prs, issues] = await Promise.all([
    searchCount(token, username, 'prs'),
    searchCount(token, username, 'issues'),
  ]);

  const stars = repoNodes.reduce(
    (a, r) => a + (r.stargazersCount ?? 0),
    0,
  );

  return {
    sample: false,
    avatarUrl: user.avatarUrl,
    contributions: {
      total,
      calendar,
      currentStreak,
      longestStreak,
    },
    counts: {
      commits: user.contributionsCollection.totalCommitContributions,
      prs,
      issues,
      stars,
      repos: user.repositories.total,
      followers: user.followers.total,
    },
    languages: normalizeLanguages(repoNodes),
  };
}

export async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const configText = readFileSync(CONFIG_PATH, 'utf8');
  const config = JSON.parse(configText);
  const username = config.github?.username ?? 'justsebdev';

  if (!token) {
    console.log(
      'No GITHUB_TOKEN found. Skipping live fetch; writing deterministic sample data instead (cards will show a "Sample data" label).',
    );
    writeSampleData();
    return;
  }

  try {
    const data = await fetchRealData(username, token);
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(OUT_PATH, JSON.stringify(data, null, 2));
    console.log(
      `Fetched live data for ${username}: ${data.contributions.total} contributions, ${data.counts.commits} commits this year.`,
    );
  } catch (err) {
    // Never fabricate: a broken fetch degrades to the labelled sample set.
    console.error(`Live fetch failed (${err.message}); writing sample data instead.`);
    writeSampleData();
  }
}

// CLI entry
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
