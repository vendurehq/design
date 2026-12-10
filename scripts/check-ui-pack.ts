// pack:check for @vendure-io/ui: the dry run must list every file of the agent skills,
// so a consumer finds them at node_modules/@vendure-io/ui/skills.
import { Glob } from 'bun';

const root = new URL('../', import.meta.url);
const uiDirectory = new URL('packages/ui/', root);

const expected: string[] = [];
for await (const file of new Glob('**/*').scan({ cwd: new URL('skills/', root).pathname })) {
  expected.push(`skills/${file}`);
}
if (expected.length === 0) throw new Error('skills/ is empty.');

const pack = Bun.spawnSync(['bun', 'pm', 'pack', '--dry-run'], {
  cwd: uiDirectory.pathname,
  stdout: 'pipe',
  stderr: 'pipe',
});
const output = `${pack.stdout.toString()}\n${pack.stderr.toString()}`;
process.stdout.write(output);
if (pack.exitCode !== 0) throw new Error(`bun pm pack failed with exit code ${pack.exitCode}.`);

const missing = expected.filter((file) => !output.includes(` ${file}\n`));
if (missing.length > 0) {
  throw new Error(`The @vendure-io/ui package is missing skill files:\n${missing.join('\n')}`);
}
console.log(`@vendure-io/ui ships all ${expected.length} skill files.`);
