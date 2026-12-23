import React from 'react';

export default function StandingsTable({ standings, advancePerGroup = 2 }) {
  const groupNames = Object.keys(standings || {}).sort();
  if (groupNames.length === 0) {
    return (
      <div className="msa-panel p-8 text-center text-slate-400 text-xs">
        Belum ada pembagian grup atau pertandingan fase grup.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
      {groupNames.map((gName) => {
        const rows = standings[gName] || [];
        return (
          <div key={gName} className="msa-panel overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                Grup {gName}
              </h3>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-300 border border-emerald-500/25">
                Top {advancePerGroup} Lolos
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-[10px] font-mono uppercase text-slate-400 bg-slate-950/60 border-b border-slate-800/80">
                  <tr>
                    <th className="py-2 px-2.5 text-left w-9">#</th>
                    <th className="py-2 px-2.5 text-left">Tim</th>
                    <th className="py-2 px-2 text-center">M</th>
                    <th className="py-2 px-2 text-center">W</th>
                    <th className="py-2 px-2 text-center">L</th>
                    <th className="py-2 px-2 text-center">Game</th>
                    <th className="py-2 px-2 text-center">GD</th>
                    <th className="py-2 px-3 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {rows.map((r) => {
                    const qualified = r.rank <= advancePerGroup;
                    return (
                      <tr
                        key={r.teamId}
                        className={`transition-colors ${
                          qualified
                            ? 'bg-emerald-500/[0.05] hover:bg-emerald-500/[0.09]'
                            : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2 px-2.5">
                          <span
                            className={`inline-flex w-5 h-5 rounded items-center justify-center font-mono text-[11px] font-bold ${
                              qualified
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                : 'bg-slate-800/70 text-slate-400'
                            }`}
                          >
                            {r.rank}
                          </span>
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            {r.team?.logo_url ? (
                              <img
                                src={r.team.logo_url}
                                alt={r.team.short_name}
                                className="w-5 h-5 rounded-sm object-contain bg-slate-950 p-0.5 shrink-0 border border-slate-800"
                              />
                            ) : (
                              <div
                                className="w-5 h-5 rounded-sm flex items-center justify-center font-mono text-[9px] font-bold text-white shrink-0"
                                style={{ backgroundColor: r.team?.color || '#334155' }}
                              >
                                {(r.team?.short_name || '?').slice(0, 3)}
                              </div>
                            )}
                            <span className="font-semibold text-slate-100 truncate">
                              {r.team?.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center text-slate-400 font-mono tabular-nums">{r.played}</td>
                        <td className="py-2 px-2 text-center text-emerald-400 font-mono font-semibold tabular-nums">{r.wins}</td>
                        <td className="py-2 px-2 text-center text-rose-400 font-mono font-semibold tabular-nums">{r.losses}</td>
                        <td className="py-2 px-2 text-center text-slate-400 font-mono tabular-nums">
                          {r.gameWins}-{r.gameLosses}
                        </td>
                        <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-300">
                          {r.gameDiff > 0 ? `+${r.gameDiff}` : r.gameDiff}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-sm text-amber-300 tabular-nums">
                          {r.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
