'use strict';

const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { config, ensureStorageDirs } = require('../config');

const ALLOWED_IMAGE_MIMES = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['image/svg+xml', '.svg']
]);

function makeImageUploader(category) {
  const safeCat = ['logos', 'banners', 'players'].includes(category) ? category : 'logos';
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      ensureStorageDirs();
      cb(null, path.join(config.uploadsDir, safeCat));
    },
    filename: (req, file, cb) => {
      const ext = ALLOWED_IMAGE_MIMES.get(file.mimetype) || '.png';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  });

  return multer({
    storage,
    limits: { fileSize: 6 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
        return cb(new Error('Format gambar tidak didukung (gunakan PNG, JPG, WebP, GIF, atau SVG).'));
      }
      return cb(null, true);
    }
  });
}

const uploadZipMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 150 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.toLowerCase().endsWith('.zip')) {
      return cb(new Error('File restore harus berformat .zip hasil backup MSA Portal.'));
    }
    return cb(null, true);
  }
});

module.exports = { makeImageUploader, uploadZipMemory };
