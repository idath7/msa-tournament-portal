import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Upload,
  Plus,
  Users,
  GitFork,
  Calendar,
  Settings,
  History,
  Trash2,
  Shuffle,
  CheckCircle2,
  Play,
  RotateCcw,
  Save,
  CopyPlus,
  Sparkles,
  Tv
} from 'lucide-react';
import { apiFetch, formatSchedule, uploadImage } from '../../api/client';
import BracketView from '../../components/BracketView';
import StandingsTable from '../../components/StandingsTable';
import PodiumBanner from '../../components/PodiumBanner';

const MLBB_ROLES = ['EXP', 'Jungle', 'Mid', 'Gold', 'Roam', 'Sub', 'Coach'];

function RosterEditorModal({ team, onClose, onSaved }) {
  const initialSlots = useMemo(() => {
    const existing = [...(team.players || [])].sort((a, b) => a.slot_order - b.slot_order);
    const starters = Array.from({ length: 5 }, (_, idx) => {
      const found = existing.find((p) => p.slot_order === idx + 1) || existing[idx];
      return {
        in_game_name: found?.in_game_name || '',
        full_name: found?.full_name || '',
        game_id: found?.game_id || '',
        game_server: found?.game_server || '',
        role: found?.role || MLBB_ROLES[idx] || '',
        slot_order: idx + 1,
        is_starter: true,
        is_captain: Boolean(found?.is_captain),
        photo_url: found?.photo_url || ''
      };
    });
    const subs = existing
      .filter((p) => p.slot_order > 5 || !p.is_starter)
      .map((p, idx) => ({
        in_game_name: p.in_game_name || '',
        full_name: p.full_name || '',
        game_id: p.game_id || '',
        game_server: p.game_server || '',
        role: p.role || 'Sub',
        slot_order: 6 + idx,
        is_starter: false,
        is_captain: false,
        photo_url: p.photo_url || ''
      }));
    return [...starters, ...subs];
  }, [team]);

  const [slots, setSlots] = useState(initialSlots);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateSlot = (idx, field, value) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handlePhotoUpload = async (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await uploadImage('/api/admin/uploads/players', file, { maxSize: 800 });
      updateSlot(idx, 'photo_url', url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkPhotos = async (e) => {
    const files = Array.from(e.target.files || []).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );
    e.target.value = '';
    if (files.length === 0) return;
    setError('');
    try {
      const urls = [];
      for (const f of files.slice(0, 5)) {
        const url = await uploadImage('/api/admin/uploads/players', f, { maxSize: 800 });
        urls.push(url);
      }
      setSlots((prev) =>
        prev.map((s, idx) => (idx < urls.length ? { ...s, photo_url: urls[idx] } : s))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/api/admin/teams/${team.id}/players`, {
        method: 'PUT',
        body: { players: slots }
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-condensed text-2xl font-extrabold text-white">
              ROSTER RESMI 5v5 — {team.name}
            </h2>
            <p className="text-xs text-slate-400">
              Slot 1–5 otomatis menjadi 5 Pemain Inti di halaman publik dan Overlay 5v5 Roster VS OBS.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload 5 Foto Sekaligus
              <input type="file" accept="image/*" multiple onChange={handleBulkPhotos} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() =>
                setSlots((prev) => [
                  ...prev,
                  {
                    in_game_name: '',
                    full_name: '',
                    game_id: '',
                    game_server: '',
                    role: 'Sub',
                    slot_order: prev.length + 1,
                    is_starter: false,
                    is_captain: false,
                    photo_url: ''
                  }
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Cadangan/Coach
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          {slots.map((s, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${
                idx < 5
                  ? 'border-amber-500/25 bg-slate-950/75'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="md:col-span-1 flex items-center gap-2">
                <div className="w-11 h-14 rounded-lg bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                  {s.photo_url ? (
                    <img src={s.photo_url} alt="" className="w-full h-full object-cover object-top" />
                  ) : (
                    <Users className="w-4 h-4 text-slate-500" />
                  )}
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="text-[10px] font-bold uppercase text-amber-300 mb-0.5">
                  {idx < 5 ? `Inti #${idx + 1}` : `Cadangan #${idx - 4}`} (IGN)
                </div>
                <input
                  value={s.in_game_name}
                  onChange={(e) => updateSlot(idx, 'in_game_name', e.target.value)}
                  placeholder="Nickname MLBB"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="md:col-span-2">
                <div className="text-[10px] text-slate-400 mb-0.5">Nama Asli Siswa</div>
                <input
                  value={s.full_name}
                  onChange={(e) => updateSlot(idx, 'full_name', e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="md:col-span-2">
                <div className="text-[10px] text-slate-400 mb-0.5">MLBB ID / Server</div>
                <div className="flex gap-1">
                  <input
                    value={s.game_id}
                    onChange={(e) => updateSlot(idx, 'game_id', e.target.value)}
                    placeholder="User ID"
                    className="w-2/3 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <input
                    value={s.game_server}
                    onChange={(e) => updateSlot(idx, 'game_server', e.target.value)}
                    placeholder="Srv"
                    className="w-1/3 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="text-[10px] text-slate-400 mb-0.5">Role</div>
                <select
                  value={s.role}
                  onChange={(e) => updateSlot(idx, 'role', e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {MLBB_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3 flex items-center justify-end gap-1.5 flex-wrap">
                <label className="text-[11px] flex items-center gap-1 text-slate-300 mr-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s.is_captain}
                    onChange={(e) => updateSlot(idx, 'is_captain', e.target.checked)}
                  />
                  CPT
                </label>
                <label className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold cursor-pointer">
                  Foto
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(idx, e)}
                    className="hidden"
                  />
                </label>
                {s.photo_url && (
                  <button
                    type="button"
                    onClick={() => updateSlot(idx, 'photo_url', '')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-400 hover:text-rose-300"
                  >
                    Hapus Foto
                  </button>
                )}
                {idx >= 5 && (
                  <button
                    type="button"
                    onClick={() => setSlots((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Roster Resmi'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminTournamentDetailPage() {
  const { id } = useParams();
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview'); // overview | teams | bracket | matches | audit
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState(null);

  // Team forms
  const [newTeam, setNewTeam] = useState({
    institution: '',
    squad_label: '',
    name: '',
    short_name: '',
    captain_name: '',
    captain_contact: '',
    logo_url: ''
  });
  const [bulkText, setBulkText] = useState('');
  const [editingRosterTeam, setEditingRosterTeam] = useState(null);

  // Bracket generator options
  const [genOpts, setGenOpts] = useState({
    format: 'single_elim',
    bestOf: 3,
    finalBestOf: 5,
    hasThirdPlace: true,
    hasGrandFinalReset: false,
    separateSameSchool: true,
    groupCount: 4,
    resetGroupAssignments: false
  });
  const [playoffOpts, setPlayoffOpts] = useState({
    playoffFormat: 'single_elim',
    advancePerGroup: 2,
    bestOf: 3,
    finalBestOf: 5,
    hasThirdPlace: true
  });

  // Match quick score & schedule state
  const [matchDrafts, setMatchDrafts] = useState({});
  const [autoSched, setAutoSched] = useState({
    startIso: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
    intervalMinutes: 60,
    dayNumber: ''
  });

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/admin/tournaments/${id}`);
      setSnapshot(res);
      setSettingsForm(res.tournament);
      setGenOpts((prev) => ({
        ...prev,
        format: res.tournament.format,
        bestOf: res.tournament.default_best_of,
        hasThirdPlace: res.tournament.has_third_place,
        hasGrandFinalReset: res.tournament.has_grand_final_reset,
        separateSameSchool: res.tournament.separate_same_school,
        groupCount: res.tournament.group_count
      }));
      setPlayoffOpts((prev) => ({
        ...prev,
        playoffFormat: res.tournament.playoff_format,
        advancePerGroup: res.tournament.advance_per_group,
        bestOf: res.tournament.default_best_of,
        hasThirdPlace: res.tournament.has_third_place
      }));
      const drafts = {};
      for (const m of res.matches || []) {
        drafts[m.id] = {
          scoreA: m.score_a,
          scoreB: m.score_b,
          day_number: m.day_number,
          best_of: m.best_of,
          scheduled_at: m.scheduled_at ? new Date(m.scheduled_at).toISOString().slice(0, 16) : '',
          mvpName: m.mvp_name || '',
          mvpHero: m.mvp_hero || ''
        };
      }
      setMatchDrafts(drafts);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  const flash = (msg) => {
    setNotice(msg);
    setError('');
    setTimeout(() => setNotice(''), 4000);
  };

  const copyText = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // ignore
    }
  };

  const teamsById = useMemo(
    () => new Map((snapshot?.teams || []).map((t) => [t.id, t])),
    [snapshot?.teams]
  );

  if (loading || !snapshot || !settingsForm) {
    return <div className="text-sm text-slate-400">Memuat data turnamen...</div>;
  }

  const { tournament, teams, matches, standings, podium, auditLogs } = snapshot;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = `${origin}/t/${tournament.slug}`;

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/admin/tournaments/${tournament.id}`, {
        method: 'PATCH',
        body: {
          name: settingsForm.name,
          slug: settingsForm.slug,
          subtitle: settingsForm.subtitle,
          game_name: settingsForm.game_name,
          format: settingsForm.format,
          playoff_format: settingsForm.playoff_format,
          bracket_layout: settingsForm.bracket_layout,
          has_third_place: Boolean(settingsForm.has_third_place),
          has_grand_final_reset: Boolean(settingsForm.has_grand_final_reset),
          separate_same_school: Boolean(settingsForm.separate_same_school),
          group_count: Number(settingsForm.group_count),
          advance_per_group: Number(settingsForm.advance_per_group),
          default_best_of: Number(settingsForm.default_best_of),
          points_win: Number(settingsForm.points_win),
          points_loss: Number(settingsForm.points_loss),
          status: settingsForm.status,
          registration_open: Boolean(settingsForm.registration_open),
          logo_url: settingsForm.logo_url,
          rules_markdown: settingsForm.rules_markdown
        }
      });
      flash('Pengaturan turnamen berhasil disimpan.');
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddTeam = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/admin/tournaments/${tournament.id}/teams`, {
        method: 'POST',
        body: newTeam
      });
      setNewTeam({
        institution: '',
        squad_label: '',
        name: '',
        short_name: '',
        captain_name: '',
        captain_contact: '',
        logo_url: ''
      });
      flash('Tim berhasil ditambahkan.');
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDuplicateSquad = async (team) => {
    try {
      const res = await apiFetch(`/api/admin/teams/${team.id}/duplicate-squad`, { method: 'POST' });
      flash(`Skuad baru "${res.team.name}" berhasil dibuat untuk sekolah yang sama!`);
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    try {
      const res = await apiFetch(`/api/admin/tournaments/${tournament.id}/teams/bulk`, {
        method: 'POST',
        body: { text: bulkText }
      });
      setBulkText('');
      flash(`Import selesai: ${res.created} tim baru ditambahkan (${res.skipped} dilewati).`);
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateBracket = async () => {
    if (
      matches.length > 0 &&
      !window.confirm('Generate ulang bagan akan mengganti seluruh pertandingan yang ada saat ini. Lanjutkan?')
    ) {
      return;
    }
    try {
      const res = await apiFetch(`/api/admin/tournaments/${tournament.id}/bracket/generate`, {
        method: 'POST',
        body: genOpts
      });
      flash(`Bagan berhasil dibuat (${res.matchCount} pertandingan, format ${res.format}).`);
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePromotePlayoff = async () => {
    try {
      const res = await apiFetch(`/api/admin/tournaments/${tournament.id}/bracket/promote-playoff`, {
        method: 'POST',
        body: playoffOpts
      });
      flash(`Playoff berhasil digenerate dari klasemen grup (${res.matchCount} match)!`);
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMatchResult = async (matchId, status, winnerTeamId = undefined) => {
    const d = matchDrafts[matchId] || {};
    try {
      await apiFetch(`/api/admin/matches/${matchId}/result`, {
        method: 'POST',
        body: {
          scoreA: Number(d.scoreA) || 0,
          scoreB: Number(d.scoreB) || 0,
          status,
          winnerTeamId,
          mvpName: d.mvpName || '',
          mvpHero: d.mvpHero || ''
        }
      });
      flash(status === 'finished' ? 'Hasil disimpan & pemenang dimajukan ke babak berikutnya!' : 'Skor diperbarui realtime!');
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveMatchMeta = async (matchId) => {
    const d = matchDrafts[matchId] || {};
    try {
      await apiFetch(`/api/admin/matches/${matchId}`, {
        method: 'PATCH',
        body: {
          day_number: Number(d.day_number) || 1,
          best_of: Number(d.best_of) || 3,
          scheduled_at: d.scheduled_at ? new Date(d.scheduled_at).toISOString() : null
        }
      });
      flash('Jadwal pertandingan disimpan.');
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUndoMatch = async (matchId) => {
    try {
      await apiFetch(`/api/admin/matches/${matchId}/undo`, { method: 'POST' });
      flash('Hasil pertandingan berhasil di-undo.');
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAutoSchedule = async () => {
    try {
      const res = await apiFetch(`/api/admin/tournaments/${tournament.id}/matches/auto-schedule`, {
        method: 'POST',
        body: {
          startIso: new Date(autoSched.startIso).toISOString(),
          intervalMinutes: Number(autoSched.intervalMinutes) || 60,
          dayNumber: autoSched.dayNumber ? Number(autoSched.dayNumber) : undefined
        }
      });
      flash(`Jadwal otomatis diterapkan ke ${res.updatedCount} pertandingan.`);
      loadSnapshot();
    } catch (err) {
      setError(err.message);
    }
  };

  const verifiedTeamsCount = teams.filter((t) => t.status === 'verified').length;
  const playableMatches = matches.filter((m) => !m.is_bye);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-condensed text-3xl font-extrabold text-white leading-none">
              {tournament.name}
            </h1>
            <div className="text-xs text-slate-400 mt-1">
              {verifiedTeamsCount} tim terverifikasi • {playableMatches.length} pertandingan • Format{' '}
              <span className="text-amber-300 font-semibold">{tournament.format}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copyText('pubUrl', publicUrl)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            {copiedKey === 'pubUrl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            Salin Link Publik
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Buka Portal Peserta
          </a>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-800">
        {[
          { id: 'overview', label: 'Pengaturan & OBS Sync', icon: Settings },
          { id: 'teams', label: `Tim & Roster (${teams.length})`, icon: Users },
          { id: 'bracket', label: 'Generator & Preview Bagan', icon: GitFork },
          { id: 'matches', label: `Jadwal & Input Skor (${playableMatches.length})`, icon: Calendar },
          { id: 'audit', label: 'Log Audit', icon: History }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition ${
                tab === item.id
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & OBS SYNC */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-amber-300 uppercase tracking-wider">
              Pengaturan Turnamen
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Turnamen</label>
                <input
                  value={settingsForm.name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Slug URL</label>
                <input
                  value={settingsForm.slug}
                  onChange={(e) => setSettingsForm({ ...settingsForm, slug: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Subjudul / Event</label>
                <input
                  value={settingsForm.subtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Status Publikasi</label>
                <select
                  value={settingsForm.status}
                  onChange={(e) => setSettingsForm({ ...settingsForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="draft">Draft (Tersembunyi)</option>
                  <option value="registration">Pendaftaran Dibuka</option>
                  <option value="ongoing">Sedang Berlangsung</option>
                  <option value="completed">Selesai</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Layout Default Bagan Publik</label>
                <select
                  value={settingsForm.bracket_layout}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bracket_layout: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="split">Split Kanan–Kiri (Final & Juara 3/4 di Tengah)</option>
                  <option value="standard">Standar (Kiri → Kanan)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Best-Of Default</label>
                <select
                  value={settingsForm.default_best_of}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, default_best_of: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value={1}>BO1</option>
                  <option value={3}>BO3</option>
                  <option value={5}>BO5</option>
                  <option value={7}>BO7</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 text-xs pt-2 border-t border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm.has_third_place)}
                  onChange={(e) => setSettingsForm({ ...settingsForm, has_third_place: e.target.checked })}
                />
                <span>Opsi Perebutan Juara 3 & Peringkat 4</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm.separate_same_school)}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, separate_same_school: e.target.checked })
                  }
                />
                <span>Pisahkan Multi-Tim Sekolah yang Sama (Tim A vs Tim B tidak bertemu di babak awal)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm.registration_open)}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, registration_open: e.target.checked })
                  }
                />
                <span>
                  Buka Form Pendaftaran Mandiri Opsional (<code>/t/{tournament.slug}/register</code>)
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Logo Turnamen</label>
              <div className="flex items-center gap-3">
                {settingsForm.logo_url && (
                  <img
                    src={settingsForm.logo_url}
                    alt=""
                    className="w-12 h-12 rounded-xl object-contain bg-slate-950 p-1 border border-slate-700"
                  />
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-amber-400" /> Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadImage('/api/admin/uploads/logos', f, { maxSize: 512 });
                      setSettingsForm((s) => ({ ...s, logo_url: url }));
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Peraturan / Informasi Turnamen</label>
              <textarea
                rows={4}
                value={settingsForm.rules_markdown}
                onChange={(e) => setSettingsForm({ ...settingsForm, rules_markdown: e.target.value })}
                placeholder="Tulis peraturan singkat, jadwal technical meeting, dll..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan
            </button>
          </form>

          {/* OBS Sync Credentials Card */}
          <div className="rounded-2xl border border-indigo-500/35 bg-gradient-to-b from-indigo-950/40 to-slate-900/90 p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
              <Tv className="w-4 h-4" /> KONEKSI APP 2 (OBS CONTROL)
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Masukkan 3 nilai di bawah ini ke panel <b>Portal Sync</b> pada aplikasi OBS Control Anda untuk menarik daftar tim, foto roster 5v5, & jadwal otomatis, serta mengirim skor live langsung ke bagan publik.
            </p>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-[11px] text-slate-400 mb-1">Portal Base URL</div>
                <div className="flex gap-1.5">
                  <input
                    readOnly
                    value={origin}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-amber-300 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => copyText('origin', origin)}
                    className="px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700"
                  >
                    {copiedKey === 'origin' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1">Slug Turnamen</div>
                <div className="flex gap-1.5">
                  <input
                    readOnly
                    value={tournament.slug}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => copyText('slug', tournament.slug)}
                    className="px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700"
                  >
                    {copiedKey === 'slug' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1">OBS API Key (Rahasia)</div>
                <div className="flex gap-1.5">
                  <input
                    readOnly
                    value={tournament.obs_api_key}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-emerald-300 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => copyText('obsKey', tournament.obs_api_key)}
                    className="px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700"
                  >
                    {copiedKey === 'obsKey' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Ganti OBS API Key? Key lama di aplikasi OBS perlu diperbarui.')) return;
                await apiFetch(`/api/admin/tournaments/${tournament.id}/rotate-obs-key`, { method: 'POST' });
                flash('OBS API Key baru berhasil dibuat.');
                loadSnapshot();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Buat Ulang (Rotate) API Key
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: TEAMS & ROSTER */}
      {tab === 'teams' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Add Single Team */}
            <form
              onSubmit={handleAddTeam}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Tambah Tim Baru (Dukung Multi-Tim per Sekolah)
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={newTeam.institution}
                  onChange={(e) => setNewTeam({ ...newTeam, institution: e.target.value })}
                  placeholder="Nama Sekolah (mis: SMPN 1 PUGER)"
                  className="col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  value={newTeam.squad_label}
                  onChange={(e) => setNewTeam({ ...newTeam, squad_label: e.target.value })}
                  placeholder="Tim A / B (ops)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  value={newTeam.short_name}
                  onChange={(e) => setNewTeam({ ...newTeam, short_name: e.target.value })}
                  placeholder="Tag (mis: PGR-A)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  value={newTeam.captain_name}
                  onChange={(e) => setNewTeam({ ...newTeam, captain_name: e.target.value })}
                  placeholder="Kapten / Pembina"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  value={newTeam.captain_contact}
                  onChange={(e) => setNewTeam({ ...newTeam, captain_contact: e.target.value })}
                  placeholder="No. WA (privat)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  {newTeam.logo_url ? 'Logo Siap ✓' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadImage('/api/admin/uploads/logos', f, { maxSize: 512 });
                      setNewTeam((t) => ({ ...t, logo_url: url }));
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Tim
                </button>
              </div>
            </form>

            {/* Bulk Import */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Import Massal Tim (Paste dari Excel / Daftar Sekolah)
              </h3>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Satu tim per baris, contoh:\nSMPN 1 PUGER (A)\nSMPN 1 PUGER (B)\nMTS AL-AMIEN AMBULU (A)\nSMPN 6 JEMBER'}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Otomatis mendeteksi <code>(A)</code>/<code>(B)</code> sebagai multi-tim dari sekolah yang sama!
                </span>
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
                >
                  Import Daftar Tim
                </button>
              </div>
            </div>
          </div>

          {/* Teams List */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
            <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-white">
                Daftar Tim ({teams.length}) — Klik tombol <b>+ Tim B/C</b> untuk sekolah dengan lebih dari 1 tim
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/tournaments/${tournament.id}/teams/reorder`, {
                    method: 'POST',
                    body: { mode: 'shuffle' }
                  });
                  flash('Urutan seed berhasil diacak.');
                  loadSnapshot();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                <Shuffle className="w-3.5 h-3.5 text-amber-400" /> Acak Seeding
              </button>
            </div>

            <div className="divide-y divide-slate-800">
              {teams.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada tim terdaftar. Tambahkan manual atau paste daftar sekolah di atas.
                </div>
              ) : (
                teams.map((t) => {
                  const starterCount = (t.players || []).filter((p) => p.is_starter).length;
                  return (
                    <div
                      key={t.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-800/30"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 text-center text-xs font-mono text-slate-400">
                          #{t.seed_order}
                        </span>
                        <label className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden cursor-pointer shrink-0">
                          {t.logo_url ? (
                            <img src={t.logo_url} alt="" className="w-full h-full object-contain p-1" />
                          ) : (
                            <span
                              className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white"
                              style={{ backgroundColor: t.color || '#334155' }}
                            >
                              {t.short_name}
                            </span>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await uploadImage('/api/admin/uploads/logos', f, { maxSize: 512 });
                              await apiFetch(`/api/admin/teams/${t.id}`, {
                                method: 'PATCH',
                                body: { logo_url: url }
                              });
                              loadSnapshot();
                            }}
                          />
                        </label>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-condensed text-xl font-extrabold text-white">
                              {t.name}
                            </span>
                            {t.squad_label && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-bold">
                                TIM {t.squad_label}
                              </span>
                            )}
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                t.status === 'verified'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : t.status === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Sekolah: <b className="text-slate-300">{t.institution || t.name}</b> • Roster:{' '}
                            <span className={starterCount >= 5 ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                              {starterCount}/5 Inti
                            </span>
                            {t.captain_contact && <span> • WA: {t.captain_contact}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {tournament.format === 'group_playoff' && (
                          <select
                            value={t.group_name || ''}
                            onChange={async (e) => {
                              await apiFetch(`/api/admin/teams/${t.id}`, {
                                method: 'PATCH',
                                body: { group_name: e.target.value }
                              });
                              loadSnapshot();
                            }}
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-amber-300"
                            title="Grup"
                          >
                            <option value="">Auto Grup</option>
                            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((g) => (
                              <option key={g} value={g}>
                                Grup {g}
                              </option>
                            ))}
                          </select>
                        )}
                        {t.status !== 'verified' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/teams/${t.id}`, {
                                method: 'PATCH',
                                body: { status: 'verified' }
                              });
                              flash(`${t.name} diverifikasi!`);
                              loadSnapshot();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verifikasi
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicateSquad(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300"
                          title="Tambah tim B / C untuk sekolah yang sama (copy logo & sekolah otomatis)"
                        >
                          <CopyPlus className="w-3.5 h-3.5" /> + Tim B/C
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRosterTeam(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-300"
                        >
                          <Users className="w-3.5 h-3.5" /> Roster 5v5
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Hapus tim "${t.name}"?`)) return;
                            await apiFetch(`/api/admin/teams/${t.id}`, { method: 'DELETE' });
                            loadSnapshot();
                          }}
                          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BRACKET GENERATOR & PREVIEW */}
      {tab === 'bracket' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300">
                Generator Bagan Otomatis ({verifiedTeamsCount} Tim Terverifikasi)
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Format Turnamen</label>
                  <select
                    value={genOpts.format}
                    onChange={(e) => setGenOpts({ ...genOpts, format: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="single_elim">Single Elimination</option>
                    <option value="double_elim">Double Elimination</option>
                    <option value="group_playoff">Fase Grup + Playoff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Best-Of Babak Reguler</label>
                  <select
                    value={genOpts.bestOf}
                    onChange={(e) => setGenOpts({ ...genOpts, bestOf: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value={1}>BO1</option>
                    <option value={3}>BO3</option>
                    <option value={5}>BO5</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Best-Of Grand Final</label>
                  <select
                    value={genOpts.finalBestOf}
                    onChange={(e) => setGenOpts({ ...genOpts, finalBestOf: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value={1}>BO1</option>
                    <option value={3}>BO3</option>
                    <option value={5}>BO5</option>
                    <option value={7}>BO7</option>
                  </select>
                </div>
                {genOpts.format === 'group_playoff' && (
                  <div>
                    <label className="block text-slate-400 mb-1">Jumlah Grup</label>
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={genOpts.groupCount}
                      onChange={(e) => setGenOpts({ ...genOpts, groupCount: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genOpts.separateSameSchool}
                    onChange={(e) => setGenOpts({ ...genOpts, separateSameSchool: e.target.checked })}
                  />
                  <span>Proteksi Anti-Same-School (Tim A & Tim B dipisah Kiri/Kanan atau beda Grup)</span>
                </label>
                {genOpts.format === 'single_elim' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genOpts.hasThirdPlace}
                      onChange={(e) => setGenOpts({ ...genOpts, hasThirdPlace: e.target.checked })}
                    />
                    <span>Sertakan Match Perebutan Juara 3 & Peringkat 4</span>
                  </label>
                )}
                {genOpts.format === 'double_elim' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genOpts.hasGrandFinalReset}
                      onChange={(e) => setGenOpts({ ...genOpts, hasGrandFinalReset: e.target.checked })}
                    />
                    <span>Aktifkan Grand Final Reset (jika Juara Lower menang di GF1)</span>
                  </label>
                )}
                {genOpts.format === 'group_playoff' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genOpts.resetGroupAssignments}
                      onChange={(e) =>
                        setGenOpts({ ...genOpts, resetGroupAssignments: e.target.checked })
                      }
                    />
                    <span>Bagi ulang semua grup otomatis (abaikan grup manual sebelumnya)</span>
                  </label>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateBracket}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                >
                  <Sparkles className="w-4 h-4" /> Generate Bagan Sekarang
                </button>
                {matches.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('Reset dan hapus semua match di turnamen ini?')) return;
                      await apiFetch(`/api/admin/tournaments/${tournament.id}/bracket`, { method: 'DELETE' });
                      flash('Bagan di-reset.');
                      loadSnapshot();
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold"
                  >
                    Reset Bagan
                  </button>
                )}
              </div>
            </div>

            {/* Promote Group Stage -> Playoff */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300">
                Promosi Klasemen Fase Grup → Babak Playoff
              </h3>
              <p className="text-xs text-slate-400">
                Khusus format <b>Fase Grup + Playoff</b>. Setelah pertandingan grup selesai, klik tombol di bawah untuk mengambil Top-N tiap grup secara <i>cross-seeding</i> ke babak gugur.
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Format Playoff</label>
                  <select
                    value={playoffOpts.playoffFormat}
                    onChange={(e) => setPlayoffOpts({ ...playoffOpts, playoffFormat: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="single_elim">Single Elimination (+ Juara 3/4)</option>
                    <option value="double_elim">Double Elimination</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Tim Lolos per Grup</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={playoffOpts.advancePerGroup}
                    onChange={(e) =>
                      setPlayoffOpts({ ...playoffOpts, advancePerGroup: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handlePromotePlayoff}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                <GitFork className="w-4 h-4" /> Generate Playoff dari Klasemen Grup
              </button>
            </div>
          </div>

          <PodiumBanner podium={podium} hasThirdPlace={tournament.has_third_place} />

          {Object.keys(standings || {}).length > 0 && (
            <StandingsTable standings={standings} advancePerGroup={tournament.advance_per_group} />
          )}

          <BracketView
            tournament={tournament}
            teams={teams}
            matches={matches}
            onSelectMatch={() => setTab('matches')}
          />
        </div>
      )}

      {/* TAB 4: SCHEDULE & FAST SCORE CONTROLS */}
      {tab === 'matches' && (
        <div className="space-y-4">
          {/* Auto-Schedule Bar */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Mulai Jam / Tanggal</label>
              <input
                type="datetime-local"
                value={autoSched.startIso}
                onChange={(e) => setAutoSched({ ...autoSched, startIso: e.target.value })}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Interval (Menit)</label>
              <input
                type="number"
                min={10}
                max={360}
                value={autoSched.intervalMinutes}
                onChange={(e) => setAutoSched({ ...autoSched, intervalMinutes: Number(e.target.value) })}
                className="w-24 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Filter Hari (Opsional)</label>
              <input
                type="number"
                min={1}
                placeholder="Semua"
                value={autoSched.dayNumber}
                onChange={(e) => setAutoSched({ ...autoSched, dayNumber: e.target.value })}
                className="w-24 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAutoSchedule}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
            >
              Terapkan Auto-Jadwal
            </button>
          </div>

          {playableMatches.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400 text-sm">
              Belum ada pertandingan. Generate bagan di tab <b>Generator & Preview Bagan</b> terlebih dahulu.
            </div>
          ) : (
            <div className="space-y-3">
              {playableMatches.map((m) => {
                const tA = m.team_a_id ? teamsById.get(m.team_a_id) : null;
                const tB = m.team_b_id ? teamsById.get(m.team_b_id) : null;
                const d = matchDrafts[m.id] || {
                  scoreA: m.score_a,
                  scoreB: m.score_b,
                  day_number: m.day_number,
                  best_of: m.best_of,
                  scheduled_at: '',
                  mvpName: '',
                  mvpHero: ''
                };
                const ready = Boolean(m.team_a_id && m.team_b_id);
                const isDone = m.status === 'finished' || m.status === 'walkover';

                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-4 space-y-3 bg-slate-900/85 ${
                      m.status === 'live'
                        ? 'border-rose-500'
                        : isDone
                        ? 'border-emerald-500/30'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-bold">
                        <span className="px-2 py-0.5 rounded bg-slate-950 font-mono text-amber-300">
                          {m.match_code}
                        </span>
                        <span className="text-indigo-300">{m.round_label}</span>
                        <span className="text-slate-500">•</span>
                        <span className="uppercase text-slate-400">{m.status}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={d.day_number}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({
                              ...p,
                              [m.id]: { ...d, day_number: Number(e.target.value) }
                            }))
                          }
                          className="w-16 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          title="Hari ke-"
                        />
                        <select
                          value={d.best_of}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({
                              ...p,
                              [m.id]: { ...d, best_of: Number(e.target.value) }
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value={1}>BO1</option>
                          <option value={3}>BO3</option>
                          <option value={5}>BO5</option>
                          <option value={7}>BO7</option>
                        </select>
                        <input
                          type="datetime-local"
                          value={d.scheduled_at}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({ ...p, [m.id]: { ...d, scheduled_at: e.target.value } }))
                          }
                          className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMatchMeta(m.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                        >
                          Simpan Jadwal
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                      <div className="lg:col-span-3 font-condensed text-xl font-extrabold text-white lg:text-right truncate">
                        {tA ? tA.name : <span className="text-slate-500 italic font-sans text-xs">{m.team_a_placeholder || 'TBD'}</span>}
                      </div>

                      <div className="lg:col-span-2 flex items-center justify-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={7}
                          disabled={!ready}
                          value={d.scoreA}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({ ...p, [m.id]: { ...d, scoreA: Number(e.target.value) } }))
                          }
                          className="w-14 py-1.5 text-center rounded-xl bg-slate-950 border border-slate-700 font-black text-lg text-white"
                        />
                        <span className="text-slate-500 font-bold">:</span>
                        <input
                          type="number"
                          min={0}
                          max={7}
                          disabled={!ready}
                          value={d.scoreB}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({ ...p, [m.id]: { ...d, scoreB: Number(e.target.value) } }))
                          }
                          className="w-14 py-1.5 text-center rounded-xl bg-slate-950 border border-slate-700 font-black text-lg text-white"
                        />
                      </div>

                      <div className="lg:col-span-3 font-condensed text-xl font-extrabold text-white truncate">
                        {tB ? tB.name : <span className="text-slate-500 italic font-sans text-xs">{m.team_b_placeholder || 'TBD'}</span>}
                      </div>

                      <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-1.5 text-xs">
                        {ready && !isDone && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMatchResult(m.id, 'live')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
                            >
                              <Play className="w-3 h-3" /> Set LIVE / Update Skor
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMatchResult(m.id, 'finished')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Selesai & Majukan
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const pick = window.prompt(
                                  `Pilih pemenang Walkover (WO):\nKetik A untuk ${tA.name}\nKetik B untuk ${tB.name}`
                                );
                                if (!pick) return;
                                const up = pick.trim().toUpperCase();
                                if (up === 'A') handleMatchResult(m.id, 'walkover', m.team_a_id);
                                else if (up === 'B') handleMatchResult(m.id, 'walkover', m.team_b_id);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold"
                            >
                              WO
                            </button>
                          </>
                        )}
                        {isDone && (
                          <button
                            type="button"
                            onClick={() => handleUndoMatch(m.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Undo Hasil
                          </button>
                        )}
                      </div>
                    </div>

                    {ready && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/70 text-xs">
                        <input
                          value={d.mvpName}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({ ...p, [m.id]: { ...d, mvpName: e.target.value } }))
                          }
                          placeholder="MVP Match (opsional)"
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-white w-44"
                        />
                        <input
                          value={d.mvpHero}
                          onChange={(e) =>
                            setMatchDrafts((p) => ({ ...p, [m.id]: { ...d, mvpHero: e.target.value } }))
                          }
                          placeholder="Hero MVP (opsional)"
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-white w-40"
                        />
                        <span className="text-slate-500 self-center">
                          Jadwal: {formatSchedule(m.scheduled_at)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 divide-y divide-slate-800">
          {(auditLogs || []).length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Belum ada catatan audit.</div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono font-bold mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-300 font-semibold">{log.actor}</span>
                  <div className="text-[11px] text-slate-500 font-mono mt-1">
                    {JSON.stringify(log.payload)}
                  </div>
                </div>
                <span className="text-slate-400">
                  {new Date(log.created_at).toLocaleString('id-ID')}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {editingRosterTeam && (
        <RosterEditorModal
          team={editingRosterTeam}
          onClose={() => setEditingRosterTeam(null)}
          onSaved={() => {
            flash(`Roster resmi ${editingRosterTeam.name} disimpan.`);
            loadSnapshot();
          }}
        />
      )}
    </div>
  );
}
