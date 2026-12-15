import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  type AffectedStories,
  codeSpan,
  findAffectedStories,
  importersOf,
  link,
  parseNameStatus,
  parseStoryIndex,
  renderComment,
} from './storybook-preview-comment.ts';

const PREVIEW = 'https://design-system-abc123-vendure.vercel.app';
const UI = 'packages/ui/src/components';
const STORIES = 'packages/ui/stories';

/** Entries as Storybook 10 writes them: paths are relative to `apps/storybook`. */
function storyIndex(files: { file: string; title: string; names: string[]; component?: string }[]) {
  const entries = files.flatMap(({ file, title, names, component }) =>
    names.map((name) => {
      const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return {
        type: 'story',
        subtype: 'story',
        id: `${slug(title)}--${slug(name)}`,
        name,
        title,
        importPath: `../../${STORIES}/${file}`,
        ...(component ? { componentPath: `../../${UI}/${component}` } : {}),
      };
    }),
  );
  return JSON.stringify({ v: 5, entries: Object.fromEntries(entries.map((e) => [e.id, e])) });
}

const modules = new Map([
  [`${UI}/atoms/button.tsx`, `import { LabelSwap } from './label-swap.tsx'; LabelSwap;`],
  [`${UI}/atoms/label-swap.tsx`, ''],
  [`${UI}/atoms/unused.tsx`, ''],
  [
    `${UI}/molecules/card.tsx`,
    `import { Button } from '@vendure-io/ui/components/atoms/button'; Button;`,
  ],
  [`${UI}/molecules/types.tsx`, ''],
  [
    `${STORIES}/button.stories.tsx`,
    `import { Button } from '../src/components/atoms/button.tsx'; Button;`,
  ],
  [`${STORIES}/button-guidance.stories.tsx`, ''],
  [
    `${STORIES}/card.stories.tsx`,
    `import { Card } from '../src/components/molecules/card.tsx';
     import { Button } from '../src/components/atoms/button.tsx';
     import { pixel } from './pixel.ts';
     import type { T } from '../src/components/molecules/types.tsx';
     const code = "import { U } from '../src/components/atoms/unused.tsx'";
     Card; Button; pixel;`,
  ],
  [`${STORIES}/pixel.ts`, ''],
]);

const index = storyIndex([
  {
    file: 'button.stories.tsx',
    title: 'Atoms/Button',
    names: ['Default', 'Sizes'],
    component: 'atoms/button.tsx',
  },
  {
    file: 'button-guidance.stories.tsx',
    title: 'Atoms/Button/Guidance',
    names: ['1 · Use `size`'],
  },
  { file: 'card.stories.tsx', title: 'Molecules/Card', names: ['Default'] },
]);

const affectedBy = (nameStatus: string[]) =>
  findAffectedStories(
    parseNameStatus(nameStatus.map((field) => `${field}\0`).join('')),
    parseStoryIndex(index),
    importersOf(modules),
  );

const render = (affected: AffectedStories | { unavailable: string }, previewUrl = PREVIEW) =>
  renderComment({
    previewUrl,
    headSha: 'a'.repeat(40),
    repository: 'vendurehq/design',
    pullNumber: '7',
    affected,
  });

const nothing: AffectedStories = {
  direct: [],
  usages: [],
  withoutStories: [],
  removed: [],
  shared: [],
};

describe('affected stories', () => {
  test('a changed story file lists all its stories', () => {
    const affected = affectedBy(['M', `${STORIES}/button.stories.tsx`]);
    expect(affected.direct.map((file) => file.stories.map((story) => story.id))).toEqual([
      ['atoms-button--default', 'atoms-button--sizes'],
    ]);
    expect(affected.usages).toEqual([]);
  });

  test('a changed component lists its own pages first and its other users after', () => {
    const affected = affectedBy(['M', `${UI}/atoms/button.tsx`]);
    expect(affected.direct.map((file) => file.title)).toEqual([
      'Atoms/Button',
      'Atoms/Button/Guidance',
    ]);
    expect(affected.usages.map(({ file, via }) => [file.title, via])).toEqual([
      ['Molecules/Card', [`${UI}/atoms/button.tsx`]],
    ]);
  });

  test('a part that no story imports lists the stories of its users', () => {
    const affected = affectedBy(['M', `${UI}/atoms/label-swap.tsx`]);
    expect(affected.direct).toEqual([]);
    expect(affected.usages.map(({ file }) => file.title)).toEqual([
      'Atoms/Button',
      'Molecules/Card',
    ]);
  });

  test('a changed story helper lists the stories that import it', () => {
    const affected = affectedBy(['M', `${STORIES}/pixel.ts`]);
    expect(affected.usages.map(({ file }) => file.title)).toEqual(['Molecules/Card']);
  });

  test('a type import and code in a string are not a use', () => {
    const affected = affectedBy([
      'M',
      `${UI}/atoms/unused.tsx`,
      'M',
      `${UI}/molecules/types.tsx`,
      'A',
      `${STORIES}/not-in-build.stories.tsx`,
    ]);
    expect(affected).toEqual({
      ...nothing,
      withoutStories: [
        `${UI}/atoms/unused.tsx`,
        `${UI}/molecules/types.tsx`,
        `${STORIES}/not-in-build.stories.tsx`,
      ],
    });
  });

  test('a rename uses the new path, and a deleted file gets no link', () => {
    const affected = affectedBy([
      'R087',
      `${STORIES}/old.stories.tsx`,
      `${STORIES}/card.stories.tsx`,
      'D',
      `${UI}/atoms/gone.tsx`,
      'D',
      `${STORIES}/gone.stories.tsx`,
    ]);
    expect(affected.direct.map((file) => file.title)).toEqual(['Molecules/Card']);
    expect(affected.removed).toEqual([`${UI}/atoms/gone.tsx`, `${STORIES}/gone.stories.tsx`]);
    expect(affected.withoutStories).toEqual([]);
  });

  test('shared code gets a note, and tests, docs and workflows get nothing', () => {
    const affected = affectedBy([
      'M',
      'packages/ui/src/lib/utils.ts',
      'M',
      'packages/ui/src/lib/utils.test.ts',
      'M',
      `${UI}/atoms/button.test.tsx`,
      'M',
      'docs/testing.md',
      'M',
      '.github/workflows/ci.yml',
    ]);
    expect(affected).toEqual({ ...nothing, shared: ['packages/ui/src/lib/utils.ts'] });
  });

  test('a story index without entries is an error, and unusable entries are skipped', () => {
    expect(() => parseStoryIndex('{"v":5}')).toThrow();
    expect(() => parseStoryIndex('<html>')).toThrow();
    const entry = { type: 'story', title: 'T', name: 'N', importPath: './a.stories.tsx' };
    const entries = {
      docs: { ...entry, id: 'a--docs', type: 'docs' },
      noPath: { ...entry, id: 'a--b', importPath: undefined },
      badId: { ...entry, id: 'a--b)](https://evil.example' },
      empty: null,
    };
    expect(parseStoryIndex(JSON.stringify({ entries }))).toEqual([]);
  });
});

describe('comment', () => {
  test('links the commit, the preview and each story', () => {
    const comment = render(affectedBy(['M', `${UI}/atoms/button.tsx`]));
    expect(comment).toBe(`Storybook-Preview-URL: ${PREVIEW}

Built from commit [\`aaaaaaa\`](https://github.com/vendurehq/design/pull/7/commits/${'a'.repeat(40)}).

**Stories of the changed files**

- **[Atoms/Button](${PREVIEW}/?path=/story/atoms-button--default):** [Default](${PREVIEW}/?path=/story/atoms-button--default) · [Sizes](${PREVIEW}/?path=/story/atoms-button--sizes)
- **[Atoms/Button/Guidance](${PREVIEW}/?path=/story/atoms-button-guidance--1-use-size-):** [1 · Use \\\`size\\\`](${PREVIEW}/?path=/story/atoms-button-guidance--1-use-size-)

<details>
<summary>1 more story file uses a changed file</summary>

- [Molecules/Card](${PREVIEW}/?path=/story/molecules-card--default): \`atoms/button.tsx\`

</details>
`);
  });

  test('says so when there is nothing to link', () => {
    expect(render(nothing)).toContain(
      'No component or story changed, so there are no story links.',
    );
    const unavailable = render({ unavailable: 'the changed files could not be read.' });
    expect(unavailable).toContain('No story links: the changed files could not be read.');
    expect(unavailable).toContain(`Storybook-Preview-URL: ${PREVIEW}\n`);
    for (const comment of [render(nothing), unavailable]) expect(comment).not.toContain('?path=');
  });

  test.each([
    '',
    'http://a.vercel.app',
    'https://evil.example',
    'https://a.vercel.app.evil.example',
    'https://a.vercel.app/x',
    'https://a.vercel.app\n@team',
  ])('rejects %j as a preview URL', (url) => {
    expect(() => render(nothing, url)).toThrow('no valid preview URL');
  });

  test('stays under the GitHub limit and counts what it leaves out', () => {
    const files = Array.from({ length: 400 }, (_, i) => ({
      path: `${STORIES}/${i}.stories.tsx`,
      title: `Title ${i} ${'x'.repeat(300)}`,
      stories: Array.from({ length: 60 }, (_, n) => ({ id: `s-${i}--${n}`, name: `Story ${n}` })),
    }));
    const paths = files.map((file) => file.path);
    const comment = render({
      direct: files,
      usages: files.map((file) => ({ file, via: paths.slice(0, 5) })),
      withoutStories: paths,
      removed: paths,
      shared: paths,
    });
    expect(comment.length).toBeLessThan(65_536);
    expect(comment).toContain('[Story 29]');
    expect(comment).not.toContain('[Story 30]');
    expect(comment).toContain(' and 30 more\n');
    expect(comment).toMatch(/\n- and \d+ more story files\n/);
    expect(comment).toContain(' and 390 more');
  });

  test('keeps names and paths inert', () => {
    expect(link('a](https://evil.example) <img> @team\n# x', 'u')).toBe(
      '[a\\](https://evil.example) \\<img\\> @team # x](u)',
    );
    expect(link('‮​', 'u')).toBe('[Untitled](u)');
    expect(codeSpan('a`b``c\n@team #1.tsx')).toBe('``` a`b``c @team #1.tsx ```');
    expect(codeSpan('x'.repeat(500)).length).toBe(122);
  });
});

// The steps need Bash and Git. CI always runs them.
const canRunSteps = Boolean(process.env.CI || (Bun.which('bash') && Bun.which('git')));

/**
 * Runs the steps of the real workflow file. The shell steps run in bash, in a
 * checkout of a merge commit. The shared actions, the comment actions and `gh`
 * are replaced, and GitHub is the `comments` array.
 */
describe.skipIf(!canRunSteps)('deploy-preview workflow', () => {
  interface Step {
    name: string;
    id?: string;
    if?: string;
    uses?: string;
    run?: string;
    env?: Record<string, string>;
    with?: Record<string, string>;
  }
  interface Run {
    head: string;
    /** The head of the pull request when the run checks it. */
    latest?: string;
    fails?: string;
    cancelled?: boolean;
    url?: string;
  }

  const workflow = join(import.meta.dir, '../.github/workflows/deploy-preview.yml');
  const steps = (
    Bun.YAML.parse(readFileSync(workflow, 'utf8')) as { jobs: { deploy: { steps: Step[] } } }
  ).jobs.deploy.steps;
  let root: string;
  let checkout: string;
  let head: string;

  /**
   * The whole environment of each command. It leaves out the caller's `GIT_*`
   * variables, config and hooks, and no Git transport is allowed.
   */
  const isolatedEnv = () => ({
    PATH: `${join(root, 'bin')}:${dirname(process.execPath)}:${process.env.PATH}`,
    HOME: root,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_ALLOW_PROTOCOL: 'none',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
    GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
  });
  const git = (...args: string[]) => {
    const result = Bun.spawnSync(['git', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: checkout,
      env: isolatedEnv(),
    });
    if (!result.success) throw new Error(result.stderr.toString());
    return result.stdout.toString().trim();
  };
  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(checkout, path)), { recursive: true });
    writeFileSync(join(checkout, path), content);
  };

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'preview-comment-'));
    checkout = join(root, 'checkout');
    mkdirSync(join(root, 'bin'));
    writeFileSync(
      join(root, 'bin/gh'),
      '#!/bin/bash\n[[ -n "$LATEST" && "$*" == "api repos/vendurehq/design/pulls/7 --jq .head.sha" ]] && echo "$LATEST"\n',
    );
    chmodSync(join(root, 'bin/gh'), 0o755);

    mkdirSync(checkout);
    git('init', '-q', '--template=', '-b', 'base');
    for (const [path, source] of modules) write(path, source);
    write('.gitignore', 'storybook-static\n');
    const script = 'scripts/storybook-preview-comment.ts';
    write(script, readFileSync(join(import.meta.dir, 'storybook-preview-comment.ts'), 'utf8'));
    git('add', '--', '.gitignore', script, ...modules.keys());
    git('commit', '-qm', 'base');
    git('checkout', '-qb', 'feature');
    const button = `${UI}/atoms/button.tsx`;
    write(button, `${modules.get(button)} // changed`);
    git('add', '--', button);
    git('commit', '-qm', 'feature');
    head = git('rev-parse', 'HEAD');
    git('checkout', '-q', 'base');
    git('merge', '-q', '--no-ff', '-m', 'merge', 'feature');
    write('apps/storybook/storybook-static/index.json', index);
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  function runWorkflow(comments: string[], run: Run) {
    const { fails, cancelled = false, url = PREVIEW } = run;
    const temp = mkdtempSync(join(root, 'temp-'));
    const done: Record<string, { outcome: string; outputs: Record<string, string> }> = {};
    const context = {
      steps: new Proxy(done, {
        get: (target, id: string) => target[id] ?? { outcome: 'skipped', outputs: {} },
      }),
      github: {
        event: { pull_request: { number: 7, head: { sha: run.head } } },
        token: 'token',
      },
      runner: { temp },
      secrets: {},
      vars: {},
    };
    let failed = false;

    const evaluate = (expression: string) =>
      new Function(
        ...Object.keys(context),
        'cancelled',
        'failure',
        `return ${expression.replace('deployment-url', 'deploymentUrl').replace('comment-id', 'commentId')}`,
      )(
        ...Object.values(context),
        () => cancelled,
        () => failed && !cancelled,
      );
    const expand = (values: Record<string, string> = {}) =>
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
          key,
          String(value).replace(/\$\{\{(.+?)\}\}/g, (_, code) => String(evaluate(code) ?? '')),
        ]),
      );

    const log: Record<string, string> = {};
    for (const step of steps) {
      const condition = step.if?.replace(/^\$\{\{(.+)\}\}$/, '$1') ?? '!cancelled() && !failure()';
      let outcome = 'skipped';
      const outputs: Record<string, string> = {};
      if (evaluate(condition)) {
        const inputs = expand(step.with);
        outcome = fails === step.name ? 'failure' : 'success';
        if (outcome === 'success' && step.run) {
          const outputFile = join(temp, `${Object.keys(log).length}.output`);
          const result = Bun.spawnSync(['bash', '-e', '-c', step.run], {
            cwd: checkout,
            env: {
              ...isolatedEnv(),
              GITHUB_SERVER_URL: 'https://github.com',
              GITHUB_REPOSITORY: 'vendurehq/design',
              GITHUB_RUN_ID: '99',
              GITHUB_RUN_ATTEMPT: '2',
              GITHUB_OUTPUT: outputFile,
              LATEST: run.latest ?? run.head,
              ...expand(step.env),
            },
          });
          if (!result.success) outcome = 'failure';
          const written = existsSync(outputFile) ? readFileSync(outputFile, 'utf8') : '';
          for (const line of written.split('\n').filter(Boolean)) {
            const [key, value] = line.split('=');
            outputs[key as string] = value as string;
          }
        } else if (outcome === 'success' && step.id === 'deploy_vercel') {
          outputs.deploymentUrl = url;
        } else if (outcome === 'success' && step.uses?.includes('/find-comment@')) {
          const found = comments.findIndex((body) => body.includes(inputs['body-includes'] ?? ''));
          outputs.commentId = found < 0 ? '' : String(found + 1);
        } else if (outcome === 'success' && step.uses?.includes('/create-or-update-comment@')) {
          const body = inputs.body || readFileSync(inputs['body-path'] as string, 'utf8');
          const id = Number(inputs['comment-id']);
          if (id) comments[id - 1] = body;
          else comments.push(body);
        }
      }
      if (outcome === 'failure') failed = true;
      log[step.name] = outcome;
      if (step.id) done[step.id] = { outcome, outputs };
    }
    return { failed, log };
  }

  const OLD = 'b'.repeat(40);
  const OLD_COMMENT = 'Storybook-Preview-URL: https://old.vercel.app\n';

  test('a successful deploy posts the preview with its story links', () => {
    const comments: string[] = ['Unrelated'];
    expect(runWorkflow(comments, { head }).failed).toBe(false);
    expect(comments).toHaveLength(2);
    expect(comments[1]).toStartWith(`Storybook-Preview-URL: ${PREVIEW}\n`);
    expect(comments[1]).toContain(`/pull/7/commits/${head})`);
    expect(comments[1]).toContain(`(${PREVIEW}/?path=/story/atoms-button--sizes)`);
  });

  test.each([
    'Checkout repository',
    'Setup Vercel Environment',
    'Deploy to Vercel',
  ])('a failure in "%s" replaces the old link, and the next success replaces the failure', (step) => {
    const comments = [OLD_COMMENT];
    expect(runWorkflow(comments, { head, fails: step }).failed).toBe(true);
    expect(comments).toEqual([
      `Storybook-Preview-URL: none

**The preview for commit [\`${head.slice(0, 7)}\`](https://github.com/vendurehq/design/pull/7/commits/${head}) failed.** There is no Storybook link for it. [Open the failed run](https://github.com/vendurehq/design/actions/runs/99/attempts/2).
`,
    ]);
    runWorkflow(comments, { head });
    expect(comments).toHaveLength(1);
    expect(comments[0]).toStartWith(`Storybook-Preview-URL: ${PREVIEW}\n`);
  });

  test('a first deploy that fails posts one comment', () => {
    const comments: string[] = [];
    runWorkflow(comments, { head, fails: 'Deploy to Vercel' });
    expect(comments).toHaveLength(1);
    expect(comments[0]).not.toContain('vercel.app');
  });

  test('a run for an older commit or a cancelled run leaves the comment as it is', () => {
    for (const fails of [undefined, 'Deploy to Vercel']) {
      const comments = [OLD_COMMENT];
      runWorkflow(comments, { head, latest: OLD, fails });
      runWorkflow(comments, { head, fails, cancelled: true });
      expect(comments).toEqual([OLD_COMMENT]);
    }
  });

  test('nothing is posted when GitHub does not answer', () => {
    const comments = [OLD_COMMENT];
    expect(runWorkflow(comments, { head, latest: '' }).failed).toBe(true);
    expect(runWorkflow(comments, { head, fails: 'Find Comment' }).failed).toBe(true);
    expect(comments).toEqual([OLD_COMMENT]);
  });

  test('a deploy without a usable URL is a failure', () => {
    for (const url of ['', 'https://evil.example']) {
      const comments = [OLD_COMMENT];
      expect(runWorkflow(comments, { head, url }).failed).toBe(true);
      expect(comments[0]).toStartWith('Storybook-Preview-URL: none\n');
    }
  });

  test('a failed story list keeps the working preview link', () => {
    const comments: string[] = [];
    runWorkflow(comments, { head, fails: 'Write the preview comment' });
    expect(comments[0]).toStartWith(`Storybook-Preview-URL: ${PREVIEW}\n`);
    expect(comments[0]).toContain('No story links: the list could not be created.');
  });

  test('a checkout that is not the merge commit gets no story links', () => {
    const comments: string[] = [];
    expect(runWorkflow(comments, { head: OLD }).failed).toBe(false);
    expect(comments[0]).toContain('No story links: the changed files could not be read.');
  });

  test('a build without a story index keeps the preview link', () => {
    const file = join(checkout, 'apps/storybook/storybook-static/index.json');
    rmSync(file);
    const comments: string[] = [];
    expect(runWorkflow(comments, { head }).failed).toBe(false);
    write('apps/storybook/storybook-static/index.json', index);
    expect(comments[0]).toStartWith(`Storybook-Preview-URL: ${PREVIEW}\n`);
    expect(comments[0]).toContain('the built Storybook has no readable story index.');
  });

  test('no shell step contains an expression', () => {
    for (const step of steps) expect(step.run ?? '').not.toContain('${{');
  });
});
