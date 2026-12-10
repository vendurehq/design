// Copies the agent skills into the @vendure-io/ui package directory so they ship with the
// package: node_modules/@vendure-io/ui/skills then matches the installed version.
// The root `skills/` stays the single source (`npx skills add vendurehq/design` reads it).
// bun pm pack does not follow symlinks, so the package gets a real copy at pack time.
// Run from `prepack` in packages/ui; the copy is git-ignored.
import { cpSync, rmSync } from 'node:fs';

const source = new URL('../skills/', import.meta.url);
const target = new URL('../packages/ui/skills/', import.meta.url);

rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
console.log('Copied skills/ to packages/ui/skills/');
