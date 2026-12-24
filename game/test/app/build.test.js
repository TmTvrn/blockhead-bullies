import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { stampOf } from '../../scripts/build.mjs';

test('a build says which commit it is, whether that was changed, and manages without git', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bb-stamp-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'package.json'), '{}');
  assert.match(stampOf(dir), /^no-git \d{4}-\d\d-\d\d$/);
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, stdio: 'ignore' });
  git('init');
  // In somebody's repository but not part of it.
  assert.match(stampOf(dir), /^no-git /);
  git('add', '.');
  git('commit', '-m', 'one');
  assert.match(stampOf(dir), /^[0-9a-f]{7,} \d{4}-\d\d-\d\d$/);
  await writeFile(join(dir, 'new.js'), '');
  assert.match(stampOf(dir), /^[0-9a-f]{7,}\+ \d{4}-\d\d-\d\d$/);
});
