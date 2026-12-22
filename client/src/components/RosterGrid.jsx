import React, { useMemo, useState } from 'react';
import { Search, Users, ShieldCheck } from 'lucide-react';

export default function RosterGrid({ teams }) {
  const [queryText, setQueryText] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return teams || [];
    return (teams || []).filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.institution || '').toLowerCase().includes(q) ||
        (t.players || []).some((p) => (p.in_game_name || '').toLowerCase().includes(q))
    );
  }, [teams, queryText]);

  return (
    <div className="space-y-5">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#F7A600] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Cari nama sekolah, skuad, atau IGN pemain..."
          className="w-full pl-10 pr-3 py-2.5 text-sm msa-input"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="msa-panel p-8 text-center text-white/50 text-sm">
          Tidak ada tim ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((team) => {
            const starters = Array.from({ length: 5 }, (_, idx) => {
              const list = (team.players || []).filter((p) => p.is_starter);
              return list[idx] || null;
            });
            const hasAnyStarter = (team.players || []).some((p) => p.is_starter);
            const subs = (team.players || []).filter((p) => !p.is_starter);

            return (
              <div key={team.id} className="msa-panel overflow-hidden flex flex-col msa-cut-sm">
                {/* Signature Broadcast White Ribbon Top Header */}
                <div className="msa-white-ribbon px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 bg-[#140D24] border-2 border-[#F7A600] flex items-center justify-center overflow-hidden shrink-0">
                      {team.logo_url ? (
                        <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-1" />
                      ) : (
                        <span className="font-condensed text-lg font-black text-[#FFD447]">
                          {team.short_name}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-condensed text-2xl font-black text-[#0F5A02] uppercase leading-none truncate">
                        {team.name}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] font-bold text-[#143536]/75 mt-0.5 uppercase">
                        <span className="inline-flex items-center gap-0.5 text-[#0F5A02]">
                          <ShieldCheck className="w-3 h-3" /> RESMI
                        </span>
                        {team.group_name && <span>• GRUP {team.group_name}</span>}
                        <span>• SEED #{team.seed_order}</span>
                      </div>
                    </div>
                  </div>
                  {team.squad_label && (
                    <span className="px-2 py-0.5 bg-[#6C0E67] text-[#FFD447] font-condensed text-sm font-black uppercase shrink-0">
                      TIM {team.squad_label}
                    </span>
                  )}
                </div>

                {/* 5v5 Warm Gold Player Cards (Signature MSA Roster Graphic) */}
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  {!hasAnyStarter ? (
                    <div className="text-xs text-white/40 italic py-6 text-center bg-[#0B0714] border border-white/10">
                      Line-up 5 pemain inti belum dilengkapi panitia.
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5">
                      {starters.map((p, idx) => (
                        <div
                          key={p?.id || idx}
                          className="bg-[#0B0714] border border-[#F7A600]/30 overflow-hidden"
                        >
                          <div className="aspect-[3/4] msa-player-gold-bg flex items-end justify-center overflow-hidden relative">
                            {p?.photo_url ? (
                              <img
                                src={p.photo_url}
                                alt={p.in_game_name}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <Users className="w-5 h-5 text-[#120B20]/40 mb-3" />
                            )}
                            {p?.is_captain && (
                              <span className="absolute top-0.5 left-0.5 px-1 bg-[#E5137E] text-white text-[8px] font-black">
                                C
                              </span>
                            )}
                          </div>
                          <div className="px-1 py-1 text-center bg-[#140D24] border-t border-[#F7A600]/40">
                            <div
                              className="font-condensed text-sm font-black text-white uppercase truncate leading-none"
                              title={p?.in_game_name || ''}
                            >
                              {p ? p.in_game_name : `P${idx + 1}`}
                            </div>
                            <div className="text-[9px] font-bold text-[#FFD447] uppercase truncate">
                              {p?.role || '—'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {subs.length > 0 && (
                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/45 mr-1">
                        SUB / COACH:
                      </span>
                      {subs.map((s) => (
                        <span
                          key={s.id}
                          className="text-[11px] px-2 py-0.5 bg-[#0B0714] border border-white/10 text-white/80 font-semibold"
                        >
                          {s.in_game_name} {s.role ? `(${s.role})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
