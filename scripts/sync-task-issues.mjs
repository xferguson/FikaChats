#!/usr/bin/env node
/**
 * Create a GitHub issue for every docs/tasks/*.md file that doesn't have one yet (idempotent).
 * Issues are matched by title prefix "[<id>]". Dependencies in front matter (task ids) are translated
 * to "Depends on: #N" lines, which scripts/whats-next.sh reads. Also ensures the labels exist.
 *
 * Usage: node scripts/sync-task-issues.mjs [--dry-run]
 * Task files are definitions only; status lives in issue labels/state (CLAUDE.md §9).
 */
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dryRun = process.argv.includes('--dry-run');
const repo =
  process.env.FIKACHATS_REPO ??
  execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' })
    .trim()
    .replace(/^.*github\.com[:/]/, '')
    .replace(/\.git$/, '');

const LABELS = {
  'in-progress': ['fbca04', 'Claimed by a session'],
  'needs-approval': ['d93f0b', 'User must approve before merge (set by user/planning only)'],
  'awaiting-approval': ['b60205', 'PR is up and waiting for the user to approve'],
  'touches-deps': ['5319e7', 'May change package.json / lockfile'],
  content: ['0e8a16', 'Swedish content; verify against SAOL'],
  mockup: ['c5def5', 'Design mockups'],
  'user-action': [
    'e99695',
    'Needs the user to do something agents cannot; never claimed by agents',
  ],
  ...Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [
      `slice:${n}`,
      ['1d76db', `Tracer-bullet slice ${n}`],
    ]),
  ),
  ...Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [
      `batch:${n}`,
      ['bfd4f2', `Run together with "do batch ${n}"`],
    ]),
  ),
};

const gh = (args, input) =>
  JSON.parse(
    execFileSync('gh', ['api', ...args], {
      encoding: 'utf8',
      input,
      stdio: ['pipe', 'pipe', 'inherit'],
    }) || 'null',
  );

/** Parse the simple front matter used in task files. */
const parseTask = (text, file) => {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${file}: missing front matter`);
  const meta = Object.fromEntries(
    match[1].split('\n').map((line) => {
      const i = line.indexOf(':');
      const key = line.slice(0, i).trim();
      const raw = line.slice(i + 1).trim();
      const value = raw.startsWith('[')
        ? raw
            .slice(1, -1)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : raw;
      return [key, value];
    }),
  );
  for (const key of ['id', 'title', 'slice', 'depends', 'labels']) {
    if (!(key in meta)) throw new Error(`${file}: front matter missing "${key}"`);
  }
  return { ...meta, body: match[2].trim(), file };
};

const listAll = (path) => {
  const out = [];
  for (let page = 1; ; page++) {
    const batch = gh([`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`]);
    if (batch.length === 0) return out;
    out.push(...batch);
  }
};

const tasksDir = join(root, 'docs', 'tasks');
const tasks = await Promise.all(
  (await readdir(tasksDir))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map(async (f) => parseTask(await readFile(join(tasksDir, f), 'utf8'), `docs/tasks/${f}`)),
);
const byId = new Map(tasks.map((t) => [t.id, t]));
for (const t of tasks) {
  for (const dep of t.depends) {
    if (!byId.has(dep)) throw new Error(`${t.file}: unknown dependency ${dep}`);
  }
}

// Labels
const existingLabels = new Set(listAll(`repos/${repo}/labels`).map((l) => l.name));
for (const [name, [color, description]] of Object.entries(LABELS)) {
  if (existingLabels.has(name)) continue;
  console.log(`label: create ${name}`);
  if (!dryRun)
    gh([
      '-X',
      'POST',
      `repos/${repo}/labels`,
      '-f',
      `name=${name}`,
      '-f',
      `color=${color}`,
      '-f',
      `description=${description}`,
    ]);
}

// Existing task issues. The list endpoint can lag right after creation, so also probe the
// numbers just above the highest one listed (direct GETs are consistent) until one 404s.
const numberById = new Map();
const record = (issue) => {
  if (issue.pull_request) return;
  const m = /^\[([A-Z]\d+(?:\.\d+)?)\]/.exec(issue.title);
  if (m && !numberById.has(m[1])) numberById.set(m[1], issue.number);
};
const listed = listAll(`repos/${repo}/issues?state=all`);
[...listed].sort((a, b) => a.number - b.number).forEach(record);
for (let n = Math.max(0, ...listed.map((i) => i.number)) + 1; ; n++) {
  let issue;
  try {
    issue = JSON.parse(
      execFileSync('gh', ['api', `repos/${repo}/issues/${n}`], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    );
  } catch {
    break; // 404: no more issues
  }
  record(issue);
}

// Create in dependency order so "Depends on" can reference real numbers.
const created = new Set();
const visit = (task, stack = []) => {
  if (numberById.has(task.id) || created.has(task.id)) return;
  if (stack.includes(task.id))
    throw new Error(`dependency cycle: ${[...stack, task.id].join(' → ')}`);
  task.depends.forEach((d) => visit(byId.get(d), [...stack, task.id]));
  const deps = task.depends.map((d) => `#${numberById.get(d) ?? `?(${d})`}`);
  const body = [
    `Task file: [\`${task.file}\`](../blob/main/${task.file})`,
    '',
    task.body,
    '',
    '---',
    `Depends on: ${deps.length ? deps.join(', ') : 'none'}`,
  ].join('\n');
  const labels = [
    `slice:${task.slice}`,
    ...(task.batch === undefined ? [] : [`batch:${task.batch}`]),
    ...task.labels,
  ];
  const title = `[${task.id}] ${task.title}`;
  console.log(
    `issue: create ${title}  (${labels.join(', ')}; depends ${deps.join(', ') || 'none'})`,
  );
  created.add(task.id);
  if (dryRun) {
    numberById.set(task.id, `dry-${task.id}`);
    return;
  }
  const issue = gh(
    ['-X', 'POST', `repos/${repo}/issues`, '--input', '-'],
    JSON.stringify({ title, body, labels }),
  );
  numberById.set(task.id, issue.number);
};
tasks.forEach((t) => visit(t));
console.log(
  created.size ? `created ${created.size} issue(s)` : 'all task files already have issues',
);
