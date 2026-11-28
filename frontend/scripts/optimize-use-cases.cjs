const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
(async () => {
  const output = path.join(root, 'public', 'images', 'use-cases');
  await fs.mkdir(output, { recursive: true });
  for (const name of ['kitchen', 'glass', 'bathroom']) {
    for (const width of [512, 900]) {
      const result = await sharp(path.join(root, 'artifacts', 'use-cases', `${name}.png`)).resize({ width, height: Math.round(width * 2 / 3), fit: 'cover' }).webp({ quality: 80, effort: 5 }).toFile(path.join(output, `${name}-${width}.webp`));
      process.stdout.write(`${name}-${width}.webp: ${result.size} bytes\n`);
    }
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
