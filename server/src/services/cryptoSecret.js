'use strict';

const crypto = require('crypto');
const { config } = require('../config');

function deriveKey() {
  return crypto.createHash('sha256').update(`msa-secret-v1:${config.jwtSecret}`).digest();
}

function encryptText(plain) {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc1:${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

function decryptText(payload) {
  if (!payload || typeof payload !== 'string') return '';
  if (!payload.startsWith('enc1:')) return payload;
  const parts = payload.split(':');
  if (parts.length !== 4) return '';
  try {
    const [, ivHex, tagHex, encHex] = parts;
    const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
    return dec.toString('utf8');
  } catch {
    return '';
  }
}

module.exports = { encryptText, decryptText };
