import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Trophy, HardDrive, Users, GitBranch, LogOut, ExternalLink } from 'lucide-react';
import { apiFetch } from '../../api/client';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [version, setVersion] = useState('1.0.1');
  const [checking, setChecking] = useState(true);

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
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
}
