import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Trophy,
  Share2,
  Copy,
  Check,
  Radio,
  Calendar,
  Users,
  GitFork,
  Table2,
  FileText,
  UserPlus,
  Printer,
  ArrowLeft,
  Search
} from 'lucide-react';
import { apiFetch, formatSchedule, useTournamentStream } from '../api/client';
import BracketView from '../components/BracketView';
import PodiumBanner from '../components/PodiumBanner';
import StandingsTable from '../components/StandingsTable';
import RosterGrid from '../components/RosterGrid';
import MatchDetailModal from '../components/MatchDetailModal';
import VersionFooter from '../components/VersionFooter';

export default function PublicTournamentPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bracket');
  const [copied, setCopied] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [scheduleFilter, setScheduleFilter] = useState('all');
  const [scheduleSearch, setScheduleSearch] = useState('');

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/public/tournaments/${encodeURIComponent(slug)}`);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat turnamen.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    loadSnapshot();
  }, [loadSnapshot]);

  const sseConnected = useTournamentStream(slug, () => {
    loadSnapshot();
  });

  const teamsById = useMemo(
    () => new Map((data?.teams || []).map((t) => [t.id, t])),
    [data?.teams]
  );

  const visibleMatches = useMemo(
    () => (data?.matches || []).filter((m) => !m.is_bye),
    [data?.matches]
  );

  const filteredSchedule = useMemo(() => {
    const q = scheduleSearch.trim().toLowerCase();
    return visibleMatches.filter((m) => {
      if (scheduleFilter === 'live' && m.status !== 'live') return false;
      if (scheduleFilter === 'scheduled' && m.status !== 'scheduled' && m.status !== 'pending') return false;
      if (scheduleFilter === 'finished' && m.status !== 'finished' && m.status !== 'walkover') return false;
      if (!q) return true;
      const tA = m.team_a_id ? teamsById.get(m.team_a_id)?.name || '' : m.team_a_placeholder;
      const tB = m.team_b_id ? teamsById.get(m.team_b_id)?.name || '' : m.team_b_placeholder;
      return (
        tA.toLowerCase().includes(q) ||
        tB.toLowerCase().includes(q) ||
        m.match_code.toLowerCase().includes(q) ||
        m.round_label.toLowerCase().includes(q)
      );
    });
  }, [visibleMatches, scheduleFilter, scheduleSearch, teamsById]);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareWhatsapp = () => {
    const text = `Pantau bagan, jadwal & roster *${data?.tournament?.name || 'Turnamen'}* secara realtime:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-xs font-mono">
        Memuat turnamen...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center gap-2">
        <Trophy className="w-10 h-10 text-amber-400/70" />
        <h2 className="text-lg font-bold text-slate-100">Turnamen tidak ditemukan</h2>
        <p className="text-xs text-slate-400">{error}</p>
        <Link to="/" className="mt-2 px-4 py-2 text-xs msa-btn-gold">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const { tournament, teams, matches, standings, podium } = data;
  const hasGroups = tournament.format === 'group_playoff' || Object.keys(standings || {}).length > 0;
  const liveCount = visibleMatches.filter((m) => m.status === 'live').length;

  const tabs = [
    { id: 'bracket', label: 'Bagan', icon: GitFork },
    ...(hasGroups ? [{ id: 'standings', label: 'Klasemen', icon: Table2 }] : []),
    { id: 'schedule', label: 'Jadwal & Hasil', count: visibleMatches.length, icon: Calendar },
    { id: 'teams', label: 'Tim & Roster', count: teams.length, icon: Users },
    ...(tournament.rules_markdown ? [{ id: 'rules', label: 'Aturan', icon: FileText }] : [])
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="msa-stripe-bar" />

      {/* Compact Sticky Tournament Header + Inline Tab Bar */}
      <header className="border-b border-slate-800/90 bg-[#080b11]/92 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className="no-print p-1.5 msa-btn-ghost shrink-0"
              title="Daftar Turnamen"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-8 h-8 rounded-md bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
              {tournament.logo_url ? (
                <img src={tournament.logo_url} alt={tournament.name} className="w-full h-full object-contain p-0.5" />
              ) : (
                <Trophy className="w-4 h-4 text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-condensed text-2xl font-black uppercase tracking-wide text-white truncate leading-none">
                  {tournament.name}
                </h1>
                <span
                  className={`no-print hidden sm:inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${
                    liveCount > 0
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : sseConnected
                      ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Radio className={`w-2.5 h-2.5 ${sseConnected ? 'animate-pulse' : ''}`} />
                  {liveCount > 0 ? `${liveCount} Live` : sseConnected ? 'Realtime' : 'Offline'}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-400 truncate leading-none mt-0.5">
                {tournament.subtitle || tournament.game_name}
              </p>
            </div>
          </div>

          <div className="no-print flex items-center gap-1.5 shrink-0">
            {tournament.registration_open && (
              <Link
                to={`/t/${tournament.slug}/register`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs msa-btn-gold"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Daftar Tim</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs msa-btn-ghost"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden md:inline">{copied ? 'Tersalin' : 'Salin Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 text-emerald-200 transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Share WA</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center p-1.5 msa-btn-ghost"
              title="Cetak / Simpan PDF"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sleek Sub-navigation Tabs */}
        <div className="no-print bg-[#0b0f17] border-t border-slate-800/70">
          <div className="max-w-[1680px] mx-auto px-4 sm:px-6 flex gap-0.5 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
                    active
                      ? 'border-amber-400 text-amber-300 bg-amber-400/[0.06]'
                      : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1680px] w-full mx-auto px-4 sm:px-6 py-4">
        <PodiumBanner podium={podium} hasThirdPlace={tournament.has_third_place} />

        {activeTab === 'bracket' && (
          <div className="space-y-4">
            {hasGroups && !matches.some((m) => m.stage_type !== 'group') ? (
              <StandingsTable standings={standings} advancePerGroup={tournament.advance_per_group} />
            ) : (
              <BracketView
                tournament={tournament}
                teams={teams}
                matches={matches}
                onSelectMatch={setSelectedMatch}
              />
            )}
          </div>
        )}

        {activeTab === 'standings' && (
          <StandingsTable standings={standings} advancePerGroup={tournament.advance_per_group} />
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'live', label: 'Live' },
                  { id: 'scheduled', label: 'Akan Datang' },
                  { id: 'finished', label: 'Selesai' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setScheduleFilter(f.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      scheduleFilter === f.id
                        ? 'bg-slate-800 text-amber-300'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={scheduleSearch}
                  onChange={(e) => setScheduleSearch(e.target.value)}
                  placeholder="Cari sekolah, babak, kode..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs msa-input"
                />
              </div>
            </div>

            {filteredSchedule.length === 0 ? (
              <div className="msa-panel p-8 text-center text-slate-400 text-xs">
                Belum ada pertandingan pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredSchedule.map((m) => {
                  const tA = m.team_a_id ? teamsById.get(m.team_a_id) : null;
                  const tB = m.team_b_id ? teamsById.get(m.team_b_id) : null;
                  const isLive = m.status === 'live';
                  const isDone = m.status === 'finished' || m.status === 'walkover';
                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMatch(m)}
                      className={`msa-panel cursor-pointer transition overflow-hidden ${
                        isLive
                          ? 'border-rose-500/65 shadow-[0_0_20px_rgba(244,63,94,0.18)]'
                          : 'hover:border-slate-600'
                      }`}
                    >
                      <div
                        className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-mono ${
                          isLive
                            ? 'bg-rose-500/20 text-rose-200 border-b border-rose-500/35'
                            : 'bg-slate-950/60 text-slate-400 border-b border-slate-800/80'
                        }`}
                      >
                        <span>
                          <b className={isLive ? 'text-rose-300' : 'text-amber-300'}>{m.match_code}</b> • {m.round_label} • BO{m.best_of}
                        </span>
                        {isLive ? (
                          <span className="font-bold uppercase animate-pulse">Live</span>
                        ) : (
                          <span>H{m.day_number} • {formatSchedule(m.scheduled_at)}</span>
                        )}
                      </div>

                      <div className="px-3 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                        <div className="text-right min-w-0">
                          <div className={`text-xs font-bold truncate ${isDone && m.winner_team_id === m.team_a_id ? 'text-amber-300' : 'text-slate-100'}`}>
                            {tA ? tA.name : m.team_a_placeholder || 'TBD'}
                          </div>
                        </div>

                        <div className="px-2.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-sm font-bold text-white tabular-nums">
                          {m.score_a} – {m.score_b}
                        </div>

                        <div className="text-left min-w-0">
                          <div className={`text-xs font-bold truncate ${isDone && m.winner_team_id === m.team_b_id ? 'text-amber-300' : 'text-slate-100'}`}>
                            {tB ? tB.name : m.team_b_placeholder || 'TBD'}
                          </div>
                        </div>
                      </div>
                      <div className="msa-vs-split-bar" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'teams' && <RosterGrid teams={teams} />}

        {activeTab === 'rules' && (
          <div className="msa-panel p-5 whitespace-pre-wrap text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tournament.rules_markdown}
          </div>
        )}
      </main>

      <MatchDetailModal
        match={selectedMatch}
        teamsById={teamsById}
        onClose={() => setSelectedMatch(null)}
      />

      <VersionFooter />
    </div>
  );
}
