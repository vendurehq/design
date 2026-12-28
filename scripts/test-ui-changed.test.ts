import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ranChangedTests } from './test-ui-changed';

// A small ui package in a merge commit, as CI checks it out. Each test prints
// `ran <name>`, so the output shows which test files ran.
const files: Record<string, string> = {
  'packages/ui/package.json': '{ "name": "@vendure-io/ui", "private": true }\n',
  'packages/ui/tsconfig.json': JSON.stringify({
    compilerOptions: { baseUrl: '.', paths: { '@vendure-io/ui/*': ['./src/*'] } },
  }),
  'packages/ui/src/sum.ts': 'export const sum = (a: number, b: number) => a + b;\n',
  'packages/ui/src/total.ts':
    "import { sum } from '@vendure-io/ui/sum';\nexport const total = (n: number[]) => n.reduce(sum, 0);\n",
  'packages/ui/src/total.test.ts': [
    "import { expect, test } from 'bun:test';",
    "import { total } from '@vendure-io/ui/total';",
    "test('total', () => { console.log('ran total'); expect(total([1, 2])).toBe(3); });",
    '',
  ].join('\n'),
  'packages/ui/src/label.ts': "export const label = 'x';\n",
  'packages/ui/src/other.test.ts':
    "import { test } from 'bun:test';\ntest('other', () => { console.log('ran other'); });\n",
  'packages/ui/src/package-exports.test.ts':
    "import { test } from 'bun:test';\ntest('exports', () => { console.log('ran exports'); });\n",
};

function run(change: Record<string, string>) {
  const dir = mkdtempSync(path.join(tmpdir(), 'ui-changed-'));
  const git = (...args: string[]) => {
    const result = Bun.spawnSync(['git', '-c', 'commit.gpgsign=false', ...args], {
      cwd: dir,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      },
    });
    expect(result.exitCode).toBe(0);
  };
  const write = (file: string, text: string) => {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  };
  try {
    for (const [file, text] of Object.entries(files)) write(file, text);
    mkdirSync(path.join(dir, 'scripts'));
    copyFileSync(
      path.join(import.meta.dirname, 'test-ui-changed.ts'),
      path.join(dir, 'scripts/test-ui-changed.ts'),
    );
    git('init', '--quiet', '--initial-branch=main');
    git('add', '.');
    git('commit', '--quiet', '-m', 'base');
    git('switch', '--quiet', '-c', 'head');
    for (const [file, text] of Object.entries(change)) write(file, text);
    git('add', '--all');
    git('commit', '--quiet', '-m', 'head');
    git('switch', '--quiet', 'main');
    git('merge', '--quiet', '--no-ff', '-m', 'merge', 'head');

    const result = Bun.spawnSync(['bun', 'scripts/test-ui-changed.ts'], { cwd: dir });
    const output = result.stdout.toString() + result.stderr.toString();
    return {
      code: result.exitCode,
      ran: [...new Set([...output.matchAll(/ran (\w+)/g)].map((m) => m[1]))],
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('changed ui unit tests', () => {
  setDefaultTimeout(30_000);

  test('a module runs the tests that import it through the alias, and the exports test', () => {
    const result = run({
      'packages/ui/src/sum.ts': 'export const sum = (a: number, b: number) => b + a;\n',
    });
    expect(result).toEqual({ code: 0, ran: ['total', 'exports'] });
  });

  test('a failure fails the run', () => {
    const result = run({
      'packages/ui/src/sum.ts': 'export const sum = (a: number, b: number) => a - b;\n',
    });
    expect(result.code).not.toBe(0);
    expect(result.ran).toEqual(['total']);
  });

  test('a module that no test reaches runs all tests', () => {
    const result = run({ 'packages/ui/src/label.ts': "export const label = 'y';\n" });
    expect(result.code).toBe(0);
    expect(result.ran.sort()).toEqual(['exports', 'other', 'total']);
  });

  test('an added test runs, and the exports test', () => {
    const result = run({
      'packages/ui/src/new.test.ts':
        "import { test } from 'bun:test';\ntest('new', () => { console.log('ran new'); });\n",
    });
    expect(result).toEqual({ code: 0, ran: ['new', 'exports'] });
  });
});

describe('the output of bun test --changed', () => {
  test.each([
    ['--changed: 1 changed file, running 17/37 test files', true],
    ['--changed: 1 changed file, running 0/37 test files', false],
    ['--changed: 1 changed file, but no test files are affected', false],
    ['bun test v1.4.4', false],
  ])('%s', (output, ran) => {
    expect(ranChangedTests(output)).toBe(ran);
  });
});
