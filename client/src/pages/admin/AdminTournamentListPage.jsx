import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trophy, Users, Swords, ExternalLink, Trash2, Settings } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useDialog } from '../../components/ui/DialogProvider';
import CustomSelect from '../../components/ui/CustomSelect';

export default function AdminTournamentListPage() {
  const dialog = useDialog();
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
    const ok = await dialog.confirm({
      title: 'Hapus Turnamen',
      message: `Hapus turnamen "${t.name}" beserta seluruh tim, roster, dan bagannya secara permanen?`,
      confirmLabel: 'Hapus Permanen',
      tone: 'danger'
    });
    if (!ok) return;
    await apiFetch(`/api/admin/tournaments/${t.id}`, { method: 'DELETE' });
    loadList();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h1 className="font-condensed text-4xl font-black uppercase text-white leading-none">
            KELOLA TURNAMEN
          </h1>
          <p className="text-xs text-white/55 mt-1">
            Buat turnamen baru, atur format bagan, kelola roster resmi 5v5, dan hubungkan ke OBS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm"
        >
          <Plus className="w-4 h-4" /> Buat Turnamen Baru
        </button>
      </div>

      {error && (
        <div className="border border-[#E5137E] bg-[#E5137E]/15 px-4 py-3 text-xs text-pink-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-white/55">Memuat daftar turnamen...</div>
      ) : tournaments.length === 0 ? (
        <div className="msa-panel p-10 text-center space-y-3">
          <Trophy className="w-10 h-10 text-[#F7A600]/60 mx-auto" />
          <div className="font-condensed text-2xl font-black uppercase text-white">
            Belum Ada Turnamen Dibuat
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-5 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm"
          >
            + Buat Turnamen Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.map((t) => (
            <div key={t.id} className="msa-panel overflow-hidden flex flex-col justify-between msa-cut-sm">
              <div className="h-1 w-full msa-wing-grad" />
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-[#6C0E67] text-[#FFD447]">
                    {t.status} // {t.format.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] font-mono text-white/45">/t/{t.slug}</span>
                </div>
                <h2 className="font-condensed text-3xl font-black uppercase text-white leading-none">
                  {t.name}
                </h2>
                <div className="flex flex-wrap gap-3 text-xs text-white/65">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-400" /> {t.verified_teams} Tim Resmi
                    {t.pending_teams > 0 && (
                      <span className="text-[#FFD447] font-bold"> (+{t.pending_teams} pending)</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5 text-[#F7A600]" /> {t.match_count} Match
                  </span>
                  <span>Layout: {t.bracket_layout === 'split' ? 'Split Kanan–Kiri' : 'Standar'}</span>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#0B0714] border-t border-white/10 flex items-center justify-between gap-2">
                <Link
                  to={`/admin/tournaments/${t.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase msa-btn-gold msa-cut-sm"
                >
                  <Settings className="w-3.5 h-3.5" /> Kelola
                </Link>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`/t/${t.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs uppercase msa-btn-ghost"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Publik
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(t)}
                    className="p-2 text-[#F472B6] hover:bg-[#E5137E]/20"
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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto msa-panel-gold msa-cut"
          >
            <div className="px-6 py-3.5 bg-[#6C0E67] border-b-2 border-[#F7A600]">
              <h2 className="font-condensed text-2xl font-black uppercase text-white">
                BUAT TURNAMEN BARU
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase text-[#FFD447] mb-1">
                    Nama Turnamen *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="MLBB Semarak Aliyah Season 5"
                    className="w-full px-3 py-2 text-sm msa-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Slug URL (Opsional)
                  </label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="msa-s5"
                    className="w-full px-3 py-2 text-sm msa-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Subjudul / Musim
                  </label>
                  <input
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="Tingkat SMP/MTs Se-Kabupaten"
                    className="w-full px-3 py-2 text-sm msa-input"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Format Bagan
                  </label>
                  <CustomSelect
                    value={form.format}
                    onChange={(v) => setForm({ ...form, format: v })}
                    className="w-full"
                    options={[
                      { value: 'single_elim', label: 'Single Elimination' },
                      { value: 'double_elim', label: 'Double Elimination' },
                      { value: 'group_playoff', label: 'Fase Grup + Playoff' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Layout Bagan
                  </label>
                  <CustomSelect
                    value={form.bracket_layout}
                    onChange={(v) => setForm({ ...form, bracket_layout: v })}
                    className="w-full"
                    options={[
                      { value: 'split', label: 'Split Kanan–Kiri (Final di Tengah)' },
                      { value: 'standard', label: 'Standar (Kiri → Kanan)' }
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Best-Of Default
                  </label>
                  <CustomSelect
                    value={form.default_best_of}
                    onChange={(v) => setForm({ ...form, default_best_of: Number(v) })}
                    className="w-full"
                    options={[
                      { value: 1, label: 'BO1' },
                      { value: 3, label: 'BO3' },
                      { value: 5, label: 'BO5' },
                      { value: 7, label: 'BO7' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/65 mb-1">
                    Status Awal
                  </label>
                  <CustomSelect
                    value={form.status}
                    onChange={(v) => setForm({ ...form, status: v })}
                    className="w-full"
                    options={[
                      { value: 'ongoing', label: 'Berlangsung (Publik)' },
                      { value: 'registration', label: 'Pendaftaran (Publik)' },
                      { value: 'draft', label: 'Draft (Tersembunyi)' }
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10 text-xs text-white/80">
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
                  <span>Proteksi Anti-Same-School (pisah Tim A & Tim B satu sekolah di babak awal)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.registration_open}
                    onChange={(e) => setForm({ ...form, registration_open: e.target.checked })}
                  />
                  <span>Buka Form Pendaftaran Mandiri Peserta (opsional)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs uppercase msa-btn-ghost"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs uppercase msa-btn-gold msa-cut-sm"
                >
                  Simpan & Buat
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
