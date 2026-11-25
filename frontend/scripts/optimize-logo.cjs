const sharp = require("sharp");

sharp("app/icon.png")
  .resize(128, 128, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png({ compressionLevel: 9, palette: true })
  .toFile("public/logo-small.png")
  .then((info) => {
    process.stdout.write(`logo-small.png ${info.size} bytes\n`);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
