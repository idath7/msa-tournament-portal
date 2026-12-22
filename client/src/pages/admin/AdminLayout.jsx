import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Trophy, HardDrive, Users, GitBranch, LogOut, ExternalLink } from 'lucide-react';
import { apiFetch } from '../../api/client';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [version, setVersion] = useState('1.0.0');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => navigate('/admin/login', { replace: true }))
      .finally(() => setChecking(false));

    apiFetch('/api/meta/version')
      .then((m) => setVersion(m.version || '1.0.0'))
      .catch(() => {});
  }, [navigate]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    navigate('/admin/login', { replace: true });
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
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
    <div className="min-h-screen flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-slate-950/90 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between lg:block">
          <Link to="/admin" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="font-condensed text-xl font-extrabold text-white leading-none">
                MSA PORTAL ADMIN
              </div>
              <div className="text-[11px] text-amber-300 font-mono">v{version}</div>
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
                className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-2">
            <div className="text-xs font-bold text-white truncate">{user?.name}</div>
            <div className="text-[11px] text-slate-400 truncate">
              {user?.email} • <span className="uppercase text-amber-300">{user?.role}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-slate-300"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-[11px] font-semibold text-rose-300"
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
  );
}
