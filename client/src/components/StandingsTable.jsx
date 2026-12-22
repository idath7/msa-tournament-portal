import React from 'react';

export default function StandingsTable({ standings, advancePerGroup = 2 }) {
  const groupNames = Object.keys(standings || {}).sort();
  if (groupNames.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
        Belum ada pembagian grup atau pertandingan fase grup.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {groupNames.map((gName) => {
        const rows = standings[gName] || [];
        return (
          <div key={gName} className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
            <div className="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-condensed text-xl font-extrabold tracking-wider text-amber-300">
                GRUP {gName}
              </h3>
              <span className="text-[11px] text-emerald-400 font-semibold">
                Top {advancePerGroup} Lolos Playoff
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[11px] uppercase text-slate-400 bg-slate-950/50 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 text-left w-10">#</th>
                    <th className="py-2.5 px-3 text-left">Tim / Sekolah</th>
                    <th className="py-2.5 px-2 text-center">M</th>
                    <th className="py-2.5 px-2 text-center">W</th>
                    <th className="py-2.5 px-2 text-center">L</th>
                    <th className="py-2.5 px-2 text-center">Game</th>
                    <th className="py-2.5 px-2 text-center">GD</th>
                    <th className="py-2.5 px-3 text-right">Poin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {rows.map((r) => {
                    const qualified = r.rank <= advancePerGroup;
                    return (
                      <tr
                        key={r.teamId}
                        className={qualified ? 'bg-emerald-500/8' : 'hover:bg-slate-800/40'}
                      >
                        <td className="py-2.5 px-3 font-bold">
                          <span
                            className={`inline-flex w-6 h-6 rounded items-center justify-center text-xs ${
                              qualified
                                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {r.rank}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            {r.team?.logo_url ? (
                              <img
                                src={r.team.logo_url}
                                alt={r.team.short_name}
                                className="w-6 h-6 rounded object-contain bg-slate-950 p-0.5 shrink-0"
                              />
                            ) : (
                              <div
                                className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                                style={{ backgroundColor: r.team?.color || '#334155' }}
                              >
                                {(r.team?.short_name || '?').slice(0, 3)}
                              </div>
                            )}
                            <span className="font-condensed text-base font-bold text-white tracking-wide">
                              {r.team?.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-slate-300">{r.played}</td>
                        <td className="py-2.5 px-2 text-center text-emerald-400 font-semibold">{r.wins}</td>
                        <td className="py-2.5 px-2 text-center text-rose-400 font-semibold">{r.losses}</td>
                        <td className="py-2.5 px-2 text-center text-slate-300 font-mono text-xs">
                          {r.gameWins}-{r.gameLosses}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-xs text-slate-300">
                          {r.gameDiff > 0 ? `+${r.gameDiff}` : r.gameDiff}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-amber-300">{r.points}</td>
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
