/**
 * The evaluation set.
 *
 * Three documents, each with the records a careful human reader would find.
 * The check is deliberately blunt: did the pipeline find each expected record,
 * and did it ground it? Missing a deadline is the failure that costs money, so
 * recall matters more than tidiness here.
 *
 * Run: node evals/run.js [--mock]
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDocument } from '../src/pipeline/run.js';

const here = dirname(fileURLToPath(import.meta.url));
const samples = join(here, '..', 'samples');

const CASES = [
  {
    file: 'contrat-fourniture.pdf',
    expected: [
      { type: 'delivery', must: ['15'] },
      { type: 'penalty', must: ['0,5', '10'] },
      { type: 'payment', must: ['30'] },
      { type: 'renewal', must: ['12'] },
      { type: 'notice', must: ['60'] },
    ],
  },
  {
    file: 'lettre-mise-en-demeure.pdf',
    expected: [
      { type: 'deadline', must: ['10'] },
      { type: 'penalty', must: ['0,5'] },
      { type: 'payment', must: ['184'] },
    ],
  },
  {
    file: 'avenant-bail-ar.pdf',
    expected: [
      { type: 'deadline', must: ['24'] },
      { type: 'payment', must: ['9 500'] },
      { type: 'notice', must: ['90'] },
    ],
  },
];

function matches(record, expectation) {
  if (record.type !== expectation.type) return false;
  const haystack = `${record.what} ${record.quote} ${record.amount ?? ''} ${record.windowDays ?? ''}`;
  return expectation.must.every((token) => haystack.includes(token));
}

let totals = { expected: 0, found: 0, grounded: 0 };

for (const testCase of CASES) {
  const path = join(samples, testCase.file);
  process.stdout.write(`\n${testCase.file}\n`);
  let result;
  try {
    result = await runDocument(path);
  } catch (error) {
    console.log(`  FAILED to run: ${error.message}`);
    totals.expected += testCase.expected.length;
    continue;
  }

  const lines = [];
  for (const expectation of testCase.expected) {
    totals.expected += 1;
    const hit = result.records.find((r) => matches(r, expectation));
    if (hit) {
      totals.found += 1;
      if (hit.verified) totals.grounded += 1;
      lines.push(`  found    ${expectation.type.padEnd(9)} ${hit.verified ? 'grounded' : 'UNVERIFIED'}  ${hit.quote.slice(0, 70)}`);
    } else {
      lines.push(`  MISSING  ${expectation.type.padEnd(9)} expected ${expectation.must.join(' + ')}`);
    }
  }
  const extra = result.records.filter((r) => !testCase.expected.some((e) => matches(r, e)));
  console.log(lines.join('\n'));
  if (extra.length) console.log(`  also found ${extra.length}: ${extra.map((r) => r.type).join(', ')}`);
  console.log(`  ${result.stats.records} records, ${result.stats.verified} grounded, ${result.stats.seconds}s`);
}

console.log(
  `\nfound ${totals.found}/${totals.expected} expected records, ` +
    `${totals.grounded} of those grounded to their page`
);
process.exitCode = totals.found === totals.expected ? 0 : 1;
