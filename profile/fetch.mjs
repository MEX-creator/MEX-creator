import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeStreaks } from './lib/streaks.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const outFile = path.join(here, 'data', 'github.json');

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN set. Skipping fetch. The cards will use sample data.');
  process.exit(0);
}

const login = String(config.username || '').trim();
if (!login || /^your[-_ ]?username$/i.test(login)) {
  console.log('Set "username" in profile/config.json first. Skipping fetch.');
  process.exit(0);
}

const now = new Date();
const from = new Date(now);
from.setUTCFullYear(from.getUTCFullYear() - 1);

const query = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    followers { totalCount }
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

try {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards',
    },
    body: JSON.stringify({ query, variables: { login, from: from.toISOString(), to: now.toISOString() } }),
  });

  if (!res.ok) {
    console.log(`GitHub API returned HTTP ${res.status}. Keeping existing data.`);
    process.exit(0);
  }

  const json = await res.json();
  if (json.errors?.length || !json.data?.user) {
    console.log(`GitHub API error: ${json.errors?.[0]?.message || 'user not found'}. Keeping existing data.`);
    process.exit(0);
  }

  const u = json.data.user;
  const cc = u.contributionsCollection;

  const days = [];
  for (const week of cc.contributionCalendar.weeks) {
    for (const d of week.contributionDays) days.push({ date: d.date, count: d.contributionCount });
  }

  let stars = 0;
  const langMap = new Map();
  for (const repo of u.repositories.nodes || []) {
    stars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const cur = langMap.get(name) || { name, color: edge.node.color || '#A98F8B', size: 0 };
      cur.size += edge.size || 0;
      langMap.set(name, cur);
    }
  }
  const topLangs = [...langMap.values()].sort((a, b) => b.size - a.size).slice(0, 8);
  const totalSize = topLangs.reduce((s, l) => s + l.size, 0) || 1;
  const languages = topLangs.map((l) => ({
    name: l.name,
    color: l.color,
    size: l.size,
    percent: +((l.size / totalSize) * 100).toFixed(2),
  }));

  const streaks = computeStreaks(days, now.toISOString().slice(0, 10));

  const data = {
    fetchedAt: now.toISOString(),
    login: u.login,
    sample: false,
    stats: {
      commits: cc.totalCommitContributions,
      prs: cc.totalPullRequestContributions,
      issues: cc.totalIssueContributions,
      stars,
      repos: u.repositories.totalCount,
      followers: u.followers.totalCount,
    },
    languages,
    calendar: days,
    ...streaks,
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n');
  console.log(
    `Saved profile/data/github.json for @${u.login}: ${days.length} days, ${streaks.totalContributions} contributions.`
  );
} catch (err) {
  console.log(`Fetch failed: ${err.message}. Keeping existing data.`);
  process.exit(0);
}
