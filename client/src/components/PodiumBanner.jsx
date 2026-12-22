import React from 'react';
import { Trophy, Medal, Award } from 'lucide-react';

function PodiumSlot({ rank, label, team, tone }) {
  const toneClasses = {
    gold: 'border-amber-400/60 bg-gradient-to-b from-amber-500/20 to-slate-900/90 text-amber-300',
    silver: 'border-slate-300/40 bg-gradient-to-b from-slate-400/15 to-slate-900/90 text-slate-200',
    bronze: 'border-orange-500/50 bg-gradient-to-b from-orange-500/15 to-slate-900/90 text-orange-300',
    fourth: 'border-indigo-400/40 bg-gradient-to-b from-indigo-500/15 to-slate-900/90 text-indigo-300'
  };
  const Icon = rank === 1 ? Trophy : rank <= 3 ? Medal : Award;

  return (
    <div className={`rounded-xl border p-3.5 flex items-center gap-3 ${toneClasses[tone]}`}>
      <div className="w-11 h-11 rounded-lg bg-slate-950/70 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
        {team?.logo_url ? (
          <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-1" />
        ) : (
          <Icon className="w-5 h-5" />
        )}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">{label}</div>
        <div className="font-condensed text-xl font-extrabold text-white truncate leading-tight">
          {team ? team.name : 'Menunggu Hasil'}
        </div>
        {team?.institution && team.institution !== team.name && (
          <div className="text-[11px] text-slate-400 truncate">{team.institution}</div>
        )}
      </div>
    </div>
  );
}

export default function PodiumBanner({ podium, hasThirdPlace = true }) {
  if (!podium) return null;
  const hasAny =
    podium.first || podium.second || podium.third || podium.fourth || (podium.thirdJoint?.length > 0);
  if (!hasAny) return null;

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/30 bg-slate-900/75 p-4 backdrop-blur">
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300">
          Podium Resmi Juara {hasThirdPlace || podium.fourth ? '1 – 4' : 'Turnamen'}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <PodiumSlot rank={1} label="Juara 1" team={podium.first} tone="gold" />
        <PodiumSlot rank={2} label="Juara 2" team={podium.second} tone="silver" />
        {podium.thirdJoint && podium.thirdJoint.length > 0 && !podium.third ? (
          <>
            <PodiumSlot rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[0]} tone="bronze" />
            <PodiumSlot rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[1]} tone="bronze" />
          </>
        ) : (
          <>
            <PodiumSlot rank={3} label="Juara 3" team={podium.third} tone="bronze" />
            <PodiumSlot rank={4} label="Juara 4" team={podium.fourth} tone="fourth" />
          </>
        )}
      </div>
    </div>
  );
}
