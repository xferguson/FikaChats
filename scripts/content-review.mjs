#!/usr/bin/env node
/** List every content entry marked "confidence": "uncertain", with its notes, for the user to review. */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return nested.flat().filter((f) => f.endsWith('.json'));
};

const files = await walk(join(root, 'content'));
const uncertain = [];
for (const file of files.sort()) {
  const entry = JSON.parse(await readFile(file, 'utf8'));
  if (entry.confidence === 'uncertain') uncertain.push({ file: relative(root, file), entry });
}

if (uncertain.length === 0) {
  console.log('No uncertain content entries.');
} else {
  console.log(
    `${uncertain.length} uncertain content entr${uncertain.length === 1 ? 'y' : 'ies'}:\n`,
  );
  for (const { file, entry } of uncertain) {
    console.log(
      `- ${file} (${entry.lemma ?? entry.sv ?? entry.id})\n    ${entry.notes ?? '(no notes)'}`,
    );
  }
}
