import { useEffect, useState } from 'react';

export async function apiFetch(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };
  const body =
    options.body && !isFormData && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body;

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
    body
  });

  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = typeof data === 'object' && data?.error ? data.error : `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Compresses & resizes images in-browser via Canvas before uploading.
 * Keeps uploads fast from mobile devices & avoids server-side native binary dependencies.
 */
export async function compressImageFile(file, { maxSize = 900, quality = 0.85 } = {}) {
  if (!file || file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > maxSize || height > maxSize) {
      const ratio = Math.min(maxSize / width, maxSize / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const targetMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, targetMime, quality));
    if (!blob || blob.size >= file.size) return file;
    const ext = targetMime === 'image/png' ? '.png' : '.webp';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}${ext}`, { type: targetMime });
  } catch {
    return file;
  }
}

export async function uploadImage(endpoint, file, opts = {}) {
  const compressed = await compressImageFile(file, opts);
  const fd = new FormData();
  fd.append('file', compressed);
  const res = await apiFetch(endpoint, { method: 'POST', body: fd });
  return res.url;
}

export function useTournamentStream(slug, onUpdate) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!slug) return undefined;
    let es = null;
    let retryTimer = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      es = new EventSource(`/api/public/tournaments/${encodeURIComponent(slug)}/stream`);
      es.addEventListener('connected', () => setConnected(true));
      es.addEventListener('update', (ev) => {
        try {
          onUpdate?.(JSON.parse(ev.data));
        } catch {
          onUpdate?.({ reason: 'update' });
        }
      });
      es.onerror = () => {
        setConnected(false);
        es.close();
        if (!closed) {
          retryTimer = setTimeout(connect, 3500);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (es) es.close();
    };
  }, [slug]);

  return connected;
}

export function formatSchedule(iso) {
  if (!iso) return 'Jadwal menyusul';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Jadwal menyusul';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
