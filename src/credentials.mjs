import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import prompts from 'prompts';

function credentialsPath() {
  return join(homedir(), '.config', 'sogni', 'credentials');
}

function existingKeyInFile() {
  const p = credentialsPath();
  if (!existsSync(p)) return false;
  return /^SOGNI_API_KEY=/m.test(readFileSync(p, 'utf8'));
}

// The installed CLI owns the browser sign-in and saves the key itself.
function browserLogin(skillDir) {
  const r = spawnSync(process.execPath, [join(skillDir, 'sogni-agent.mjs'), 'login', '--no-update-check'], { stdio: 'inherit' });
  return r.status === 0;
}

export async function ensureCredentials({ skipPrompt = false, skillDir = null, isTty = process.stdin.isTTY } = {}) {
  if (skipPrompt) return { action: 'skipped-flag' };
  if (process.env.SOGNI_API_KEY) return { action: 'skipped-env' };
  if (existingKeyInFile()) return { action: 'skipped-file', path: credentialsPath() };

  // Releases before 3.85.0 have no browser sign-in. Piped input is a key for the prompt below.
  if (isTty && skillDir && existsSync(join(skillDir, 'browser-login.mjs'))) {
    const { how } = await prompts({
      type: 'select',
      name: 'how',
      message: 'Connect your Sogni account',
      choices: [
        { title: 'Sign in with my browser (recommended)', value: 'browser' },
        { title: 'Paste an API key', value: 'key' },
        { title: 'Skip for now', value: 'skip' },
      ],
    });
    if (how === 'browser') {
      return browserLogin(skillDir) ? { action: 'written', path: credentialsPath() } : { action: 'login-failed' };
    }
    if (how !== 'key') return { action: 'skipped-user' };
  }

  const { key } = await prompts({
    type: 'password',
    name: 'key',
    message: 'Sogni API key (get one at https://dashboard.sogni.ai/api-key). Leave blank to skip.',
  });

  if (!key) return { action: 'skipped-user' };

  const path = credentialsPath();
  mkdirSync(join(homedir(), '.config', 'sogni'), { recursive: true });
  writeFileSync(path, `SOGNI_API_KEY=${key}\n`, { mode: 0o600 });
  return { action: 'written', path };
}
