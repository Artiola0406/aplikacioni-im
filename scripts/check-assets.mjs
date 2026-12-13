import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const logoPath = join(root, 'assets', 'images', 'logo.png');

if (!existsSync(logoPath)) {
  errors.push('Required logo is missing: assets/images/logo.png');
} else if (!statSync(logoPath).isFile() || statSync(logoPath).size === 0) {
  errors.push('Required logo is empty or is not a file: assets/images/logo.png');
}

function listFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(entryPath));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }
  return files;
}

const sourceDirectory = join(root, 'src');
for (const filePath of listFiles(sourceDirectory)) {
  if (readFileSync(filePath, 'utf8').includes('logo.png.png')) {
    errors.push(`Forbidden logo filename reference in ${filePath.slice(root.length + 1)}`);
  }
}

if (existsSync(join(sourceDirectory, 'components', 'AppLogo.tsx'))) {
  errors.push('Duplicate component must be removed: src/components/AppLogo.tsx');
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log('Asset and AppLogo checks passed.');
}
