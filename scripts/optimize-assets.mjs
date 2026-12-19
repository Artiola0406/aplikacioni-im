/**
 * Një-herësh: backup → WebP produkte (thumb 400px, full 800px) → logo PNG 512px.
 * Përdorim: node scripts/optimize-assets.mjs
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const imagesDir = join(root, 'assets', 'images');
const produkteDir = join(imagesDir, 'produkte');
const backupRoot = join(root, 'assets-original', 'images');

const PRODUCT_SLUGS = [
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

const UNUSED_ASSETS = [
  join(imagesDir, 'icon.png'),
  join(imagesDir, 'tutorial-web.png'),
  join(imagesDir, 'react-logo.png'),
  join(imagesDir, 'react-logo@2x.png'),
  join(imagesDir, 'react-logo@3x.png'),
  join(imagesDir, 'android-icon-background.png'),
  join(imagesDir, 'android-icon-foreground.png'),
  join(imagesDir, 'android-icon-monochrome.png'),
];

function walkFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(p));
    else if (entry.isFile()) out.push(p);
  }
  return out;
}

function totalBytes(dir) {
  return walkFiles(dir).reduce((sum, f) => sum + statSync(f).size, 0);
}

function formatKb(bytes) {
  return `${Math.round(bytes / 1024)} KB`;
}

async function audit() {
  console.log('\n--- Audit assets ---\n');
  const files = walkFiles(join(root, 'assets')).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
  for (const f of files.sort()) {
    const meta = await sharp(f).metadata().catch(() => null);
    const size = statSync(f).size;
    const dims = meta?.width && meta?.height ? `${meta.width}x${meta.height}` : '?';
    console.log(`${relative(root, f)} | ${dims} | ${formatKb(size)}`);
  }
  console.log(`\nTotal assets/: ${formatKb(totalBytes(join(root, 'assets')))}\n`);
}

function ensureBackup() {
  if (existsSync(backupRoot)) {
    console.log('Backup exists, skipping copy:', relative(root, backupRoot));
    return;
  }
  mkdirSync(dirname(backupRoot), { recursive: true });
  cpSync(imagesDir, backupRoot, { recursive: true });
  console.log('Backed up to', relative(root, backupRoot));
}

async function optimizeProducts() {
  for (const slug of PRODUCT_SLUGS) {
    const jpg = join(produkteDir, `${slug}.jpg`);
    const input = existsSync(jpg) ? jpg : join(produkteDir, `${slug}.webp`);
    if (!existsSync(jpg) && !existsSync(join(produkteDir, `${slug}.webp`))) {
      console.warn('Skip missing product source:', slug);
      continue;
    }
    const source = existsSync(jpg) ? jpg : join(produkteDir, `${slug}.webp`);

    const fullOut = join(produkteDir, `${slug}.webp`);
    const thumbOut = join(produkteDir, `${slug}-thumb.webp`);

    await sharp(source)
      .resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(fullOut);

    await sharp(source)
      .resize({ width: 400, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(thumbOut);

    const fullKb = Math.round(statSync(fullOut).size / 1024);
    const thumbKb = Math.round(statSync(thumbOut).size / 1024);
    console.log(`${slug}: full ${fullKb} KB, thumb ${thumbKb} KB`);

    if (existsSync(jpg)) {
      rmSync(jpg);
    }
  }
}

async function optimizeLogo() {
  const logoPath = join(imagesDir, 'logo.png');
  if (!existsSync(logoPath)) {
    throw new Error('logo.png missing');
  }
  const tmp = join(imagesDir, 'logo.png.tmp');
  await sharp(logoPath)
    .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: true })
    .toFile(tmp);
  rmSync(logoPath);
  copyFileSync(tmp, logoPath);
  rmSync(tmp);
  console.log('logo.png:', formatKb(statSync(logoPath).size));
}

function removeUnused() {
  for (const p of UNUSED_ASSETS) {
    if (existsSync(p)) {
      rmSync(p);
      console.log('Removed unused:', relative(root, p));
    }
  }
}

async function main() {
  await audit();
  ensureBackup();
  await optimizeProducts();
  await optimizeLogo();
  removeUnused();
  console.log('\n--- Pas optimizimit ---\n');
  await audit();
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});