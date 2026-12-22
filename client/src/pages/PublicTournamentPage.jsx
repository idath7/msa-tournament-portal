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
    const text = `Pantau Bagan, Jadwal & Roster Resmi *${data?.tournament?.name || 'Turnamen'}* secara realtime di:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/60 text-sm">
        Memuat arena turnamen...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Trophy className="w-12 h-12 text-[#F7A600]/60 mb-3" />
        <h2 className="font-condensed text-3xl font-black uppercase text-white">Turnamen Tidak Ditemukan</h2>
        <p className="text-sm text-white/55 mt-1">{error}</p>
        <Link to="/" className="mt-4 px-5 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const { tournament, teams, matches, standings, podium } = data;
  const hasGroups = tournament.format === 'group_playoff' || Object.keys(standings || {}).length > 0;
  const liveCount = visibleMatches.filter((m) => m.status === 'live').length;

  const tabs = [
    { id: 'bracket', label: 'BAGAN', icon: GitFork },
    ...(hasGroups ? [{ id: 'standings', label: 'KLASEMEN', icon: Table2 }] : []),
    { id: 'schedule', label: `JADWAL & HASIL (${visibleMatches.length})`, icon: Calendar },
    { id: 'teams', label: `TIM & ROSTER 5v5 (${teams.length})`, icon: Users },
    ...(tournament.rules_markdown ? [{ id: 'rules', label: 'ATURAN', icon: FileText }] : [])
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="msa-stripe-bar" />

      {/* Broadcast Tournament Header */}
      <header className="border-b border-[#F7A600]/35 bg-[#0D0818]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="no-print p-2 msa-btn-ghost shrink-0"
              title="Daftar Turnamen"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-11 h-11 bg-[#140D24] border-2 border-[#F7A600] flex items-center justify-center overflow-hidden shrink-0">
              {tournament.logo_url ? (
                <img src={tournament.logo_url} alt={tournament.name} className="w-full h-full object-contain p-1" />
              ) : (
                <Trophy className="w-5 h-5 text-[#FFD447]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-condensed text-3xl sm:text-4xl font-black uppercase tracking-wide text-white truncate leading-none">
                  {tournament.name}
                </h1>
                <span
                  className={`no-print inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 shrink-0 ${
                    liveCount > 0
                      ? 'bg-[#E5137E] text-white'
                      : sseConnected
                      ? 'bg-[#0F5A02] text-[#86EFAC] border border-emerald-400/40'
                      : 'bg-white/10 text-white/50'
                  }`}
                >
                  <Radio className={`w-3 h-3 ${sseConnected ? 'animate-pulse' : ''}`} />
                  {liveCount > 0 ? `${liveCount} LIVE` : sseConnected ? 'REALTIME' : 'OFFLINE'}
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFD447]/80 truncate mt-0.5">
                {tournament.subtitle || tournament.game_name}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {tournament.registration_open && (
              <Link
                to={`/t/${tournament.slug}/register`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase msa-btn-gold msa-cut-sm"
              >
                <UserPlus className="w-3.5 h-3.5" /> Daftar Tim
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase msa-btn-ghost"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#F7A600]" />}
              {copied ? 'Tersalin' : 'Salin Link'}
            </button>
            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold uppercase bg-[#0F5A02] hover:bg-emerald-700 border border-emerald-400/40 text-white"
            >
              <Share2 className="w-3.5 h-3.5" /> Share WA
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center p-2 msa-btn-ghost"
              title="Cetak / Simpan PDF"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sharp Broadcast Navigation Tabs */}
        <div className="no-print bg-[#140D24] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-3 font-condensed text-lg font-black uppercase tracking-wider border-b-[3px] whitespace-nowrap transition ${
                    active
                      ? 'border-[#F7A600] text-[#FFD447] bg-[#6C0E67]/35'
                      : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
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
              <div className="inline-flex bg-[#0B0714] p-0.5 border border-white/10">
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
                    className={`px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                      scheduleFilter === f.id
                        ? 'bg-[#6C0E67] text-[#FFD447]'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#F7A600] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={scheduleSearch}
                  onChange={(e) => setScheduleSearch(e.target.value)}
                  placeholder="Cari sekolah, babak, kode match..."
                  className="w-full pl-9 pr-3 py-2 text-xs msa-input"
                />
              </div>
            </div>

            {filteredSchedule.length === 0 ? (
              <div className="msa-panel p-8 text-center text-white/50 text-sm">
                Belum ada pertandingan pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSchedule.map((m) => {
                  const tA = m.team_a_id ? teamsById.get(m.team_a_id) : null;
                  const tB = m.team_b_id ? teamsById.get(m.team_b_id) : null;
                  const isLive = m.status === 'live';
                  const isDone = m.status === 'finished' || m.status === 'walkover';
                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMatch(m)}
                      className={`msa-panel cursor-pointer transition overflow-hidden msa-cut-sm ${
                        isLive
                          ? 'border-[#E5137E] shadow-[0_0_24px_rgba(229,19,126,0.3)]'
                          : 'hover:border-[#F7A600]/75'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-1.5 flex items-center justify-between text-[11px] font-bold ${
                          isLive ? 'bg-[#E5137E] text-white' : 'bg-[#0B0714] text-white/65 border-b border-white/10'
                        }`}
                      >
                        <span className="font-mono">
                          <span className={isLive ? 'text-white' : 'text-[#F7A600]'}>{m.match_code}</span> //{' '}
                          {m.round_label} // BO{m.best_of}
                        </span>
                        {isLive ? (
                          <span className="font-black uppercase tracking-wider animate-pulse">ON AIR</span>
                        ) : (
                          <span>
                            HARI {m.day_number} • {formatSchedule(m.scheduled_at)}
                          </span>
                        )}
                      </div>

                      <div className="p-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="text-right min-w-0">
                          <div
                            className={`font-condensed text-2xl font-black uppercase truncate ${
                              isDone && m.winner_team_id === m.team_a_id ? 'text-[#FFD447]' : 'text-white'
                            }`}
                          >
                            {tA ? tA.name : m.team_a_placeholder || 'TBD'}
                          </div>
                        </div>

                        <div className="msa-skew px-3.5 py-1 bg-[#6C0E67] border-b-2 border-[#F7A600]">
                          <span className="msa-unskew block font-condensed text-2xl font-black text-white tabular-nums leading-none">
                            {m.score_a} - {m.score_b}
                          </span>
                        </div>

                        <div className="text-left min-w-0">
                          <div
                            className={`font-condensed text-2xl font-black uppercase truncate ${
                              isDone && m.winner_team_id === m.team_b_id ? 'text-[#FFD447]' : 'text-white'
                            }`}
                          >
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
          <div className="msa-panel p-6 whitespace-pre-wrap text-sm text-white/85 leading-relaxed">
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
