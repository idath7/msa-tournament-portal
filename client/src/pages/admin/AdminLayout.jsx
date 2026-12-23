import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Trophy, HardDrive, Users, GitBranch, LogOut, ExternalLink, RotateCw } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useDialog } from '../../components/ui/DialogProvider';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dialog = useDialog();
  const [user, setUser] = useState(null);
  const [version, setVersion] = useState('1.1.0');
  const [checking, setChecking] = useState(true);
  const [restartingMsg, setRestartingMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => navigate('/admin/login', { replace: true }))
      .finally(() => setChecking(false));

    apiFetch('/api/meta/version')
      .then((m) => setVersion(m.version || '1.0.1'))
      .catch(() => {});
  }, [navigate]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    navigate('/admin/login', { replace: true });
  };

  const handleRestartServer = async () => {
    const ok = await dialog.confirm({
      title: 'Restart Server Portal',
      message:
        'Restart server MSA Tournament Portal sekarang?\nHalaman akan tersambung ulang otomatis dalam ~2–4 detik tanpa perlu menutup jendela terminal.',
      confirmLabel: 'Restart Sekarang',
      tone: 'gold'
    });
    if (!ok) return;

    setRestartingMsg('Mengirim perintah restart server...');
    try {
      await apiFetch('/api/admin/system/restart', { method: 'POST' });
    } catch (err) {
      setRestartingMsg('');
      await dialog.alert({ title: 'Gagal Restart Server', message: err.message, tone: 'danger' });
      return;
    }

    setRestartingMsg('Server sedang memuat ulang... Menunggu koneksi kembali.');
    const startedAt = Date.now();
    await new Promise((r) => setTimeout(r, 1200));

    const poll = async () => {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok) {
          setRestartingMsg('Server kembali online! Memuat ulang tampilan...');
          setTimeout(() => window.location.reload(), 400);
          return;
        }
      } catch {
        // Server still restarting
      }
      if (Date.now() - startedAt > 25000) {
        setRestartingMsg('');
        await dialog.alert({
          title: 'Timeout Koneksi',
          message: 'Server belum merespons setelah 25 detik. Periksa jendela terminal atau PM2.',
          tone: 'danger'
        });
        return;
      }
      setTimeout(poll, 1000);
    };
    poll();
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/60 text-sm">
        Memverifikasi sesi panitia...
      </div>
    );
  }

  const navItems = [
    { to: '/admin', label: 'Turnamen', icon: Trophy, exact: true },
    { to: '/admin/backups', label: 'Backup & Google Drive', icon: HardDrive },
    ...(user?.role === 'superadmin' ? [{ to: '/admin/users', label: 'Panitia / User', icon: Users }] : []),
    { to: '/admin/about', label: 'Versi & Roadmap', icon: GitBranch }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="msa-stripe-bar" />
      <div className="flex-1 flex flex-col lg:flex-row">
        <aside className="w-full lg:w-56 bg-[#0a0f17] border-b lg:border-b-0 lg:border-r border-slate-800/90 flex flex-col shrink-0">
          <div className="px-3.5 py-3 border-b border-slate-800/80 flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center font-condensed text-base font-black shrink-0">
                MSA
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold tracking-tight text-slate-100 leading-none truncate">
                  MSA Control Desk
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  Portal v{version}
                </div>
              </div>
            </Link>
          </div>

          <nav className="p-2 flex lg:flex-col gap-0.5 overflow-x-auto flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? location.pathname === item.to || location.pathname.startsWith('/admin/tournaments')
                : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-amber-500/12 text-amber-300 border border-amber-500/25'
                      : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-800/80 bg-[#080b11] space-y-2">
            <div>
              <div className="text-xs font-semibold text-slate-100 truncate">{user?.name}</div>
              <div className="text-[10.5px] text-slate-400 truncate font-mono">
                {user?.email} • <span className="uppercase text-amber-300">{user?.role}</span>
              </div>
            </div>
            <div className="flex gap-1.5">
              <Link
                to="/"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] msa-btn-ghost"
              >
                <ExternalLink className="w-3 h-3" /> Publik
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] msa-btn-magenta"
              >
                <LogOut className="w-3 h-3" /> Keluar
              </button>
            </div>
            {user?.role === 'superadmin' && (
              <button
                type="button"
                onClick={handleRestartServer}
                disabled={Boolean(restartingMsg)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] msa-btn-ghost text-amber-300 border-amber-500/25"
                title="Restart server tanpa buka tutup jendela terminal"
              >
                <RotateCw className={`w-3 h-3 ${restartingMsg ? 'animate-spin' : ''}`} />
                Restart Server
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-5 overflow-x-hidden">
          <Outlet context={{ user }} />
        </main>
      </div>

      {restartingMsg && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="msa-panel-gold msa-cut p-6 max-w-sm w-full text-center space-y-3">
            <RotateCw className="w-9 h-9 text-[#F7A600] animate-spin mx-auto" />
            <div className="font-condensed text-2xl font-black uppercase text-white">
              ME-RESTART SERVER
            </div>
            <p className="text-xs text-white/70">{restartingMsg}</p>
          </div>
        </div>
      )}
    </div>
  );
}
