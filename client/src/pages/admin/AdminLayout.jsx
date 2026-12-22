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
  const [version, setVersion] = useState('1.0.2');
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
        <aside className="w-full lg:w-64 bg-[#0D0818] border-b lg:border-b-0 lg:border-r border-[#F7A600]/25 flex flex-col shrink-0">
          <div className="msa-white-ribbon px-4 py-3 flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#6C0E67] flex items-center justify-center">
                <Trophy className="w-4 h-4 text-[#FFD447]" />
              </div>
              <div>
                <div className="font-condensed text-2xl font-black text-[#143536] leading-none uppercase">
                  MSA CONTROL DESK
                </div>
                <div className="text-[10px] font-mono font-extrabold text-[#6C0E67]">
                  PORTAL v{version}
                </div>
              </div>
            </Link>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? location.pathname === item.to || location.pathname.startsWith('/admin/tournaments')
                : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap transition border-l-[3px] ${
                    active
                      ? 'bg-[#6C0E67]/60 border-[#F7A600] text-[#FFD447]'
                      : 'border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3.5 border-t border-white/10 bg-[#090612] space-y-2.5">
            <div>
              <div className="text-xs font-bold text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-white/50 truncate">
                {user?.email} • <span className="uppercase text-[#FFD447] font-bold">{user?.role}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                to="/"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] uppercase msa-btn-ghost"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Publik
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-extrabold uppercase bg-[#E5137E]/20 hover:bg-[#E5137E]/35 border border-[#E5137E]/40 text-pink-200"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            </div>
            {user?.role === 'superadmin' && (
              <button
                type="button"
                onClick={handleRestartServer}
                disabled={Boolean(restartingMsg)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] uppercase msa-btn-ghost text-[#FFD447] border-[#F7A600]/35"
                title="Restart server tanpa buka tutup jendela terminal"
              >
                <RotateCw className={`w-3.5 h-3.5 ${restartingMsg ? 'animate-spin' : ''}`} />
                Restart Server
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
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
