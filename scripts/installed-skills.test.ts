import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from 'bun:test';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Each test runs the lookup command that SKILL.md gives to the agent, in a fixture
// workspace. No model runs.
// Each lookup starts a node process, which is slow on a busy machine.
setDefaultTimeout(30_000);

type Skill = 'vendure-ui' | 'vendure-tokens';
const SKILLS: Skill[] = ['vendure-ui', 'vendure-tokens'];

const EXTENSION = '@vendure/dashboard @vendure-io/ui';
const STANDALONE = '@vendure-io/ui';
const source = (skill: Skill) => path.join(import.meta.dir, '../skills', skill, 'SKILL.md');

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), 'installed skills-')));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function install(directory: string, name: string, version: string, skills: Skill[] = []) {
  const target = path.join(root, directory, 'node_modules', name);
  mkdirSync(target, { recursive: true });
  // The published ui package does not export ./package.json, so the lookup cannot require it.
  writeFileSync(
    path.join(target, 'package.json'),
    JSON.stringify({ name, version, exports: { './components/*': './src/*.tsx' } }),
  );
  for (const skill of skills) {
    cpSync(path.dirname(source(skill)), path.join(target, 'skills', skill), { recursive: true });
  }
  return path.join(target, 'skills');
}

function link(directory: string, name: string, target: string) {
  const from = path.join(root, directory, 'node_modules', name);
  mkdirSync(path.dirname(from), { recursive: true });
  symlinkSync(path.join(root, target), from, 'dir');
}

function lookup(skill: Skill, directory: string, packages: string, skillFile = source(skill)) {
  const command = readFileSync(skillFile, 'utf8').match(/```sh\n(node -e [\s\S]*?)\n```/)?.[1];
  if (!command) throw new Error(`${skillFile} has no lookup command.`);
  const cwd = path.join(root, directory);
  mkdirSync(cwd, { recursive: true });
  const run = Bun.spawnSync(
    ['sh', '-c', command.replace('<directory>', '.').replace('<packages>', packages)],
    { cwd },
  );
  expect(run.stderr.toString()).toBe('');
  expect(run.exitCode).toBe(0);
  return run.stdout.toString().trim();
}

describe.each(SKILLS)('%s lookup', (skill) => {
  test('each host finds its own version when versions conflict', () => {
    const app = install('', '@vendure-io/ui', '3.1.0', SKILLS);
    install('', '@vendure/dashboard', '4.0.0');
    const dashboard = install('node_modules/@vendure/dashboard', '@vendure-io/ui', '3.0.0', SKILLS);
    const nested = install('apps/portal', '@vendure-io/ui', '3.2.0', SKILLS);

    expect(lookup(skill, 'plugins/reviews/dashboard', EXTENSION)).toBe(
      `bundled 3.0.0 ${dashboard}/${skill}/SKILL.md`,
    );
    expect(lookup(skill, 'apps/admin/src', STANDALONE)).toBe(
      `bundled 3.1.0 ${app}/${skill}/SKILL.md`,
    );
    expect(lookup(skill, 'apps/portal/src', STANDALONE)).toBe(
      `bundled 3.2.0 ${nested}/${skill}/SKILL.md`,
    );
  });

  test('an extension follows the symlinked Dashboard to its own ui package', () => {
    const store = 'node_modules/.pnpm/dashboard@4.0.0';
    install(store, '@vendure/dashboard', '4.0.0');
    const ui = install(store, '@vendure-io/ui', '3.0.0', SKILLS);
    link('plugins/reviews', '@vendure/dashboard', `${store}/node_modules/@vendure/dashboard`);

    expect(lookup(skill, 'plugins/reviews/src', EXTENSION)).toBe(
      `bundled 3.0.0 ${ui}/${skill}/SKILL.md`,
    );
  });

  test('falls back when the ui package of the host has no bundle', () => {
    install('', '@vendure-io/ui', '3.1.0', SKILLS);
    install('', '@vendure/dashboard', '3.9.0');
    install('node_modules/@vendure/dashboard', '@vendure-io/ui', '2.2.2');

    expect(lookup(skill, 'plugins/reviews', EXTENSION)).toBe(
      `fallback: @vendure-io/ui 2.2.2 does not bundle ${skill}`,
    );
  });

  test('falls back when a package is not installed', () => {
    expect(lookup(skill, 'app', STANDALONE)).toBe('fallback: @vendure-io/ui is not installed');
    // The app's own ui package must not stand in for the missing Dashboard.
    install('', '@vendure-io/ui', '3.1.0', SKILLS);
    expect(lookup(skill, 'app', EXTENSION)).toBe('fallback: @vendure/dashboard is not installed');
  });

  test('the bundled copy resolves to itself, so the lookup ends after one step', () => {
    install('', '@vendure-io/ui', '3.1.0', SKILLS);
    const first = lookup(skill, 'app', STANDALONE);
    const bundled = first.replace(/^bundled \S+ /, '');

    expect(lookup(skill, 'app', STANDALONE, bundled)).toBe(first);
    // The stop rule must be in the text before the command in the copy that ships.
    const beforeCommand = readFileSync(bundled, 'utf8').split('```sh')[0];
    expect(beforeCommand).toContain(`@vendure-io/ui/skills/${skill}/SKILL.md`);
  });
});
