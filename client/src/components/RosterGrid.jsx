import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';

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
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari sekolah, tim, atau IGN pemain..."
            className="w-full pl-8 pr-3 py-1.5 text-xs msa-input"
          />
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {filtered.length} / {(teams || []).length} tim
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="msa-panel p-8 text-center text-slate-400 text-xs">
          Tidak ada tim yang cocok dengan pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {filtered.map((team) => {
            const starters = Array.from({ length: 5 }, (_, idx) => {
              const list = (team.players || []).filter((p) => p.is_starter);
              return list[idx] || null;
            });
            const hasAnyStarter = (team.players || []).some((p) => p.is_starter);
            const subs = (team.players || []).filter((p) => !p.is_starter);

            return (
              <div key={team.id} className="msa-panel overflow-hidden flex flex-col hover:border-slate-600 transition-colors">
                {/* Compact Dark Header */}
                <div className="px-3 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-md bg-slate-950 border border-slate-700/80 flex items-center justify-center overflow-hidden shrink-0"
                      style={team.color ? { borderColor: `${team.color}66` } : undefined}
                    >
                      {team.logo_url ? (
                        <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-0.5" />
                      ) : (
                        <span
                          className={`font-condensed font-black text-slate-200 leading-none whitespace-nowrap ${
                            (team.short_name || '').length > 4 ? 'text-[10px]' : 'text-xs'
                          }`}
                        >
                          {(team.short_name || '?').slice(0, 5)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-100 leading-tight truncate" title={team.name}>
                        {team.name}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
                        {team.group_name && <span>Grup {team.group_name}</span>}
                        {team.group_name && <span className="text-slate-600">•</span>}
                        <span>Seed #{team.seed_order}</span>
                      </div>
                    </div>
                  </div>
                  {team.squad_label && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-[10px] font-semibold shrink-0">
                      {team.squad_label}
                    </span>
                  )}
                </div>

                {/* Compact 5-Player Grid */}
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  {!hasAnyStarter ? (
                    <div className="text-[11px] text-slate-500 py-5 text-center rounded-md bg-slate-950/60 border border-dashed border-slate-800">
                      Line-up 5 pemain belum diisi.
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5">
                      {starters.map((p, idx) => (
                        <div
                          key={p?.id || idx}
                          className="rounded-md bg-slate-950/80 border border-slate-800 overflow-hidden"
                        >
                          <div className="aspect-[4/5] msa-player-gold-bg flex items-end justify-center overflow-hidden relative">
                            {p?.photo_url ? (
                              <img
                                src={p.photo_url}
                                alt={p.in_game_name}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <Users className="w-4 h-4 text-slate-600 mb-2.5" />
                            )}
                            {p?.is_captain && (
                              <span className="absolute top-0.5 left-0.5 px-1 rounded-sm bg-amber-400 text-slate-950 text-[8px] font-black">
                                C
                              </span>
                            )}
                          </div>
                          <div className="px-1 py-1 text-center bg-slate-900/90 border-t border-slate-800/80">
                            <div
                              className="text-[10px] font-bold text-slate-100 truncate leading-tight"
                              title={p?.in_game_name || ''}
                            >
                              {p ? p.in_game_name : `P${idx + 1}`}
                            </div>
                            <div className="text-[8.5px] font-mono text-amber-300/85 uppercase truncate">
                              {p?.role || '—'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {subs.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-800/80 flex flex-wrap items-center gap-1">
                      <span className="text-[9.5px] font-mono uppercase text-slate-500 mr-1">
                        SUB:
                      </span>
                      {subs.map((s) => (
                        <span
                          key={s.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                        >
                          {s.in_game_name}{s.role ? ` · ${s.role}` : ''}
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
