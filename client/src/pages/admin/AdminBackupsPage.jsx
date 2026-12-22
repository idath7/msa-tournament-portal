import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  HardDrive,
  CloudUpload,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Link2,
  Save,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { apiFetch, formatBytes } from '../../api/client';

export default function AdminBackupsPage() {
  const { user } = useOutletContext();
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [oauthRedirectUri, setOauthRedirectUri] = useState('');
  const [settings, setSettings] = useState({
    autoEnabled: false,
    intervalHours: 24,
    keepLocal: 14,
    gdrive: {
      mode: 'none',
      folderId: '',
      oauthClientId: '',
      oauthClientSecret: '',
      serviceAccountJson: '',
      hasOauthClientSecret: false,
      hasOauthRefreshToken: false,
      hasServiceAccount: false,
      serviceAccountEmail: ''
    }
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const res = await apiFetch('/api/admin/backups');
      setLogs(res.logs || []);
      setOauthRedirectUri(res.oauthRedirectUri || '');
      setSettings((prev) => ({
        ...res.settings,
        gdrive: {
          ...res.settings.gdrive,
          oauthClientSecret: '',
          serviceAccountJson: ''
        }
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
    const gdriveStatus = searchParams.get('gdrive');
    if (gdriveStatus === 'connected') {
      setMessage('Google Drive OAuth2 berhasil terhubung!');
    } else if (gdriveStatus === 'error') {
      setError(searchParams.get('msg') || 'Gagal menghubungkan Google Drive.');
    }
  }, [searchParams]);

  const handleRunBackup = async (uploadToGdrive) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch('/api/admin/backups/run', {
        method: 'POST',
        body: { uploadToGdrive }
      });
      setMessage(
        res.log.error_message ||
          `Backup selesai: ${res.log.filename} (${formatBytes(res.log.size_bytes)}) — ${res.log.storage_type}`
      );
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/admin/backups/settings', {
        method: 'PATCH',
        body: {
          autoEnabled: settings.autoEnabled,
          intervalHours: Number(settings.intervalHours),
          keepLocal: Number(settings.keepLocal),
          gdrive: {
            mode: settings.gdrive.mode,
            folderId: settings.gdrive.folderId,
            oauthClientId: settings.gdrive.oauthClientId,
            oauthClientSecret: settings.gdrive.oauthClientSecret || undefined,
            serviceAccountJson: settings.gdrive.serviceAccountJson || undefined
          }
        }
      });
      setMessage('Pengaturan backup & Google Drive berhasil disimpan.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConnectOAuth = async () => {
    setError('');
    try {
      const res = await apiFetch('/api/admin/backups/gdrive/oauth-url');
      window.location.href = res.url;
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTestGdrive = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch('/api/admin/backups/gdrive/test', { method: 'POST' });
      setMessage(`Koneksi Google Drive OK! Target: ${res.target}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (
      !window.confirm(
        `PERINGATAN: Restore dari "${file.name}" akan mengganti seluruh data database & file upload saat ini. Lanjutkan?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/backups/restore', { method: 'POST', body: fd });
      setMessage(`${res.message} (${res.restoredFiles} file media dipulihkan).`);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLocal = async (filename) => {
    if (!window.confirm(`Hapus file backup lokal ${filename}?`)) return;
    await apiFetch(`/api/admin/backups/${encodeURIComponent(filename)}`, { method: 'DELETE' });
    loadData();
  };

  const isSuper = user?.role === 'superadmin';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-condensed text-3xl font-extrabold text-white">
            SISTEM BACKUP & GOOGLE DRIVE
          </h1>
          <p className="text-xs text-slate-400">
            Arsip portabel <code>.zip</code> berisi seluruh tabel PostgreSQL (lintas versi PG 10–19+) + media upload logo & foto pemain.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleRunBackup(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white disabled:opacity-50"
          >
            <HardDrive className="w-4 h-4 text-indigo-400" /> Backup Lokal Sekarang
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleRunBackup(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 disabled:opacity-50"
          >
            <CloudUpload className="w-4 h-4" /> Backup + Google Drive
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Settings Form (Superadmin) */}
      {isSuper && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Auto Schedule */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-amber-300 uppercase tracking-wider">
                Jadwal Auto-Backup & Retensi Lokal
              </h2>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoEnabled}
                  onChange={(e) => setSettings({ ...settings, autoEnabled: e.target.checked })}
                />
                <span>Aktifkan Backup Otomatis Terjadwal (Lokal + Google Drive jika aktif)</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Interval (Jam)</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={settings.intervalHours}
                    onChange={(e) => setSettings({ ...settings, intervalHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Simpan Maks. File Lokal</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={settings.keepLocal}
                    onChange={(e) => setSettings({ ...settings, keepLocal: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <h3 className="text-xs font-bold text-rose-300 uppercase mb-2">
                  Restore Database & Media dari File .zip
                </h3>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-200 cursor-pointer">
                  <RotateCcw className="w-4 h-4" /> Pilih File Backup (.zip) untuk Restore
                  <input type="file" accept=".zip" onChange={handleRestore} className="hidden" />
                </label>
              </div>
            </div>

            {/* Google Drive Config */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-indigo-300 uppercase tracking-wider">
                Integrasi Google Drive (API v3)
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Metode Autentikasi</label>
                  <select
                    value={settings.gdrive.mode}
                    onChange={(e) =>
                      setSettings({ ...settings, gdrive: { ...settings.gdrive, mode: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="none">Nonaktif (Lokal saja)</option>
                    <option value="oauth2">OAuth2 (Akun Google Pribadi)</option>
                    <option value="service_account">Service Account (Shared Drive / Workspace)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Google Drive Folder ID</label>
                  <input
                    value={settings.gdrive.folderId}
                    onChange={(e) =>
                      setSettings({ ...settings, gdrive: { ...settings.gdrive, folderId: e.target.value } })
                    }
                    placeholder="Contoh: 1AbCdEfGhIjKlMnOp..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              {settings.gdrive.mode === 'oauth2' && (
                <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">
                    Authorized Redirect URI (salin ke Google Cloud Console):
                    <code className="block mt-1 p-1.5 rounded bg-slate-900 text-amber-300 break-all">
                      {oauthRedirectUri}
                    </code>
                  </div>
                  <input
                    value={settings.gdrive.oauthClientId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gdrive: { ...settings.gdrive, oauthClientId: e.target.value }
                      })
                    }
                    placeholder="Google OAuth Client ID"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="password"
                    value={settings.gdrive.oauthClientSecret}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gdrive: { ...settings.gdrive, oauthClientSecret: e.target.value }
                      })
                    }
                    placeholder={
                      settings.gdrive.hasOauthClientSecret
                        ? 'Client Secret tersimpan (kosongkan jika tidak diubah)'
                        : 'Google OAuth Client Secret'
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleConnectOAuth}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {settings.gdrive.hasOauthRefreshToken
                        ? 'Hubungkan Ulang Google Drive'
                        : 'Hubungkan Google Drive'}
                    </button>
                    {settings.gdrive.hasOauthRefreshToken && (
                      <span className="text-[11px] text-emerald-400 font-semibold">
                        ✓ Refresh Token Terhubung
                      </span>
                    )}
                  </div>
                </div>
              )}

              {settings.gdrive.mode === 'service_account' && (
                <div className="space-y-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  {settings.gdrive.serviceAccountEmail && (
                    <div className="text-[11px] text-emerald-400">
                      ✓ Aktif: <code>{settings.gdrive.serviceAccountEmail}</code> (pastikan Folder ID di-share sebagai Editor ke email ini)
                    </div>
                  )}
                  <textarea
                    rows={3}
                    value={settings.gdrive.serviceAccountJson}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gdrive: { ...settings.gdrive, serviceAccountJson: e.target.value }
                      })
                    }
                    placeholder={
                      settings.gdrive.hasServiceAccount
                        ? 'Service Account JSON tersimpan terenkripsi (paste baru jika ingin mengganti)'
                        : 'Paste isi file JSON Service Account Google Cloud di sini...'
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                >
                  <Save className="w-3.5 h-3.5" /> Simpan Pengaturan
                </button>
                {settings.gdrive.mode !== 'none' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleTestGdrive}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    Test Koneksi Google Drive
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* History Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/80 font-bold text-sm text-white">
          Riwayat Backup ({logs.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-[11px] uppercase text-slate-400 bg-slate-950/50 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 text-left">File Backup</th>
                <th className="py-2.5 px-3 text-left">Tujuan</th>
                <th className="py-2.5 px-3 text-left">Ukuran</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-left">Waktu</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Belum ada riwayat backup.
                  </td>
                </tr>
              ) : (
                logs.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3">
                      <div className="font-mono text-white font-semibold">{b.filename}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        SHA256: {(b.sha256 || '').slice(0, 16)}... • oleh {b.created_by}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 uppercase font-bold text-indigo-300">{b.storage_type}</td>
                    <td className="py-2.5 px-3 text-slate-300">{formatBytes(b.size_bytes)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          b.status === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : b.status === 'partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.error_message && (
                        <div className="text-[10px] text-amber-300 mt-1 max-w-xs">{b.error_message}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">
                      {new Date(b.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                      {b.gdrive_web_link && (
                        <a
                          href={b.gdrive_web_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/30 text-indigo-200 hover:bg-indigo-600/50"
                        >
                          <ExternalLink className="w-3 h-3" /> Drive
                        </a>
                      )}
                      {b.localAvailable && (
                        <>
                          <a
                            href={`/api/admin/backups/${encodeURIComponent(b.filename)}/download`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            <Download className="w-3 h-3" /> Unduh
                          </a>
                          {isSuper && (
                            <button
                              type="button"
                              onClick={() => handleDeleteLocal(b.filename)}
                              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
