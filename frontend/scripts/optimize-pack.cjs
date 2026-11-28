const path = require('node:path');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
async function writeWebp(source, name, widths, quality = 82) {
  for (const width of widths) {
    const output = path.join(root, 'public', 'images', `${name}-${width}.webp`);
    const info = await sharp(path.join(root, 'public', source)).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(output);
    process.stdout.write(`${path.basename(output)}: ${info.size} bytes\n`);
  }
}
async function main() {
  await fs.mkdir(path.join(root, 'public', 'images'), { recursive: true });
  await writeWebp('pack.png', 'ar-clean-pack', [480, 800, 1200]);
  await writeWebp('hero.png', 'ar-clean-hero', [640, 1080, 1600]);
  await writeWebp('logo.png', 'ar-clean-logo', [96, 192], 88);
  await sharp(path.join(root, 'public', 'logo.png')).resize(64, 64).png({ compressionLevel: 9, palette: true }).toFile(path.join(root, 'public', 'images', 'ar-clean-icon.png'));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
