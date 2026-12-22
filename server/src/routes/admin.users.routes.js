'use strict';

const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { query } = require('../db/pool');
const { hashPassword } = require('../services/password');
const { requireAuth, requireSuperadmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireSuperadmin);

router.get('/users', async (req, res, next) => {
  try {
    const resUsers = await query(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC'
    );
    return res.json({ users: resUsers.rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      name: z.string().min(2).max(100),
      password: z.string().min(6),
      role: z.enum(['superadmin', 'operator']).default('operator')
    });
    const data = schema.parse(req.body || {});
    const insRes = await query(
      'INSERT INTO users (id, email, name, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING id, email, name, role, created_at',
      [
        crypto.randomUUID(),
        data.email.trim().toLowerCase(),
        data.name.trim(),
        hashPassword(data.password),
        data.role
      ]
    );
    return res.status(201).json({ user: insRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang aktif digunakan.' });
    }
    const delRes = await query('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
