import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, Swords, Radio, Shield, ArrowRight, GitBranch } from 'lucide-react';
import { apiFetch } from '../api/client';
import VersionFooter from '../components/VersionFooter';

const FORMAT_LABELS = {
  single_elim: 'Single Elim',
  double_elim: 'Double Elim',
  group_playoff: 'Grup + Playoff'
};

const STATUS_STYLE = {
  ongoing: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  registration: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
  completed: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
  draft: 'bg-slate-800 text-slate-400 border-slate-700'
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

  const featured = tournaments.find((t) => t.status === 'ongoing') || tournaments[0] || null;
  const liveTotal = tournaments.reduce((sum, t) => sum + (Number(t.live_count) || 0), 0);
  const teamTotal = tournaments.reduce((sum, t) => sum + (Number(t.team_count) || 0), 0);
  const matchTotal = tournaments.reduce((sum, t) => sum + (Number(t.match_count) || 0), 0);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="msa-stripe-bar" />

      {/* Compact Sticky Topbar */}
      <header className="border-b border-slate-800/90 bg-[#080b11]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 font-condensed text-lg font-black">
              MSA
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-100 leading-none truncate">
                MSA Tournament Portal
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                Bracket • Schedule • Roster 5v5
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/changelog"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs msa-btn-ghost"
            >
              <GitBranch className="w-3.5 h-3.5 text-slate-400" /> Changelog
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs msa-btn-gold"
            >
              <Shield className="w-3.5 h-3.5" /> Panel Panitia
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1680px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Compact Featured Banner + Inline KPI Strip */}
        <section className="msa-panel overflow-hidden">
          <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {liveTotal > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-mono font-bold uppercase">
                    <Radio className="w-3 h-3 animate-pulse" />
                    {liveTotal} Live On Air
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-semibold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Realtime Sync
                  </span>
                )}
                {featured && (
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono uppercase">
                    {FORMAT_LABELS[featured.format] || featured.format}
                  </span>
                )}
              </div>

              {featured ? (
                <>
                  <h1 className="font-condensed text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-none truncate">
                    {featured.name}
                  </h1>
                  <p className="text-xs text-slate-400 max-w-2xl">
                    {featured.subtitle || featured.game_name} — Bagan, klasemen, jadwal, skor langsung, dan line-up 5v5 dalam satu halaman.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="font-condensed text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-none">
                    MSA Tournament Portal
                  </h1>
                  <p className="text-xs text-slate-400 max-w-2xl">
                    Kelola bagan, jadwal, klasemen, dan roster 5v5 dengan sinkronisasi langsung ke studio OBS.
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Compact KPI Chips */}
              <div className="flex items-stretch divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/70">
                <div className="px-3 py-1.5 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Event</div>
                  <div className="text-base font-bold text-slate-100 font-mono tabular-nums leading-tight">{tournaments.length}</div>
                </div>
                <div className="px-3 py-1.5 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Tim</div>
                  <div className="text-base font-bold text-amber-300 font-mono tabular-nums leading-tight">{teamTotal}</div>
                </div>
                <div className="px-3 py-1.5 text-center">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Match</div>
                  <div className="text-base font-bold text-slate-100 font-mono tabular-nums leading-tight">{matchTotal}</div>
                </div>
              </div>

              {featured ? (
                <div className="flex items-center gap-2">
                  <Link
                    to={`/t/${featured.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs msa-btn-gold"
                  >
                    Buka Bagan <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {featured.registration_open && (
                    <Link
                      to={`/t/${featured.slug}/register`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs msa-btn-ghost"
                    >
                      Daftar Tim
                    </Link>
                  )}
                </div>
              ) : (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs msa-btn-gold"
                >
                  Buat Turnamen <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Tournament Directory */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Turnamen ({tournaments.length})
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              Single / Double Elim • Grup + Playoff • OBS Sync
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-36 msa-panel animate-pulse" />
              ))}
            </div>
          ) : tournaments.length === 0 ? (
            <div className="msa-panel p-10 text-center space-y-3">
              <Trophy className="w-8 h-8 text-amber-400/70 mx-auto" />
              <div className="text-sm font-bold text-slate-100">
                Belum ada turnamen yang dipublikasikan
              </div>
              <p className="text-xs text-slate-400">
                Buka Panel Panitia untuk membuat turnamen, mengisi tim &amp; roster, lalu generate bagan.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs msa-btn-gold"
              >
                Masuk Panel Panitia <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {tournaments.map((t) => (
                <Link
                  key={t.id}
                  to={`/t/${t.slug}`}
                  className="group msa-panel hover:border-amber-400/55 transition-colors overflow-hidden flex flex-col"
                >
                  <div className="p-3.5 flex-1 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700/80 text-slate-300">
                        {FORMAT_LABELS[t.format] || t.format}
                      </span>
                      {t.live_count > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                          {t.live_count} Live
                        </span>
                      ) : (
                        <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${STATUS_STYLE[t.status] || STATUS_STYLE.draft}`}>
                          {t.status}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                        {t.logo_url ? (
                          <img src={t.logo_url} alt={t.name} className="w-full h-full object-contain p-1" />
                        ) : (
                          <Trophy className="w-4 h-4 text-amber-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-100 group-hover:text-amber-300 transition leading-snug truncate">
                          {t.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">
                          {t.subtitle || t.game_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-amber-400/80" />
                        <b className="text-slate-200">{t.team_count}</b> tim
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Swords className="w-3.5 h-3.5 text-blue-400/80" />
                        <b className="text-slate-200">{t.match_count}</b> match
                      </span>
                    </div>
                  </div>

                  <div className="px-3.5 py-2 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-semibold text-slate-300 group-hover:text-amber-300 transition">
                    <span>Lihat Detail</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <VersionFooter />
    </div>
  );
}
