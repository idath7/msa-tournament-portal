import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, Swords, Radio, Shield, ArrowRight, GitBranch } from 'lucide-react';
import { apiFetch } from '../api/client';
import VersionFooter from '../components/VersionFooter';

const FORMAT_LABELS = {
  single_elim: 'SINGLE ELIMINATION',
  double_elim: 'DOUBLE ELIMINATION',
  group_playoff: 'GRUP + PLAYOFF'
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

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Signature Gold Racing Stripe */}
      <div className="msa-stripe-bar" />

      {/* Broadcast Masthead */}
      <header className="border-b border-[#F7A600]/30 bg-[#0D0818]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            {/* Authentic MSA White + Magenta Brand Crest Block */}
            <div className="flex items-stretch border border-[#F7A600]/70 overflow-hidden shadow-lg">
              <div className="bg-white px-2.5 py-1 flex flex-col justify-center leading-none">
                <span className="font-condensed text-base font-black text-[#143536] tracking-wide">
                  MLBB
                </span>
                <span className="font-condensed text-[11px] font-black text-[#6C0E67] tracking-wider">
                  MSA
                </span>
              </div>
              <div className="bg-[#6C0E67] px-2.5 py-1 flex items-center">
                <Trophy className="w-4 h-4 text-[#FFD447]" />
              </div>
            </div>
            <div>
              <div className="font-condensed text-2xl sm:text-3xl font-black tracking-wider leading-none text-white uppercase">
                SEMARAK ALIYAH <span className="text-[#FFD447]">PORTAL</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                OFFICIAL ESPORTS BRACKET & ROSTER HUB
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/changelog"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs msa-btn-ghost uppercase tracking-wider"
            >
              <GitBranch className="w-3.5 h-3.5 text-[#F7A600]" /> Changelog
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs msa-btn-magenta uppercase tracking-wider msa-cut-sm"
            >
              <Shield className="w-3.5 h-3.5" /> Panel Panitia
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Asymmetric Broadcast Stage Showcase (Zero Generic SaaS Hero) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#F7A600]/40 bg-[#120B21] overflow-hidden msa-cut shadow-2xl">
          {/* Left Main Stage */}
          <div className="lg:col-span-8 p-6 sm:p-8 relative flex flex-col justify-between bg-gradient-to-br from-[#382985]/35 via-[#140D24] to-[#0B0714]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="msa-skew inline-block bg-[#E5137E] px-3 py-0.5 border-b-2 border-[#F7A600]">
                  <span className="msa-unskew inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-white">
                    <Radio className="w-3 h-3 animate-pulse" />
                    {liveTotal > 0 ? `${liveTotal} MATCH ON AIR` : 'REALTIME BROADCAST PORTAL'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#FFD447] uppercase tracking-wider">
                  // OFFICIAL SCHOOL TOURNAMENT
                </span>
              </div>

              {featured ? (
                <>
                  <h1 className="font-condensed text-5xl sm:text-6xl font-black uppercase tracking-wide text-white leading-[0.95]">
                    {featured.name}
                  </h1>
                  <p className="text-sm text-white/70 max-w-xl">
                    {featured.subtitle || featured.game_name} — Pantau bagan pertandingan, klasemen grup, skor langsung dari studio OBS, serta line-up 5v5 resmi tiap sekolah.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      to={`/t/${featured.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 text-xs uppercase msa-btn-gold msa-cut-sm"
                    >
                      Buka Bagan & Skor Live <ArrowRight className="w-4 h-4" />
                    </Link>
                    {featured.registration_open && (
                      <Link
                        to={`/t/${featured.slug}/register`}
                        className="inline-flex items-center gap-2 px-5 py-3 text-xs uppercase msa-btn-magenta msa-cut-sm"
                      >
                        Daftar Tim Sekolah
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h1 className="font-condensed text-5xl sm:text-6xl font-black uppercase tracking-wide text-white leading-[0.95]">
                    MLBB SEMARAK ALIYAH <span className="text-[#FFD447]">ARENA</span>
                  </h1>
                  <p className="text-sm text-white/70 max-w-xl">
                    Portal resmi manajemen bagan, jadwal, klasemen, dan daftar pemain 5v5 yang terhubung langsung ke sistem siaran OBS studio.
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-2 px-6 py-3 text-xs uppercase msa-btn-gold msa-cut-sm"
                    >
                      Buat Turnamen di Panel Panitia <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-6 text-xs text-white/60 font-mono">
              <span>SINGLE & DOUBLE ELIM</span>
              <span className="text-[#F7A600]">//</span>
              <span>SPLIT KANAN–KIRI</span>
              <span className="text-[#F7A600]">//</span>
              <span>PODIUM JUARA 1–4</span>
              <span className="text-[#F7A600]">//</span>
              <span>OBS LIVE SYNC</span>
            </div>
          </div>

          {/* Right Signature White + Magenta Broadcast Stage Block (Direct homage to MSA Scoreboard) */}
          <div className="lg:col-span-4 flex flex-col border-t lg:border-t-0 lg:border-l border-[#F7A600]/45">
            <div className="msa-white-ribbon p-5 flex-1 flex flex-col justify-between">
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#6C0E67]">
                OFFICIAL BROADCAST DESK
              </div>
              <div className="my-3">
                <div className="font-condensed text-4xl font-black text-[#143536] leading-[0.92] uppercase">
                  MLBB
                  <br />
                  SEMARAK
                  <br />
                  ALIYAH
                </div>
              </div>
              <div className="text-[11px] font-bold text-[#0F5A02] uppercase tracking-wider">
                TERINTEGRASI STUDIO OBS LIVE
              </div>
            </div>

            <div className="msa-stage-block p-5 grid grid-cols-2 gap-3 text-white">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD447]">
                  TURNAMEN
                </div>
                <div className="font-condensed text-4xl font-black leading-none mt-1">
                  {tournaments.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD447]">
                  TIM RESMI
                </div>
                <div className="font-condensed text-4xl font-black leading-none mt-1">
                  {teamTotal}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tournament Directory */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-[#F7A600]" />
              <h2 className="font-condensed text-2xl font-black uppercase tracking-wider text-white">
                DAFTAR TURNAMEN RESMI ({tournaments.length})
              </h2>
            </div>
            <span className="text-[11px] font-mono text-white/45 uppercase">PILIH EVENT</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 msa-panel animate-pulse" />
              ))}
            </div>
          ) : tournaments.length === 0 ? (
            <div className="msa-panel p-12 text-center space-y-3">
              <Trophy className="w-10 h-10 text-[#F7A600]/60 mx-auto" />
              <div className="font-condensed text-2xl font-black uppercase text-white">
                BELUM ADA TURNAMEN DIPUBLIKASIKAN
              </div>
              <p className="text-xs text-white/55">
                Buka Panel Panitia untuk membuat turnamen, mengisi tim & roster, dan mengaktifkan bagan.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm"
              >
                Masuk Panel Panitia <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tournaments.map((t) => (
                <Link
                  key={t.id}
                  to={`/t/${t.slug}`}
                  className="group msa-panel hover:border-[#F7A600]/75 transition-all overflow-hidden flex flex-col msa-cut-sm"
                >
                  <div className="h-1.5 w-full msa-wing-grad" />

                  <div className="p-5 flex-1 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 bg-[#6C0E67] text-[#FFD447]">
                        {FORMAT_LABELS[t.format] || t.format}
                      </span>
                      {t.live_count > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 bg-[#E5137E] text-white">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          {t.live_count} LIVE
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono uppercase text-white/50">{t.status}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 bg-[#0B0714] border border-[#F7A600]/40 flex items-center justify-center overflow-hidden shrink-0">
                        {t.logo_url ? (
                          <img src={t.logo_url} alt={t.name} className="w-full h-full object-contain p-1.5" />
                        ) : (
                          <Trophy className="w-6 h-6 text-[#F7A600]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-condensed text-3xl font-black uppercase text-white group-hover:text-[#FFD447] transition leading-none truncate">
                          {t.name}
                        </h3>
                        <p className="text-xs text-white/55 truncate mt-1">
                          {t.subtitle || t.game_name}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
                      <div className="flex items-center gap-1.5 text-white/75">
                        <Users className="w-3.5 h-3.5 text-[#F7A600]" />
                        <b className="text-white">{t.team_count}</b> Tim Resmi
                      </div>
                      <div className="flex items-center gap-1.5 text-white/75">
                        <Swords className="w-3.5 h-3.5 text-[#E5137E]" />
                        <b className="text-white">{t.match_count}</b> Match
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-2.5 bg-[#0B0714] border-t border-white/10 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#FFD447] group-hover:bg-[#6C0E67] group-hover:text-white transition">
                    <span>Masuk Arena Turnamen</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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
