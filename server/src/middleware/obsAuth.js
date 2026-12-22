'use strict';

const crypto = require('crypto');
const { query } = require('../db/pool');

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function verifyObsApiKeyForTournament(req, res, next) {
  try {
    const providedKey = String(req.headers['x-obs-api-key'] || req.query.apiKey || '').trim();
    if (!providedKey) {
      return res.status(401).json({ error: 'Header X-OBS-API-Key wajib disertakan.' });
    }

    let tournament = null;
    if (req.params.slug) {
      const tRes = await query('SELECT * FROM tournaments WHERE slug = $1', [
        String(req.params.slug).toLowerCase()
      ]);
      tournament = tRes.rows[0] || null;
    } else if (req.params.matchId) {
      const tRes = await query(
        `SELECT t.* FROM tournaments t
         JOIN matches m ON m.tournament_id = t.id
         WHERE m.id = $1`,
        [req.params.matchId]
      );
      tournament = tRes.rows[0] || null;
    }

    if (!tournament) {
      return res.status(404).json({ error: 'Turnamen atau pertandingan tidak ditemukan.' });
    }

    if (!safeCompare(providedKey, tournament.obs_api_key)) {
      return res.status(403).json({ error: 'OBS API Key tidak valid untuk turnamen ini.' });
    }

    req.obsTournament = tournament;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { verifyObsApiKeyForTournament };
