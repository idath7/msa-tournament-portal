'use strict';

const jwt = require('jsonwebtoken');
const { config } = require('../config');
const { query } = require('../db/pool');

const COOKIE_NAME = 'msa_portal_token';

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

function setAuthCookie(req, res, token) {
  const isHttps =
    config.cookieSecure === 'true' ||
    (config.cookieSecure === 'auto' && (req.secure || req.headers['x-forwarded-proto'] === 'https'));
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
    }
    const decoded = jwt.verify(token, config.jwtSecret);
    const userRes = await query('SELECT id, email, name, role FROM users WHERE id = $1', [decoded.sub]);
    if (userRes.rowCount === 0) {
      return res.status(401).json({ error: 'Sesi tidak valid atau akun telah dihapus.' });
    }
    req.user = userRes.rows[0];
    return next();
  } catch {
    return res.status(401).json({ error: 'Sesi login telah berakhir. Silakan login kembali.' });
  }
}

function requireSuperadmin(req, res, next) {
  if (!req.user || req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Superadmin.' });
  }
  return next();
}

module.exports = {
  COOKIE_NAME,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
  requireSuperadmin
};
