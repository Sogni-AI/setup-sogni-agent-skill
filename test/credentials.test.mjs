import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import prompts from 'prompts';
import { ensureCredentials } from '../src/credentials.mjs';
import { withTempHome } from './helpers.mjs';

test('skips when SOGNI_API_KEY env is set', async (t) => {
  withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  process.env.SOGNI_API_KEY = 'sk-env';
  t.after(() => { process.env.SOGNI_API_KEY = prev; });
  const result = await ensureCredentials();
  assert.equal(result.action, 'skipped-env');
});

test('skips when credentials file already has SOGNI_API_KEY', async (t) => {
  const home = withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  delete process.env.SOGNI_API_KEY;
  t.after(() => { if (prev !== undefined) process.env.SOGNI_API_KEY = prev; });
  mkdirSync(join(home, '.config/sogni'), { recursive: true });
  writeFileSync(join(home, '.config/sogni/credentials'), 'SOGNI_API_KEY=sk-existing\n');
  const result = await ensureCredentials();
  assert.equal(result.action, 'skipped-file');
});

test('prompts and writes file with 0o600 when nothing set', async (t) => {
  const home = withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  delete process.env.SOGNI_API_KEY;
  t.after(() => { if (prev !== undefined) process.env.SOGNI_API_KEY = prev; });
  prompts.inject(['sk-new-key']);
  const result = await ensureCredentials();
  const path = join(home, '.config/sogni/credentials');
  assert.ok(existsSync(path));
  assert.equal(readFileSync(path, 'utf8'), 'SOGNI_API_KEY=sk-new-key\n');
  // POSIX mode bits are not meaningful on Windows; skip the perm assertion there.
  if (process.platform !== 'win32') {
    assert.equal(statSync(path).mode & 0o777, 0o600);
  }
  assert.equal(result.action, 'written');
  assert.equal(result.path, path);
});

test('skip on empty input', async (t) => {
  withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  delete process.env.SOGNI_API_KEY;
  t.after(() => { if (prev !== undefined) process.env.SOGNI_API_KEY = prev; });
  prompts.inject(['']);
  const result = await ensureCredentials();
  assert.equal(result.action, 'skipped-user');
});

test('honors skipPrompt option', async (t) => {
  withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  delete process.env.SOGNI_API_KEY;
  t.after(() => { if (prev !== undefined) process.env.SOGNI_API_KEY = prev; });
  const result = await ensureCredentials({ skipPrompt: true });
  assert.equal(result.action, 'skipped-flag');
});

function noKey(t) {
  const home = withTempHome(t);
  const prev = process.env.SOGNI_API_KEY;
  delete process.env.SOGNI_API_KEY;
  t.after(() => { if (prev !== undefined) process.env.SOGNI_API_KEY = prev; });
  return home;
}

test('runs the browser sign-in of the installed CLI, which saves the key itself', async (t) => {
  const home = noKey(t);
  const path = join(home, '.config/sogni/credentials');
  writeFileSync(join(home, 'browser-login.mjs'), '');
  // Stands in for the CLI: it saves a key when asked to log in, unless a marker says to fail.
  writeFileSync(join(home, 'sogni-agent.mjs'), `
    import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
    import { dirname } from 'node:path';
    if (process.argv.slice(2).join(' ') !== 'login --no-update-check' || existsSync(${JSON.stringify(join(home, 'fail'))})) process.exit(1);
    mkdirSync(dirname(${JSON.stringify(path)}), { recursive: true });
    writeFileSync(${JSON.stringify(path)}, 'SOGNI_API_KEY=from-login\\n');
  `);
  writeFileSync(join(home, 'fail'), '');
  prompts.inject(['browser']);
  assert.deepEqual(await ensureCredentials({ skillDir: home, isTty: true }), { action: 'login-failed' });
  rmSync(join(home, 'fail'));
  prompts.inject(['browser']);
  assert.deepEqual(await ensureCredentials({ skillDir: home, isTty: true }), { action: 'written', path });
  assert.equal(readFileSync(path, 'utf8'), 'SOGNI_API_KEY=from-login\n');
});

test('still takes a pasted key, can be skipped, and asks an older CLI for a key only', async (t) => {
  const home = noKey(t);
  prompts.inject(['sk-older-cli']);
  assert.equal((await ensureCredentials({ skillDir: home, isTty: true })).action, 'written');
  rmSync(join(home, '.config'), { recursive: true });
  writeFileSync(join(home, 'browser-login.mjs'), '');
  prompts.inject(['skip']);
  assert.deepEqual(await ensureCredentials({ skillDir: home, isTty: true }), { action: 'skipped-user' });
  prompts.inject(['key', 'sk-pasted']);
  assert.equal((await ensureCredentials({ skillDir: home, isTty: true })).action, 'written');
  assert.equal(readFileSync(join(home, '.config/sogni/credentials'), 'utf8'), 'SOGNI_API_KEY=sk-pasted\n');
});

test('takes a key from piped input without asking how to sign in', async (t) => {
  const home = noKey(t);
  writeFileSync(join(home, 'browser-login.mjs'), '');
  prompts.inject(['sk-piped']);
  assert.equal((await ensureCredentials({ skillDir: home, isTty: undefined })).action, 'written');
  assert.equal(readFileSync(join(home, '.config/sogni/credentials'), 'utf8'), 'SOGNI_API_KEY=sk-piped\n');
});
