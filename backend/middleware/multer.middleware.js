import multer from "multer";

const storage = multer.memoryStorage();

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PRODUCT_VIDEO_SIZE = 100 * 1024 * 1024;

const productMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
]);

const imageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const logoMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);

const faviconMimeTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

const fileFilter = (allowed) => (_req, file, callback) => {
  if (!allowed.has(file.mimetype)) {
    return callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
  }
  callback(null, true);
};

export const productUpload = multer({
  storage,
  limits: { fileSize: MAX_PRODUCT_VIDEO_SIZE, files: 40, fields: 100 },
  fileFilter: fileFilter(productMimeTypes),
});

export const validateProductMediaSize = (req, _res, next) => {
  const files = req.files || (req.file ? [req.file] : []);
  const oversizedImage = files.find(
    (file) => file.mimetype.startsWith("image/") && file.size > MAX_PRODUCT_IMAGE_SIZE
  );

  if (oversizedImage) {
    const error = new Error("Product images must be 5 MB or smaller.");
    error.statusCode = 413;
    return next(error);
  }

  next();
};

export const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 20 },
  fileFilter: fileFilter(imageMimeTypes),
});

export const logoUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: fileFilter(logoMimeTypes),
});

export const faviconUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: fileFilter(faviconMimeTypes),
});

export const upload = productUpload;
