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
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Cari nama sekolah, tim, atau nickname pemain..."
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
          Tidak ada tim ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((team) => {
            const starters = (team.players || []).filter((p) => p.is_starter).slice(0, 5);
            const subs = (team.players || []).filter((p) => !p.is_starter);
            return (
              <div
                key={team.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden flex flex-col"
              >
                <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center gap-3">
                  {team.logo_url ? (
                    <img
                      src={team.logo_url}
                      alt={team.name}
                      className="w-12 h-12 rounded-xl object-contain bg-slate-900 p-1 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-white shrink-0"
                      style={{ backgroundColor: team.color || '#334155' }}
                    >
                      {team.short_name}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-condensed text-2xl font-extrabold text-white leading-tight truncate">
                        {team.name}
                      </h4>
                      {team.squad_label && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-300 border border-indigo-400/30">
                          TIM {team.squad_label}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5" /> Resmi
                      </span>
                      {team.group_name && <span>• Grup {team.group_name}</span>}
                      <span>• Seed #{team.seed_order}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 space-y-2 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Roster Inti (5v5)
                  </div>
                  {starters.length === 0 ? (
                    <div className="text-xs text-slate-500 italic py-2">Roster belum diisi.</div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5">
                      {starters.map((p, idx) => (
                        <div
                          key={p.id || idx}
                          className="rounded-lg bg-slate-950/80 border border-slate-800 overflow-hidden text-center"
                        >
                          <div className="aspect-[3/4] bg-slate-800/80 flex items-center justify-center overflow-hidden">
                            {p.photo_url ? (
                              <img
                                src={p.photo_url}
                                alt={p.in_game_name}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <Users className="w-5 h-5 text-slate-600" />
                            )}
                          </div>
                          <div className="p-1">
                            <div className="text-[11px] font-bold text-white truncate" title={p.in_game_name}>
                              {p.in_game_name}
                            </div>
                            <div className="text-[9px] text-amber-300/90 truncate">{p.role || `P${idx + 1}`}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {subs.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Cadangan / Coach
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {subs.map((s) => (
                          <span
                            key={s.id}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300"
                          >
                            {s.in_game_name} {s.role ? `(${s.role})` : ''}
                          </span>
                        ))}
                      </div>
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
