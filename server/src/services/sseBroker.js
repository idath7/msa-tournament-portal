'use strict';

const channels = new Map(); // slug -> Set<res>

function subscribe(slug, res) {
  const key = String(slug || '').toLowerCase();
  if (!channels.has(key)) channels.set(key, new Set());
  channels.get(key).add(res);

  return () => {
    const set = channels.get(key);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) channels.delete(key);
  };
}

function sendSse(res, eventName, payload) {
  try {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    if (typeof res.flush === 'function') res.flush();
  } catch {
    // ignore broken socket
  }
}

function notifyTournamentUpdate(slug, reason = 'update', extra = {}) {
  const key = String(slug || '').toLowerCase();
  const payload = { slug: key, reason, ts: Date.now(), ...extra };
  const set = channels.get(key);
  if (set) {
    for (const res of set) {
      sendSse(res, 'update', payload);
    }
  }
  const globalSet = channels.get('__all__');
  if (globalSet) {
    for (const res of globalSet) {
      sendSse(res, 'update', payload);
    }
  }
}

function getSseStats() {
  let total = 0;
  const bySlug = {};
  for (const [slug, set] of channels.entries()) {
    bySlug[slug] = set.size;
    total += set.size;
  }
  return { total, bySlug };
}

// 15-second heartbeat keeps connections alive through Cloudflare Tunnel & Nginx
const heartbeat = setInterval(() => {
  for (const set of channels.values()) {
    for (const res of set) {
      try {
        res.write(': ping\n\n');
        if (typeof res.flush === 'function') res.flush();
      } catch {
        // ignore
      }
    }
  }
}, 15000);
heartbeat.unref();

module.exports = { subscribe, sendSse, notifyTournamentUpdate, getSseStats };
