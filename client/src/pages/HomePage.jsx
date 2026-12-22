import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, Swords, Radio, Shield, ArrowRight, GitBranch } from 'lucide-react';
import { apiFetch } from '../api/client';
import VersionFooter from '../components/VersionFooter';

const FORMAT_LABELS = {
  single_elim: 'Single Elimination',
  double_elim: 'Double Elimination',
  group_playoff: 'Fase Grup + Playoff'
};

const STATUS_BADGES = {
  ongoing: { label: 'SEDANG BERLANGSUNG', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' },
  registration: { label: 'PENDAFTARAN DIBUKA', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/40' },
  completed: { label: 'SELESAI', cls: 'bg-slate-700/60 text-slate-300 border-slate-600' }
};

export default function HomePage() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/public/tournaments')
      .then((d) => setTournaments(d.tournaments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/75 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="font-condensed text-2xl font-extrabold tracking-wide leading-none text-white">
                MSA TOURNAMENT PORTAL
              </div>
              <div className="text-[11px] text-slate-400">Bagan, Jadwal & Roster Resmi Realtime</div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/changelog"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <GitBranch className="w-3.5 h-3.5" /> Versi & Roadmap
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
            >
              <Shield className="w-3.5 h-3.5" /> Panel Panitia
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-10">
        <div className="mb-8 rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-slate-950 p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold mb-3">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> REALTIME BRACKET & OFFICIAL ROSTER
          </div>
          <h1 className="font-condensed text-4xl sm:text-5xl font-extrabold tracking-wide text-white leading-tight">
            PORTAL RESMI TURNAMEN ESPORTS
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-2xl">
            Pantau bagan pertandingan, klasemen grup, jadwal live, serta daftar tim dan roster resmi secara langsung dari HP maupun komputer.
          </p>
        </div>

        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
          Daftar Turnamen ({tournaments.length})
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : tournaments.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
            <Trophy className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <div className="text-slate-300 font-semibold">Belum ada turnamen yang dipublikasikan.</div>
            <p className="text-xs text-slate-500 mt-1">
              Masuk ke Panel Panitia untuk membuat turnamen pertama Anda.
            </p>
            <Link
              to="/admin"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
            >
              Buka Panel Panitia <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tournaments.map((t) => {
              const badge = STATUS_BADGES[t.status] || STATUS_BADGES.ongoing;
              return (
                <Link
                  key={t.id}
                  to={`/t/${t.slug}`}
                  className="group rounded-2xl border border-slate-800 hover:border-amber-400/60 bg-slate-900/80 overflow-hidden transition-all flex flex-col"
                >
                  <div className="p-5 flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {t.live_count > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          {t.live_count} LIVE
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {t.logo_url ? (
                        <img
                          src={t.logo_url}
                          alt={t.name}
                          className="w-12 h-12 rounded-xl object-contain bg-slate-950 p-1 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center shrink-0">
                          <Trophy className="w-6 h-6 text-amber-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-condensed text-2xl font-extrabold text-white group-hover:text-amber-300 transition truncate leading-tight">
                          {t.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {t.subtitle || t.game_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800">
                        <Users className="w-3.5 h-3.5 text-indigo-400" /> {t.team_count} Tim
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800">
                        <Swords className="w-3.5 h-3.5 text-amber-400" /> {t.match_count} Match
                      </span>
                      <span className="px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800">
                        {FORMAT_LABELS[t.format] || t.format}
                      </span>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between text-xs font-bold text-amber-300">
                    <span>Lihat Bagan & Roster</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <VersionFooter />
    </div>
  );
}
