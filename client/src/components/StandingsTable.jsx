import React from 'react';

export default function StandingsTable({ standings, advancePerGroup = 2 }) {
  const groupNames = Object.keys(standings || {}).sort();
  if (groupNames.length === 0) {
    return (
      <div className="msa-panel p-8 text-center text-white/50 text-sm">
        Belum ada pembagian grup atau pertandingan fase grup.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {groupNames.map((gName) => {
        const rows = standings[gName] || [];
        return (
          <div key={gName} className="msa-panel overflow-hidden msa-cut-sm">
            <div className="px-4 py-2.5 bg-[#6C0E67] border-b-2 border-[#F7A600] flex items-center justify-between">
              <h3 className="font-condensed text-2xl font-black uppercase tracking-wider text-white">
                KLASEMEN // GRUP {gName}
              </h3>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-[#0F5A02] text-[#86EFAC] border border-emerald-400/40">
                TOP {advancePerGroup} LOLOS PLAYOFF
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-white/55 bg-[#0B0714] border-b border-white/10">
                  <tr>
                    <th className="py-2.5 px-3 text-left w-10">#</th>
                    <th className="py-2.5 px-3 text-left">Sekolah / Tim</th>
                    <th className="py-2.5 px-2 text-center">M</th>
                    <th className="py-2.5 px-2 text-center">W</th>
                    <th className="py-2.5 px-2 text-center">L</th>
                    <th className="py-2.5 px-2 text-center">Game</th>
                    <th className="py-2.5 px-2 text-center">GD</th>
                    <th className="py-2.5 px-3 text-right">Poin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rows.map((r) => {
                    const qualified = r.rank <= advancePerGroup;
                    return (
                      <tr
                        key={r.teamId}
                        className={
                          qualified
                            ? 'bg-emerald-500/10 border-l-4 border-l-emerald-400'
                            : 'hover:bg-white/[0.04]'
                        }
                      >
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex w-6 h-6 items-center justify-center font-condensed text-base font-black ${
                              qualified
                                ? 'bg-[#F7A600] text-[#120B20]'
                                : 'bg-white/10 text-white/60'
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
                                className="w-6 h-6 object-contain bg-[#0B0714] p-0.5 shrink-0 border border-white/10"
                              />
                            ) : (
                              <div
                                className="w-6 h-6 flex items-center justify-center font-condensed text-xs font-black text-white shrink-0"
                                style={{ backgroundColor: r.team?.color || '#382985' }}
                              >
                                {(r.team?.short_name || '?').slice(0, 3)}
                              </div>
                            )}
                            <span className="font-condensed text-xl font-black text-white uppercase tracking-wide">
                              {r.team?.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-white/75 font-mono text-xs">{r.played}</td>
                        <td className="py-2.5 px-2 text-center text-emerald-400 font-bold">{r.wins}</td>
                        <td className="py-2.5 px-2 text-center text-[#F472B6] font-bold">{r.losses}</td>
                        <td className="py-2.5 px-2 text-center text-white/75 font-mono text-xs">
                          {r.gameWins}-{r.gameLosses}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-xs text-white/75">
                          {r.gameDiff > 0 ? `+${r.gameDiff}` : r.gameDiff}
                        </td>
                        <td className="py-2.5 px-3 text-right font-condensed text-2xl font-black text-[#FFD447]">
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
