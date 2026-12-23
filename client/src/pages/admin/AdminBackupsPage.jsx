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
import { useDialog } from '../../components/ui/DialogProvider';
import CustomSelect from '../../components/ui/CustomSelect';

export default function AdminBackupsPage() {
  const { user } = useOutletContext();
  const dialog = useDialog();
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
      setSettings(() => ({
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
    const ok = await dialog.confirm({
      title: 'Restore Backup Database',
      message: `PERINGATAN: Restore dari "${file.name}" akan mengganti seluruh data database & file upload saat ini.\nPastikan Anda sudah membuat backup terbaru sebelum melanjutkan.`,
      confirmLabel: 'Ya, Restore Sekarang',
      tone: 'danger'
    });
    if (!ok) return;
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
    const ok = await dialog.confirm({
      title: 'Hapus File Backup Lokal',
      message: `Hapus file arsip "${filename}" dari penyimpanan lokal server?`,
      confirmLabel: 'Hapus File',
      tone: 'danger'
    });
    if (!ok) return;
    await apiFetch(`/api/admin/backups/${encodeURIComponent(filename)}`, { method: 'DELETE' });
    loadData();
  };

  const isSuper = user?.role === 'superadmin';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="font-condensed text-4xl font-black uppercase text-white leading-none">
            BACKUP & GOOGLE DRIVE
          </h1>
          <p className="text-xs text-white/55 mt-1">
            Arsip portabel <code>.zip</code> (seluruh tabel PostgreSQL PG 10–19+ + folder media upload + SHA-256).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleRunBackup(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase msa-btn-ghost"
          >
            <HardDrive className="w-4 h-4 text-amber-400" /> Backup Lokal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleRunBackup(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase msa-btn-gold msa-cut-sm"
          >
            <CloudUpload className="w-4 h-4" /> Backup + Google Drive
          </button>
        </div>
      </div>

      {message && (
        <div className="border border-emerald-500/45 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="border border-rose-500/50 bg-rose-500/12 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {isSuper && (
        <form onSubmit={handleSaveSettings} className="msa-panel p-5 space-y-5 msa-cut-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h2 className="font-condensed text-2xl font-black uppercase text-amber-300">
                JADWAL AUTO-BACKUP & RESTORE
              </h2>
              <label className="flex items-center gap-2 text-xs cursor-pointer text-white/80">
                <input
                  type="checkbox"
                  checked={settings.autoEnabled}
                  onChange={(e) => setSettings({ ...settings, autoEnabled: e.target.checked })}
                />
                <span>Aktifkan Backup Otomatis Terjadwal (Lokal + Google Drive jika aktif)</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase text-white/55 mb-1">Interval (Jam)</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={settings.intervalHours}
                    onChange={(e) => setSettings({ ...settings, intervalHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm msa-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase text-white/55 mb-1">Maks. File Lokal</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={settings.keepLocal}
                    onChange={(e) => setSettings({ ...settings, keepLocal: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm msa-input"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <div className="text-[11px] font-bold uppercase text-rose-400 mb-2">
                  Restore Database & Media (.zip)
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase msa-btn-magenta cursor-pointer">
                  <RotateCcw className="w-4 h-4" /> Pilih File .zip untuk Restore
                  <input type="file" accept=".zip" onChange={handleRestore} className="hidden" />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-condensed text-2xl font-black uppercase text-white">
                INTEGRASI GOOGLE DRIVE (API v3)
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase text-white/55 mb-1">Metode Auth</label>
                  <CustomSelect
                    size="sm"
                    value={settings.gdrive.mode}
                    onChange={(v) =>
                      setSettings({ ...settings, gdrive: { ...settings.gdrive, mode: v } })
                    }
                    className="w-full"
                    options={[
                      { value: 'none', label: 'Nonaktif (Lokal saja)' },
                      { value: 'oauth2', label: 'OAuth2 (Akun Google Pribadi)' },
                      { value: 'service_account', label: 'Service Account (Shared Drive)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase text-white/55 mb-1">Folder ID Drive</label>
                  <input
                    value={settings.gdrive.folderId}
                    onChange={(e) =>
                      setSettings({ ...settings, gdrive: { ...settings.gdrive, folderId: e.target.value } })
                    }
                    placeholder="1AbCdEfGh..."
                    className="w-full px-3 py-2 text-xs msa-input"
                  />
                </div>
              </div>

              {settings.gdrive.mode === 'oauth2' && (
                <div className="space-y-2.5 p-3 bg-slate-950/75 border border-slate-800">
                  <div className="text-[11px] text-white/60">
                    Authorized Redirect URI:
                    <code className="block mt-1 p-1.5 bg-black/50 text-amber-300 break-all">
                      {oauthRedirectUri}
                    </code>
                  </div>
                  <input
                    value={settings.gdrive.oauthClientId}
                    onChange={(e) =>
                      setSettings({ ...settings, gdrive: { ...settings.gdrive, oauthClientId: e.target.value } })
                    }
                    placeholder="Google OAuth Client ID"
                    className="w-full px-3 py-2 text-xs msa-input"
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
                    className="w-full px-3 py-2 text-xs msa-input"
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleConnectOAuth}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase msa-btn-magenta"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {settings.gdrive.hasOauthRefreshToken ? 'Hubungkan Ulang' : 'Hubungkan Google Drive'}
                    </button>
                    {settings.gdrive.hasOauthRefreshToken && (
                      <span className="text-[11px] text-emerald-400 font-bold">✓ Refresh Token Aktif</span>
                    )}
                  </div>
                </div>
              )}

              {settings.gdrive.mode === 'service_account' && (
                <div className="space-y-2 p-3 bg-slate-950/75 border border-slate-800">
                  {settings.gdrive.serviceAccountEmail && (
                    <div className="text-[11px] text-emerald-400">
                      ✓ Aktif: <code>{settings.gdrive.serviceAccountEmail}</code>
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
                        ? 'Service Account JSON tersimpan terenkripsi'
                        : 'Paste isi file JSON Service Account Google Cloud...'
                    }
                    className="w-full px-3 py-2 text-xs font-mono msa-input"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase msa-btn-gold">
                  <Save className="w-3.5 h-3.5" /> Simpan Pengaturan
                </button>
                {settings.gdrive.mode !== 'none' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleTestGdrive}
                    className="px-3.5 py-2 text-xs uppercase msa-btn-ghost"
                  >
                    Test Koneksi Drive
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      <div className="msa-panel overflow-hidden msa-cut-sm">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 font-condensed text-xl font-black uppercase text-white">
          RIWAYAT BACKUP ({logs.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-[10px] uppercase tracking-wider text-white/55 bg-slate-950/75 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 text-left">File Backup</th>
                <th className="py-2.5 px-3 text-left">Tujuan</th>
                <th className="py-2.5 px-3 text-left">Ukuran</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-left">Waktu</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-white/45">
                    Belum ada riwayat backup.
                  </td>
                </tr>
              ) : (
                logs.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.03]">
                    <td className="py-2.5 px-3">
                      <div className="font-mono text-white font-semibold">{b.filename}</div>
                      <div className="text-[10px] text-white/45 font-mono">
                        SHA256: {(b.sha256 || '').slice(0, 16)}... • {b.created_by}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 uppercase font-bold text-amber-300">{b.storage_type}</td>
                    <td className="py-2.5 px-3 text-white/75">{formatBytes(b.size_bytes)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 font-bold uppercase ${
                          b.status === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : b.status === 'partial'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-rose-500/15 text-rose-200'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.error_message && (
                        <div className="text-[10px] text-amber-300 mt-1 max-w-xs">{b.error_message}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-white/55">
                      {new Date(b.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                      {b.gdrive_web_link && (
                        <a
                          href={b.gdrive_web_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 border border-slate-700 text-amber-300 font-bold"
                        >
                          <ExternalLink className="w-3 h-3" /> Drive
                        </a>
                      )}
                      {b.localAvailable && (
                        <>
                          <a
                            href={`/api/admin/backups/${encodeURIComponent(b.filename)}/download`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 msa-btn-ghost"
                          >
                            <Download className="w-3 h-3" /> Unduh
                          </a>
                          {isSuper && (
                            <button
                              type="button"
                              onClick={() => handleDeleteLocal(b.filename)}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/15 align-middle"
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
