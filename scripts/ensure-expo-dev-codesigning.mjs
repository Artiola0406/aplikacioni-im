/**
 * Expo CLI shkruan development-code-signing-settings me rename atomik në Windows;
 * kur dosja mungon, disa kërkesa paralele shkaktojnë ENOENT. Krijo dosjen para start-it.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SETTINGS_NAME = 'development-code-signing-settings-2.json';

const appJson = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
const projectId = appJson.expo?.extra?.eas?.projectId;
if (!projectId || typeof projectId !== 'string') {
  process.exit(0);
}

const dir = join(homedir(), '.expo', 'codesigning', projectId);
const filePath = join(dir, SETTINGS_NAME);
const defaults = {
  easProjectId: null,
  scopeKey: null,
  privateKey: null,
  certificateChain: null,
};

mkdirSync(dir, { recursive: true });

try {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('development-code-signing-settings') && name !== SETTINGS_NAME) {
      try {
        unlinkSync(join(dir, name));
      } catch {
        /* ignore */
      }
    }
  }
} catch {
  /* dosja e re */
}

if (!existsSync(filePath)) {
  writeFileSync(filePath, `${JSON.stringify(defaults, null, 2)}\n`, 'utf8');
}