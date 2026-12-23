import React from 'react';
import { Trophy, Medal, Award, Crown } from 'lucide-react';

function PodiumCard({ rank, label, team, style }) {
  const Icon = rank === 1 ? Crown : rank <= 3 ? Medal : Award;
  return (
    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border ${style.border} ${style.bg} min-w-0`}>
      <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${style.emblemBorder} bg-slate-950/80 relative`}>
        {team?.logo_url ? (
          <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-1" />
        ) : (
          <Icon className={`w-4 h-4 ${style.text}`} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={`px-1 py-0.2 rounded text-[9px] font-bold font-mono ${style.badgeBg}`}>#{rank}</span>
          <span className={`text-[10px] font-semibold uppercase tracking-wide truncate ${style.text}`}>{label}</span>
        </div>
        <div className="text-sm font-bold text-slate-100 truncate leading-tight mt-0.5">
          {team ? team.name : 'Menunggu Hasil'}
        </div>
      </div>
    </div>
  );
}

export default function PodiumBanner({ podium, hasThirdPlace = true }) {
  if (!podium) return null;
  const hasAny =
    podium.first || podium.second || podium.third || podium.fourth || (podium.thirdJoint?.length > 0);
  if (!hasAny) return null;

  const styles = {
    1: {
      border: 'border-amber-500/40',
      bg: 'bg-amber-500/[0.06]',
      emblemBorder: 'border-amber-400/40',
      badgeBg: 'bg-amber-400 text-slate-950',
      text: 'text-amber-300'
    },
    2: {
      border: 'border-slate-400/30',
      bg: 'bg-slate-400/[0.05]',
      emblemBorder: 'border-slate-300/30',
      badgeBg: 'bg-slate-200 text-slate-950',
      text: 'text-slate-300'
    },
    3: {
      border: 'border-orange-400/30',
      bg: 'bg-orange-500/[0.05]',
      emblemBorder: 'border-orange-400/35',
      badgeBg: 'bg-orange-400 text-slate-950',
      text: 'text-orange-300'
    },
    4: {
      border: 'border-rose-400/25',
      bg: 'bg-rose-500/[0.04]',
      emblemBorder: 'border-rose-400/30',
      badgeBg: 'bg-rose-500/90 text-white',
      text: 'text-rose-300'
    }
  };

  return (
    <section className="mb-4 msa-panel px-3 py-2.5 flex flex-col lg:flex-row lg:items-center gap-2.5">
      <div className="flex items-center gap-2 shrink-0 pr-2 lg:border-r lg:border-slate-800">
        <Trophy className="w-4 h-4 text-amber-400" />
        <span className="text-xs font-bold uppercase tracking-wider text-slate-200 whitespace-nowrap">
          Podium {hasThirdPlace || podium.fourth ? '1–4' : 'Turnamen'}
        </span>
      </div>

      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <PodiumCard rank={1} label="Juara 1" team={podium.first} style={styles[1]} />
        <PodiumCard rank={2} label="Juara 2" team={podium.second} style={styles[2]} />
        {podium.thirdJoint && podium.thirdJoint.length > 0 && !podium.third ? (
          <>
            <PodiumCard rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[0]} style={styles[3]} />
            <PodiumCard rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[1]} style={styles[3]} />
          </>
        ) : (
          <>
            <PodiumCard rank={3} label="Juara 3" team={podium.third} style={styles[3]} />
            <PodiumCard rank={4} label="Peringkat 4" team={podium.fourth} style={styles[4]} />
          </>
        )}
      </div>
    </section>
  );
}
