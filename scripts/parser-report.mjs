// Prints the parser coverage table and writes coverage/parser-report.md.
// The metrics are computed by src/parser/coverage.ts; the vitest run (PARSER_REPORT=1) writes the file.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const run = spawnSync('npx', ['vitest', 'run', 'src/parser/coverage.test.ts'], {
  env: { ...process.env, PARSER_REPORT: '1' },
  stdio: 'inherit',
});

try {
  console.log(readFileSync('coverage/parser-report.md', 'utf8'));
} catch {
  console.error('coverage/parser-report.md was not written');
  process.exit(1);
}
process.exit(run.status ?? 1);
