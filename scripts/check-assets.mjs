import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const logoPath = join(root, 'assets', 'images', 'logo.png');

const REQUIRED_WEBP_SLUGS = [
  'pizza-margarita',
  'pizza-peperoni',
  'cheeseburger',
  'cheeseburger-klasik',
  'burger-pule-krokant',
  'coca-cola',
  'sallate-cezar',
  'sallate-greke',
  'limonade-shtepie',
  'palaqinka-nutella',
  'tiramisu',
];

if (!existsSync(logoPath)) {
  errors.push('Required logo is missing: assets/images/logo.png');
} else if (!statSync(logoPath).isFile() || statSync(logoPath).size === 0) {
  errors.push('Required logo is empty or is not a file: assets/images/logo.png');
}

const produkteDir = join(root, 'assets', 'images', 'produkte');
for (const slug of REQUIRED_WEBP_SLUGS) {
  const full = join(produkteDir, `${slug}.webp`);
  const thumb = join(produkteDir, `${slug}-thumb.webp`);
  if (!existsSync(full)) {
    errors.push(`Missing product webp: produkte/${slug}.webp`);
  }
  if (!existsSync(thumb)) {
    errors.push(`Missing product thumb: produkte/${slug}-thumb.webp`);
  }
  const legacy = join(produkteDir, `${slug}.jpg`);
  if (existsSync(legacy)) {
    errors.push(`Legacy JPG should be removed: produkte/${slug}.jpg`);
  }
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

const fototPath = join(sourceDirectory, 'data', 'fotot-produkteve.ts');
if (existsSync(fototPath) && /\.jpg/i.test(readFileSync(fototPath, 'utf8'))) {
  errors.push('fotot-produkteve.ts must use .webp, not .jpg');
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