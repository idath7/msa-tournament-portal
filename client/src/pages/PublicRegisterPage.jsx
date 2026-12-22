import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, Plus, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiFetch, uploadImage } from '../api/client';

const MLBB_ROLES = ['EXP', 'Jungle', 'Mid', 'Gold', 'Roam', 'Sub', 'Coach'];

function createEmptyPlayer(idx) {
  return {
    inGameName: '',
    fullName: '',
    gameId: '',
    gameServer: '',
    role: MLBB_ROLES[idx] || 'Sub',
    isStarter: idx < 5,
    isCaptain: idx === 0,
    photoUrl: ''
  };
}

export default function PublicRegisterPage() {
  const { slug } = useParams();
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [institution, setInstitution] = useState('');
  const [squadLabel, setSquadLabel] = useState('');
  const [shortName, setShortName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [captainContact, setCaptainContact] = useState('');
  const [players, setPlayers] = useState(() => Array.from({ length: 5 }, (_, i) => createEmptyPlayer(i)));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  useEffect(() => {
    apiFetch(`/api/public/tournaments/${encodeURIComponent(slug)}`)
      .then((d) => setTournament(d.tournament))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(`/api/public/tournaments/${encodeURIComponent(slug)}/upload/logos`, file, {
        maxSize: 512
      });
      setLogoUrl(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadPlayerPhoto = async (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(`/api/public/tournaments/${encodeURIComponent(slug)}/upload/players`, file, {
        maxSize: 800
      });
      setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, photoUrl: url } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const updatePlayer = (idx, field, value) => {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/public/tournaments/${encodeURIComponent(slug)}/register`, {
        method: 'POST',
        body: {
          institution,
          squadLabel,
          shortName,
          logoUrl,
          captainName,
          captainContact,
          players
        }
      });
      setDoneMsg(`${res.team.name} berhasil didaftarkan! Status saat ini menunggu verifikasi panitia.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-white/60">Memuat form...</div>;
  }

  if (!tournament || !tournament.registration_open) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="w-12 h-12 text-[#F7A600] mb-3" />
        <h2 className="font-condensed text-3xl font-black uppercase text-white">Pendaftaran Mandiri Ditutup</h2>
        <p className="text-sm text-white/55 mt-1 max-w-md">
          Pendaftaran online untuk turnamen ini saat ini ditutup atau dikelola langsung oleh panitia.
        </p>
        <Link to={`/t/${slug}`} className="mt-4 px-5 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm">
          Kembali ke Bagan Turnamen
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="msa-stripe-bar" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link
          to={`/t/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-[#FFD447] mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke {tournament.name}
        </Link>

        <div className="msa-panel-gold overflow-hidden msa-cut">
          <div className="px-6 py-4 bg-[#6C0E67] border-b-2 border-[#F7A600]">
            <h1 className="font-condensed text-3xl font-black uppercase tracking-wide text-white">
              FORM PENDAFTARAN TIM — {tournament.name}
            </h1>
            <p className="text-xs text-white/80 mt-0.5">
              Sekolah yang mengirim lebih dari 1 tim cukup isi kolom <b>Label Tim</b> (<code>A</code>, <code>B</code>, dst.) agar otomatis dipisah di babak awal.
            </p>
          </div>

          <div className="p-6">
            {doneMsg ? (
              <div className="border border-emerald-500/40 bg-emerald-500/10 p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <div className="text-emerald-200 font-bold">{doneMsg}</div>
                <Link
                  to={`/t/${slug}`}
                  className="inline-flex px-5 py-2.5 text-xs uppercase msa-btn-gold msa-cut-sm"
                >
                  Lihat Halaman Turnamen
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="border border-[#E5137E] bg-[#E5137E]/15 px-4 py-3 text-xs text-pink-200">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FFD447] mb-1">
                      Nama Sekolah / Instansi *
                    </label>
                    <input
                      required
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Contoh: SMPN 1 PUGER"
                      className="w-full px-3 py-2 text-sm msa-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1">
                      Label Tim (Opsional)
                    </label>
                    <input
                      value={squadLabel}
                      onChange={(e) => setSquadLabel(e.target.value)}
                      placeholder="Kosong / A / B"
                      className="w-full px-3 py-2 text-sm msa-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1">
                      Singkatan / Tag
                    </label>
                    <input
                      value={shortName}
                      onChange={(e) => setShortName(e.target.value)}
                      placeholder="Misal: PGR-A"
                      className="w-full px-3 py-2 text-sm msa-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1">
                      Nama Kapten / Pembina *
                    </label>
                    <input
                      required
                      value={captainName}
                      onChange={(e) => setCaptainName(e.target.value)}
                      placeholder="Nama penanggung jawab"
                      className="w-full px-3 py-2 text-sm msa-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1">
                      No. WhatsApp (Privat Panitia) *
                    </label>
                    <input
                      required
                      value={captainContact}
                      onChange={(e) => setCaptainContact(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3 py-2 text-sm msa-input"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {logoUrl && (
                    <img src={logoUrl} alt="Logo" className="w-14 h-14 object-contain bg-[#0B0714] p-1 border border-[#F7A600]/50" />
                  )}
                  <label className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase msa-btn-ghost cursor-pointer">
                    <Upload className="w-4 h-4 text-[#F7A600]" />
                    {logoUrl ? 'Ganti Logo Sekolah' : 'Upload Logo Sekolah/Tim'}
                    <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
                  </label>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <h2 className="font-condensed text-2xl font-black uppercase text-[#FFD447]">
                      DAFTAR PEMAIN RESMI (5 INTI + OPSIONAL CADANGAN)
                    </h2>
                    {players.length < 8 && (
                      <button
                        type="button"
                        onClick={() => setPlayers((p) => [...p, createEmptyPlayer(p.length)])}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs uppercase msa-btn-ghost"
                      >
                        <Plus className="w-3.5 h-3.5" /> Cadangan
                      </button>
                    )}
                  </div>

                  {players.map((p, idx) => (
                    <div
                      key={idx}
                      className="border border-white/10 bg-[#0B0714]/80 p-3 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center"
                    >
                      <div className="sm:col-span-2">
                        <div className="text-[10px] font-bold uppercase text-[#FFD447] mb-1">
                          {idx < 5 ? `Inti #${idx + 1}` : `Cadangan #${idx - 4}`} — Nickname (IGN) *
                        </div>
                        <input
                          required
                          value={p.inGameName}
                          onChange={(e) => updatePlayer(idx, 'inGameName', e.target.value)}
                          placeholder="Nickname MLBB"
                          className="w-full px-2.5 py-1.5 text-xs msa-input"
                        />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-white/50 mb-1">Nama Asli</div>
                        <input
                          value={p.fullName}
                          onChange={(e) => updatePlayer(idx, 'fullName', e.target.value)}
                          placeholder="Nama siswa"
                          className="w-full px-2.5 py-1.5 text-xs msa-input"
                        />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-white/50 mb-1">ID (Server)</div>
                        <div className="flex gap-1">
                          <input
                            value={p.gameId}
                            onChange={(e) => updatePlayer(idx, 'gameId', e.target.value)}
                            placeholder="User ID"
                            className="w-2/3 px-2 py-1.5 text-xs msa-input"
                          />
                          <input
                            value={p.gameServer}
                            onChange={(e) => updatePlayer(idx, 'gameServer', e.target.value)}
                            placeholder="Srv"
                            className="w-1/3 px-2 py-1.5 text-xs msa-input"
                          />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-white/50 mb-1">Role</div>
                        <select
                          value={p.role}
                          onChange={(e) => updatePlayer(idx, 'role', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs msa-input"
                        >
                          {MLBB_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 sm:pt-4">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] uppercase msa-btn-ghost cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#F7A600]" />
                          {p.photoUrl ? 'Foto ✓' : 'Foto'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadPlayerPhoto(idx, e)}
                            className="hidden"
                          />
                        </label>
                        {idx >= 5 && (
                          <button
                            type="button"
                            onClick={() => setPlayers((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 text-[#F472B6] hover:bg-[#E5137E]/20"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 text-sm uppercase msa-btn-gold msa-cut-sm"
                >
                  {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran Resmi'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
