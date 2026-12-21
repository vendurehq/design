import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  type Change,
  notUiInGraph,
  type Stats,
  selectStories,
  selectWithoutGraph,
} from './select-a11y-stories';

// Module names are relative to apps/storybook, as in preview-stats.json.
const ui = (file: string) => `./../../packages/ui/${file}`;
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

describe('no browser work', () => {
  test.each([
    'docs/testing.md',
    'README.md',
    'packages/ui/AGENTS.md',
    'skills/vendure-ui/references/component-decisions.md',
    'packages/design-lint/eslint/index.js',
    'packages/ui/src/button.test.tsx',
    'apps/storybook/visual/visual.spec.ts',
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
    ['the CI workflow', '.github/workflows/ci.yml'],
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
    { eventName = 'pull_request', built = true, exitCode = 0 } = {},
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

  test('a scheduled run scans all stories', () => {
    expect(run(edit, { eventName: 'schedule' })).toEqual({ output: 'mode=all\n', patterns: '' });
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
