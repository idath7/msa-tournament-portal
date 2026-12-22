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
  const [scheduleFilter, setScheduleFilter] = useState('all'); // all | live | scheduled | finished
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
      // fallback ignored
    }
  };

  const handleShareWhatsapp = () => {
    const text = `Pantau Bagan, Jadwal & Roster Resmi *${data?.tournament?.name || 'Turnamen'}* secara realtime di:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Memuat portal turnamen...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Trophy className="w-12 h-12 text-slate-600 mb-3" />
        <h2 className="text-xl font-bold text-white">Turnamen Tidak Ditemukan</h2>
        <p className="text-sm text-slate-400 mt-1">{error}</p>
        <Link to="/" className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const { tournament, teams, matches, standings, podium } = data;
  const hasGroups = tournament.format === 'group_playoff' || Object.keys(standings || {}).length > 0;

  const tabs = [
    { id: 'bracket', label: 'Bagan', icon: GitFork },
    ...(hasGroups ? [{ id: 'standings', label: 'Klasemen Grup', icon: Table2 }] : []),
    { id: 'schedule', label: `Jadwal & Hasil (${visibleMatches.length})`, icon: Calendar },
    { id: 'teams', label: `Tim & Roster (${teams.length})`, icon: Users },
    ...(tournament.rules_markdown ? [{ id: 'rules', label: 'Info & Aturan', icon: FileText }] : [])
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="no-print p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300"
              title="Daftar Turnamen"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            {tournament.logo_url ? (
              <img
                src={tournament.logo_url}
                alt={tournament.name}
                className="w-10 h-10 rounded-xl object-contain bg-slate-900 p-1 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-slate-950" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-condensed text-2xl sm:text-3xl font-extrabold tracking-wide text-white truncate leading-none">
                  {tournament.name}
                </h1>
                <span
                  className={`no-print inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                    sseConnected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Radio className={`w-3 h-3 ${sseConnected ? 'animate-pulse' : ''}`} />
                  {sseConnected ? 'LIVE SYNC' : 'OFFLINE'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {tournament.subtitle || tournament.game_name}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {tournament.registration_open && (
              <Link
                to={`/t/${tournament.slug}/register`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition"
              >
                <UserPlus className="w-3.5 h-3.5" /> Daftar Tim
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin!' : 'Salin Link'}
            </button>
            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" /> Share WA
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              title="Cetak / Simpan PDF"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="no-print max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-900">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <PodiumBanner podium={podium} hasThirdPlace={tournament.has_third_place} />

        {activeTab === 'bracket' && (
          <div className="space-y-6">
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'live', label: 'LIVE' },
                  { id: 'scheduled', label: 'Akan Datang' },
                  { id: 'finished', label: 'Selesai' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setScheduleFilter(f.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                      scheduleFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={scheduleSearch}
                  onChange={(e) => setScheduleSearch(e.target.value)}
                  placeholder="Cari sekolah, babak, kode match..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {filteredSchedule.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400 text-sm">
                Belum ada pertandingan pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredSchedule.map((m) => {
                  const tA = m.team_a_id ? teamsById.get(m.team_a_id) : null;
                  const tB = m.team_b_id ? teamsById.get(m.team_b_id) : null;
                  const isLive = m.status === 'live';
                  const isDone = m.status === 'finished' || m.status === 'walkover';
                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMatch(m)}
                      className={`rounded-2xl border p-4 cursor-pointer transition bg-slate-900/80 ${
                        isLive
                          ? 'border-rose-500 shadow-lg shadow-rose-500/15'
                          : 'border-slate-800 hover:border-indigo-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-3">
                        <span className="font-bold text-indigo-300">
                          {m.match_code} • {m.round_label} • BO{m.best_of}
                        </span>
                        {isLive ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold animate-pulse">
                            LIVE
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Hari {m.day_number} • {formatSchedule(m.scheduled_at)}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="text-right min-w-0">
                          <div
                            className={`font-condensed text-xl font-extrabold truncate ${
                              isDone && m.winner_team_id === m.team_a_id ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            {tA ? tA.name : m.team_a_placeholder || 'TBD'}
                          </div>
                        </div>

                        <div className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-black text-lg text-white tabular-nums">
                          {m.score_a} - {m.score_b}
                        </div>

                        <div className="text-left min-w-0">
                          <div
                            className={`font-condensed text-xl font-extrabold truncate ${
                              isDone && m.winner_team_id === m.team_b_id ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            {tB ? tB.name : m.team_b_placeholder || 'TBD'}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'teams' && <RosterGrid teams={teams} />}

        {activeTab === 'rules' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 whitespace-pre-wrap text-sm text-slate-200 leading-relaxed">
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
