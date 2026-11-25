const path = require('node:path');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
async function main() {
  const source = path.join(root, 'public', 'pack.png');
  const directory = path.join(root, 'public', 'images');
  await fs.mkdir(directory, { recursive: true });
  for (const width of [480, 800, 1200]) {
    const output = path.join(directory, `ar-clean-pack-${width}.webp`);
    const info = await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(output);
    process.stdout.write(`${path.basename(output)}: ${info.size} bytes\n`);
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
