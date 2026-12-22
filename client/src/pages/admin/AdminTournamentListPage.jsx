import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trophy, Users, Swords, ExternalLink, Trash2, Settings } from 'lucide-react';
import { apiFetch } from '../../api/client';

export default function AdminTournamentListPage() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    slug: '',
    subtitle: 'Season 5',
    format: 'single_elim',
    playoff_format: 'single_elim',
    bracket_layout: 'split',
    has_third_place: true,
    has_grand_final_reset: false,
    separate_same_school: true,
    group_count: 4,
    advance_per_group: 2,
    default_best_of: 3,
    status: 'ongoing',
    registration_open: false
  });

  const loadList = async () => {
    try {
      const d = await apiFetch('/api/admin/tournaments');
      setTournaments(d.tournaments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/tournaments', {
        method: 'POST',
        body: {
          ...form,
          group_count: Number(form.group_count),
          advance_per_group: Number(form.advance_per_group),
          default_best_of: Number(form.default_best_of)
        }
      });
      setShowModal(false);
      setForm((f) => ({ ...f, name: '', slug: '' }));
      loadList();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Hapus turnamen "${t.name}" beserta seluruh tim dan bagannya?`)) return;
    await apiFetch(`/api/admin/tournaments/${t.id}`, { method: 'DELETE' });
    loadList();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-condensed text-3xl font-extrabold text-white">KELOLA TURNAMEN</h1>
          <p className="text-xs text-slate-400">
            Buat turnamen baru, atur format bagan, kelola roster resmi, dan hubungkan ke OBS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
        >
          <Plus className="w-4 h-4" /> Buat Turnamen Baru
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-400">Memuat daftar turnamen...</div>
      ) : tournaments.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center space-y-3">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
          <div className="text-slate-300 font-semibold">Belum ada turnamen dibuat.</div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
          >
            + Buat Turnamen Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    {t.status} • {t.format.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">/t/{t.slug}</span>
                </div>
                <h2 className="font-condensed text-2xl font-extrabold text-white">{t.name}</h2>
                <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-400" /> {t.verified_teams} Tim Resmi
                    {t.pending_teams > 0 && (
                      <span className="text-amber-300 font-bold"> (+{t.pending_teams} pending)</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5 text-amber-400" /> {t.match_count} Match
                  </span>
                  <span>Layout: {t.bracket_layout === 'split' ? 'Split Kanan–Kiri' : 'Standar'}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 gap-2">
                <Link
                  to={`/admin/tournaments/${t.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                >
                  <Settings className="w-3.5 h-3.5" /> Kelola Turnamen
                </Link>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`/t/${t.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Publik
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(t)}
                    className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/15"
                    title="Hapus Turnamen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4"
          >
            <h2 className="font-condensed text-2xl font-extrabold text-white">BUAT TURNAMEN BARU</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-300 mb-1">Nama Turnamen *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="MLBB Semarak Aliyah Season 5"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Slug URL (Opsional)</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="msa-s5"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Subjudul / Musim</label>
                <input
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Tingkat SMP/MTs Se-Kabupaten"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Format Bagan</label>
                <select
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="single_elim">Single Elimination</option>
                  <option value="double_elim">Double Elimination</option>
                  <option value="group_playoff">Fase Grup + Playoff</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Layout Tampilan Bagan</label>
                <select
                  value={form.bracket_layout}
                  onChange={(e) => setForm({ ...form, bracket_layout: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="split">Split Kanan–Kiri (Final di Tengah)</option>
                  <option value="standard">Standar (Kiri → Kanan)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Format Best-Of Default</label>
                <select
                  value={form.default_best_of}
                  onChange={(e) => setForm({ ...form, default_best_of: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value={1}>BO1</option>
                  <option value={3}>BO3</option>
                  <option value={5}>BO5</option>
                  <option value={7}>BO7</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Status Awal</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="ongoing">Berlangsung (Publik)</option>
                  <option value="registration">Pendaftaran (Publik)</option>
                  <option value="draft">Draft (Tersembunyi)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.has_third_place}
                  onChange={(e) => setForm({ ...form, has_third_place: e.target.checked })}
                />
                <span>Aktifkan Pertandingan Perebutan Juara 3 & Peringkat 4</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.separate_same_school}
                  onChange={(e) => setForm({ ...form, separate_same_school: e.target.checked })}
                />
                <span>Proteksi Anti-Same-School (pisah Tim A & Tim B sekolah yang sama ke sisi/grup berbeda)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.registration_open}
                  onChange={(e) => setForm({ ...form, registration_open: e.target.checked })}
                />
                <span>Buka Form Pendaftaran Mandiri Peserta (opsional, bisa diubah kapan saja)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
              >
                Simpan & Buat
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
