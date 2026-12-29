import { describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  type Change,
  ciLineForAllStories,
  INTERACTION_STORIES,
  notUiInGraph,
  onlyInteractions,
  SMOKE_STORIES,
  STORY_CAP,
  type Stats,
  selectStories,
  selectWithoutGraph,
} from './select-a11y-stories';

// Module names are relative to apps/storybook, as in preview-stats.json.
const ui = (file: string) => `./../../packages/ui/${file}`;
const fromRepo = (file: string) => `./../../${file}`;
const entry = '/virtual:/@storybook/builder-vite/storybook-stories.js';

function graph(importers: Record<string, string[]>): Stats {
  return {
    modules: Object.entries(importers).map(([name, from]) => ({
      name,
      reasons: from.map((moduleName) => ({ moduleName })),
    })),
  };
}

// button <- confirm-dialog <- danger-zone story; button <- button story.
const stats = graph({
  [ui('src/lib/utils.ts')]: [ui('src/button.tsx'), ui('src/badge.tsx')],
  [ui('src/button.tsx')]: [ui('src/confirm-dialog.tsx'), ui('stories/button.stories.tsx')],
  [ui('src/confirm-dialog.tsx')]: [ui('stories/danger-zone.stories.tsx')],
  [ui('src/badge.tsx')]: [ui('stories/badge.stories.tsx')],
  [ui('src/themed.tsx')]: ['./.storybook/preview.ts'],
  [ui('src/orphan.tsx')]: [ui('src/unused-barrel.ts')],
  [ui('stories/button.stories.tsx')]: [entry, ui('stories/button-guidance.stories.tsx')],
  [ui('stories/button-guidance.stories.tsx')]: [entry],
  [ui('stories/danger-zone.stories.tsx')]: [entry],
  [ui('stories/badge.stories.tsx')]: [entry],
  './.storybook/preview.ts': ['/virtual:/@storybook/builder-vite/vite-app.js'],
  // The other smoke stories. No source file in this graph reaches them.
  ...Object.fromEntries(
    SMOKE_STORIES.filter((story) => !story.includes('/button')).map((story) => [
      fromRepo(story),
      [entry],
    ]),
  ),
});

const modified = (...paths: string[]): Change[] => paths.map((path) => ({ status: 'M', path }));
const select = (changes: Change[]) => selectStories(changes, stats);

describe('related stories', () => {
  test('follows importers, not file names', () => {
    expect(select(modified('packages/ui/src/button.tsx'))).toMatchObject({
      mode: 'related',
      stories: [
        'packages/ui/stories/button-guidance.stories.tsx',
        'packages/ui/stories/button.stories.tsx',
        'packages/ui/stories/danger-zone.stories.tsx',
      ],
    });
  });

  test('a shared helper selects every story that reaches it', () => {
    expect(select(modified('packages/ui/src/lib/utils.ts')).stories).toHaveLength(4);
  });

  test('a changed story selects itself and the stories that import it', () => {
    expect(select(modified('packages/ui/stories/button.stories.tsx')).stories).toEqual([
      'packages/ui/stories/button-guidance.stories.tsx',
      'packages/ui/stories/button.stories.tsx',
    ]);
  });

  test('documentation beside a component does not widen the selection', () => {
    expect(select(modified('packages/ui/src/badge.tsx', 'docs/ui-components.md')).stories).toEqual([
      'packages/ui/stories/badge.stories.tsx',
    ]);
  });
});

describe('a broad selection', () => {
  // button <- 20 consumer stories; button <- card <- 10 more; badge <- 15 of the same consumers.
  const consumers = Array.from({ length: 20 }, (_, i) => `stories/consumer-${i}.stories.tsx`);
  const viaCard = Array.from({ length: 10 }, (_, i) => `stories/card-user-${i}.stories.tsx`);
  const stories = [
    ...consumers,
    ...viaCard,
    'stories/button.stories.tsx',
    'stories/button-guidance.stories.tsx',
    'stories/badge.stories.tsx',
  ];
  const broad = graph({
    [ui('src/button.tsx')]: [
      ui('src/card.tsx'),
      ui('stories/button.stories.tsx'),
      ...consumers.map(ui),
    ],
    // The guidance story imports the component story, so only the own-story rule reaches it.
    [ui('stories/button.stories.tsx')]: [entry, ui('stories/button-guidance.stories.tsx')],
    [ui('src/card.tsx')]: viaCard.map(ui),
    [ui('src/badge.tsx')]: [ui('stories/badge.stories.tsx'), ...consumers.slice(0, 15).map(ui)],
    [ui('src/lib/utils.ts')]: stories.map(ui),
    ...Object.fromEntries(
      stories
        .filter((story) => story !== 'stories/button.stories.tsx')
        .map((story) => [ui(story), [entry]]),
    ),
  });
  const pick = (...paths: string[]) => selectStories(modified(...paths), broad);
  const repo = (file: string) => `packages/ui/${file}`;

  test('scans the own stories and a sample up to the cap', () => {
    const selection = pick('packages/ui/src/button.tsx');
    expect(selection.mode).toBe('related');
    expect(selection.stories).toHaveLength(STORY_CAP);
    expect(selection.stories).toContain(repo('stories/button.stories.tsx'));
    expect(selection.stories).toContain(repo('stories/button-guidance.stories.tsx'));
    expect(selection.deferred).toHaveLength(32 - STORY_CAP);
    expect([...selection.stories, ...(selection.deferred ?? [])].sort()).toEqual(
      [
        ...consumers,
        ...viaCard,
        'stories/button.stories.tsx',
        'stories/button-guidance.stories.tsx',
      ]
        .map(repo)
        .sort(),
    );
  });

  test('samples direct importers before indirect ones', () => {
    const { stories: scanned } = pick('packages/ui/src/button.tsx');
    expect(scanned.filter((story) => story.includes('card-user'))).toEqual([]);
  });

  test('the sample is the same on each run', () => {
    expect(pick('packages/ui/src/button.tsx')).toEqual(pick('packages/ui/src/button.tsx'));
  });

  test('keeps the own stories of each change and each changed story', () => {
    const scanned = pick(
      'packages/ui/src/button.tsx',
      'packages/ui/src/badge.tsx',
      'packages/ui/stories/card-user-7.stories.tsx',
    ).stories;
    expect(scanned).toHaveLength(STORY_CAP);
    for (const story of [
      'stories/button.stories.tsx',
      'stories/button-guidance.stories.tsx',
      'stories/badge.stories.tsx',
      'stories/card-user-7.stories.tsx',
    ]) {
      expect(scanned).toContain(repo(story));
    }
  });

  test('keeps all changed stories when they are more than the cap', () => {
    const edited = viaCard.concat(consumers.slice(0, 5)).map(repo);
    const selection = pick(...edited);
    expect(selection.stories).toEqual([...edited].sort());
    expect(selection.deferred).toEqual([]);
  });

  test('without own stories, keeps the nearest stories', () => {
    expect(pick('packages/ui/src/card.tsx')).toMatchObject({
      stories: viaCard.map(repo).sort(),
      deferred: [],
    });
  });

  test('a shared helper keeps its direct importers', () => {
    expect(pick('packages/ui/src/lib/utils.ts').stories).toHaveLength(stories.length);
  });
});

describe('no browser work', () => {
  test.each([
    'docs/testing.md',
    'README.md',
    'packages/ui/AGENTS.md',
    'skills/vendure-ui/references/component-decisions.md',
    'packages/design-lint/eslint/index.js',
    'packages/ui/src/button.test.tsx',
    '.github/workflows/release-ui.yml',
  ])('%s', (path) => {
    expect(select(modified(path)).mode).toBe('none');
    expect(select([{ status: 'D', path }]).mode).toBe('none');
  });
});

describe('full run', () => {
  test.each([
    ['design token', 'packages/design-tokens/src/css/theme.css'],
    ['Storybook setup', 'apps/storybook/.storybook/test-runner.ts'],
    ['lockfile', 'bun.lock'],
    ['package manifest', 'packages/ui/package.json'],
    ['TypeScript config', 'tsconfig.base.json'],
    ['this selector', 'scripts/select-a11y-stories.ts'],
    ['unknown path', 'some/new/place.ts'],
    ['module that the graph does not hold', 'packages/ui/src/types-only.ts'],
    ['module that reaches no story', 'packages/ui/src/orphan.tsx'],
    ['module that the preview imports', 'packages/ui/src/themed.tsx'],
  ])('%s', (_, path) => {
    expect(select(modified('packages/ui/src/badge.tsx', path)).mode).toBe('all');
  });

  test.each(['D', 'T'])('status %s on a source file', (status) => {
    expect(select([{ status, path: 'packages/ui/src/badge.tsx' }]).mode).toBe('all');
  });

  test('a rename arrives as a delete and an add', () => {
    expect(
      select([
        { status: 'D', path: 'packages/ui/src/old.tsx' },
        { status: 'A', path: 'packages/ui/src/badge.tsx' },
      ]).mode,
    ).toBe('all');
  });

  test('an empty diff', () => {
    expect(select([]).mode).toBe('all');
  });

  test('an empty module graph', () => {
    expect(selectStories(modified('packages/ui/src/badge.tsx'), { modules: [] }).mode).toBe('all');
  });
});

describe('CI plumbing only', () => {
  const ciFiles = [
    '.github/workflows/ci.yml',
    'scripts/nx-ci-cache.ts',
    'scripts/nx-ci-cache.test.ts',
    'scripts/select-ci-scope.ts',
    'scripts/select-ci-scope.test.ts',
    'scripts/test-ui-changed.ts',
    'scripts/test-ui-changed.test.ts',
  ];

  test.each(ciFiles)('%s scans the smoke stories', (path) => {
    expect(select(modified(path))).toMatchObject({ mode: 'related', stories: SMOKE_STORIES });
  });

  test('the smoke stories are six real story files', () => {
    const root = path.join(import.meta.dirname, '..');
    expect(SMOKE_STORIES).toHaveLength(6);
    for (const story of SMOKE_STORIES) expect(existsSync(path.join(root, story))).toBe(true);
  });

  test('with documentation and other inert files', () => {
    expect(
      select(modified('.github/workflows/ci.yml', 'scripts/nx-ci-cache.ts', 'docs/testing.md'))
        .stories,
    ).toEqual(SMOKE_STORIES);
    expect(
      select([
        { status: 'M', path: '.github/workflows/actions.lock' },
        { status: 'A', path: 'scripts/nx-ci-cache.test.ts' },
      ]).stories,
    ).toEqual(SMOKE_STORIES);
  });

  test('with a component change, scans the stories of that change only', () => {
    expect(select(modified('.github/workflows/ci.yml', 'packages/ui/src/badge.tsx'))).toMatchObject(
      { mode: 'related', stories: ['packages/ui/stories/badge.stories.tsx'] },
    );
  });

  test('with a changed story, scans that story', () => {
    expect(
      select(modified('scripts/select-ci-scope.ts', 'packages/ui/stories/badge.stories.tsx'))
        .stories,
    ).toEqual(['packages/ui/stories/badge.stories.tsx']);
  });

  test.each([
    ['this selector', 'scripts/select-a11y-stories.ts'],
    ['the test of this selector', 'scripts/select-a11y-stories.test.ts'],
    ['the test runner config', 'apps/storybook/.storybook/test-runner.ts'],
    ['a design token', 'packages/design-tokens/src/css/theme.css'],
    ['the lockfile', 'bun.lock'],
    ['the root manifest', 'package.json'],
    ['the Nx config', 'nx.json'],
    ['another script', 'scripts/release.ts'],
    ['a module that the preview imports', 'packages/ui/src/themed.tsx'],
  ])('with %s, scans all stories', (_, path) => {
    expect(select(modified('.github/workflows/ci.yml', path)).mode).toBe('all');
  });

  test.each(['D', 'T'])('status %s on a CI file scans all stories', (status) => {
    expect(select([{ status, path: 'scripts/nx-ci-cache.ts' }]).mode).toBe('all');
  });

  test('a smoke story that the graph does not hold scans all stories', () => {
    const [missing] = SMOKE_STORIES;
    const without = {
      modules: stats.modules.filter((module) => module.name !== fromRepo(missing)),
    };
    expect(selectStories(modified('.github/workflows/ci.yml'), without)).toMatchObject({
      mode: 'all',
      reason: `the smoke story ${missing} is not in the module graph`,
    });
  });
});

describe('ci.yml lines that apply to all stories', () => {
  const diff = (...lines: string[]) =>
    [
      '--- a/.github/workflows/ci.yml',
      '+++ b/.github/workflows/ci.yml',
      '@@ -1 +1 @@',
      ...lines,
    ].join('\n');

  test.each([
    '-          bun-version: "1.4.4"',
    '+        uses: oven-sh/setup-bun@v2.3.0',
    "+        if: steps.a11y.outputs.mode != 'none'",
    '-          run() { bun run test-storybook -- --url http://127.0.0.1:6006 --ci "$@"; }',
    '+          mapfile -t stories < list.txt',
  ])('%s', (line) => {
    expect(ciLineForAllStories(diff('+      # unrelated', line))).toBe(line);
  });

  test('the Nx cache and browser install lines of #548 do not', () => {
    expect(
      ciLineForAllStories(
        diff(
          '+      - name: Restore Nx cache',
          '+          key: nx-v1-pr-cache',
          '-        run: cd apps/storybook && bunx playwright install --with-deps chromium',
          '+        run: cd apps/storybook && bunx playwright install --with-deps --only-shell chromium',
          ' context line with a11y',
        ),
      ),
    ).toBeUndefined();
  });
});

describe('a pull request into v3', () => {
  const [interaction] = INTERACTION_STORIES;
  const button = 'packages/ui/stories/button.stories.tsx';
  const related = (stories: string[], deferred: string[] = []) =>
    onlyInteractions({ mode: 'related', stories, deferred, reason: '' });
  const interactions = { mode: 'related', stories: INTERACTION_STORIES };

  test('runs only the interaction stories when a change reaches one', () => {
    expect(related([button, interaction])).toMatchObject(interactions);
  });

  test('runs them when the cap deferred them', () => {
    expect(related([button], [interaction])).toMatchObject(interactions);
  });

  test('runs them, not all stories, when the change can affect any story', () => {
    expect(onlyInteractions(select(modified('bun.lock')))).toMatchObject(interactions);
  });

  test('runs no story when no change reaches them', () => {
    for (const path of ['packages/ui/src/badge.tsx', 'docs/testing.md', 'scripts/nx-ci-cache.ts']) {
      expect(onlyInteractions(select(modified(path)))).toMatchObject({ mode: 'none', stories: [] });
    }
  });

  test('the interaction stories are real story files', () => {
    const root = path.join(import.meta.dirname, '..');
    for (const story of INTERACTION_STORIES) expect(existsSync(path.join(root, story))).toBe(true);
  });
});

describe('without a Storybook build', () => {
  test('a diff that NOT_UI ignores in full scans no story', () => {
    expect(selectWithoutGraph(modified('docs/testing.md', 'packages/ui/src/a.test.ts')).mode).toBe(
      'none',
    );
  });

  test.each([
    'packages/ui/src/badge.tsx',
    'bun.lock',
    'scripts/select-a11y-stories.ts',
    '.github/workflows/ci.yml',
  ])('%s selects all stories', (path) => {
    expect(selectWithoutGraph(modified('docs/testing.md', path)).mode).toBe('all');
  });

  test('an empty diff selects all stories', () => {
    expect(selectWithoutGraph([]).mode).toBe('all');
  });
});

describe('the module graph and NOT_UI', () => {
  test('a graph without NOT_UI paths passes', () => {
    expect(notUiInGraph(stats)).toEqual([]);
  });

  test('a NOT_UI path in the graph is reported', () => {
    const held = graph({ [ui('README.md')]: [ui('stories/badge.stories.tsx')] });
    expect(notUiInGraph(held)).toEqual(['packages/ui/README.md']);
  });
});

describe('in a merge commit', () => {
  const script = path.join(import.meta.dirname, 'select-a11y-stories.ts');
  const badge = 'packages/ui/src/badge.tsx';

  // The checkout of a pull request: a merge of the head into the base.
  function run(
    change: (dir: string) => void,
    { eventName = 'pull_request', baseRef = 'main', built = true, exitCode = 0 } = {},
  ) {
    const dir = mkdtempSync(path.join(tmpdir(), 'a11y-selection-'));
    const git = (...args: string[]) => {
      const env = {
        ...process.env,
        GIT_AUTHOR_NAME: 'test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      };
      const result = Bun.spawnSync(['git', '-c', 'commit.gpgsign=false', ...args], {
        cwd: dir,
        env,
      });
      expect(result.exitCode).toBe(0);
    };
    const write = (file: string, text: string) => {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), text);
    };
    try {
      git('init', '--quiet', '--initial-branch=main');
      write(badge, 'export const Badge = 1;\n');
      git('add', '.');
      git('commit', '--quiet', '-m', 'base');
      git('switch', '--quiet', '-c', 'head');
      change(dir);
      git('add', '--all');
      git('commit', '--quiet', '-m', 'head');
      git('switch', '--quiet', 'main');
      git('merge', '--quiet', '--no-ff', '-m', 'merge', 'head');
      // Written after the merge: the build output is not tracked.
      if (built) {
        write('apps/storybook/storybook-static/preview-stats.json', JSON.stringify(stats));
      }

      const output = path.join(dir, 'output');
      const result = Bun.spawnSync(['bun', script], {
        cwd: dir,
        env: {
          ...process.env,
          GITHUB_EVENT_NAME: eventName,
          GITHUB_BASE_REF: baseRef,
          GITHUB_OUTPUT: output,
          RUNNER_TEMP: dir,
        },
      });
      expect(result.exitCode).toBe(exitCode);
      return {
        output: readFileSync(output, 'utf8'),
        patterns: readFileSync(path.join(dir, 'a11y-stories.txt'), 'utf8'),
      };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const edit = (dir: string) => writeFileSync(path.join(dir, badge), 'export const Badge = 2;\n');

  test('writes one path pattern for each related story file', () => {
    expect(run(edit)).toEqual({
      output: 'mode=related\n',
      patterns: '/packages/ui/stories/badge\\.stories\\.tsx$\n',
    });
  });

  test('a rename runs all stories', () => {
    const rename = (dir: string) =>
      renameSync(path.join(dir, badge), path.join(dir, 'packages/ui/src/label.tsx'));
    expect(run(rename)).toEqual({ output: 'mode=all\n', patterns: '' });
  });

  test('into v3, an unrelated component runs no story', () => {
    expect(run(edit, { baseRef: 'v3' })).toEqual({ output: 'mode=none\n', patterns: '' });
  });

  test('into v3, a change that selects all stories runs the interaction stories', () => {
    expect(run(bun, { baseRef: 'v3' })).toEqual({
      output: 'mode=related\n',
      patterns: INTERACTION_STORIES.map((story) => `/${story.replace(/[.]/g, '\\.')}$\n`).join(''),
    });
  });

  test('into v3 without a build, a source change fails the job', () => {
    expect(run(edit, { baseRef: 'v3', built: false, exitCode: 1 }).output).toBe('mode=related\n');
  });

  test('a scheduled run scans all stories', () => {
    expect(run(edit, { eventName: 'schedule' })).toEqual({ output: 'mode=all\n', patterns: '' });
  });

  const ci = (dir: string) => {
    mkdirSync(path.join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(path.join(dir, '.github/workflows/ci.yml'), 'name: CI\n');
  };

  test('a CI-only change writes the smoke story patterns', () => {
    expect(run(ci)).toEqual({
      output: 'mode=related\n',
      patterns: SMOKE_STORIES.map((story) => `/${story.replace(/[.]/g, '\\.')}$\n`).join(''),
    });
  });

  const bun = (dir: string) => {
    mkdirSync(path.join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(path.join(dir, '.github/workflows/ci.yml'), 'bun-version: "1.5.0"\n');
  };

  test('a ci.yml change to the Bun version scans all stories', () => {
    expect(run(bun)).toEqual({ output: 'mode=all\n', patterns: '' });
  });

  test('a ci.yml change to the Bun version with a component change scans all stories', () => {
    expect(
      run((dir) => {
        bun(dir);
        edit(dir);
      }),
    ).toEqual({ output: 'mode=all\n', patterns: '' });
  });

  test('a scheduled run with a CI-only change scans all stories', () => {
    expect(run(ci, { eventName: 'schedule' })).toEqual({ output: 'mode=all\n', patterns: '' });
  });

  const document = (dir: string) => {
    mkdirSync(path.join(dir, 'docs'));
    writeFileSync(path.join(dir, 'docs/testing.md'), 'More text.\n');
  };

  test('without a build, a documentation change scans no story', () => {
    expect(run(document, { built: false })).toEqual({ output: 'mode=none\n', patterns: '' });
  });

  test('without a build, a source change fails the job', () => {
    expect(run(edit, { built: false, exitCode: 1 }).output).toBe('mode=all\n');
  });
});
