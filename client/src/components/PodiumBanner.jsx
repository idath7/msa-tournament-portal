import React from 'react';
import { Trophy, Medal, Award, Crown } from 'lucide-react';

function PodiumCard({ rank, label, team, style }) {
  const Icon = rank === 1 ? Crown : rank <= 3 ? Medal : Award;
  return (
    <div
      className={`relative overflow-hidden border ${style.border} ${style.bg} msa-cut-sm flex flex-col justify-between`}
    >
      <div className={`h-1.5 w-full ${style.topBar}`} />
      <div className="p-4 flex items-center gap-3.5">
        <div className="relative shrink-0">
          <div
            className={`w-14 h-14 flex items-center justify-center overflow-hidden border ${style.emblemBorder} bg-[#0B0714]`}
          >
            {team?.logo_url ? (
              <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-1.5" />
            ) : (
              <Icon className={`w-6 h-6 ${style.text}`} />
            )}
          </div>
          <span
            className={`absolute -top-2 -left-2 w-6 h-6 flex items-center justify-center font-condensed text-base font-black ${style.badgeBg}`}
          >
            #{rank}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className={`text-[10px] font-extrabold uppercase tracking-[0.16em] ${style.text}`}>
            {label}
          </div>
          <div className="font-condensed text-2xl font-black text-white uppercase leading-none mt-1 truncate">
            {team ? team.name : 'MENUNGGU HASIL'}
          </div>
          {team?.institution && team.institution !== team.name && (
            <div className="text-[11px] text-white/55 truncate mt-1">{team.institution}</div>
          )}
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
      border: 'border-[#F7A600]/75',
      bg: 'bg-gradient-to-br from-[#F7A600]/20 via-[#1E1435] to-[#0E091A]',
      topBar: 'bg-gradient-to-r from-[#FDE047] via-[#F7A600] to-[#E5137E]',
      emblemBorder: 'border-[#F7A600]/60',
      badgeBg: 'bg-[#F7A600] text-[#120B20]',
      text: 'text-[#FFD447]'
    },
    2: {
      border: 'border-slate-300/45',
      bg: 'bg-gradient-to-br from-slate-200/12 via-[#1A122E] to-[#0E091A]',
      topBar: 'bg-gradient-to-r from-slate-100 to-slate-400',
      emblemBorder: 'border-slate-300/40',
      badgeBg: 'bg-slate-200 text-[#120B20]',
      text: 'text-slate-200'
    },
    3: {
      border: 'border-orange-400/50',
      bg: 'bg-gradient-to-br from-orange-500/14 via-[#1A122E] to-[#0E091A]',
      topBar: 'bg-gradient-to-r from-orange-300 to-orange-600',
      emblemBorder: 'border-orange-400/45',
      badgeBg: 'bg-orange-400 text-[#120B20]',
      text: 'text-orange-300'
    },
    4: {
      border: 'border-[#E5137E]/50',
      bg: 'bg-gradient-to-br from-[#6C0E67]/30 via-[#1A122E] to-[#0E091A]',
      topBar: 'bg-gradient-to-r from-[#F3767B] to-[#E5137E]',
      emblemBorder: 'border-[#E5137E]/50',
      badgeBg: 'bg-[#E5137E] text-white',
      text: 'text-[#F9A8D4]'
    }
  };

  return (
    <section className="mb-7 msa-panel-gold overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#6C0E67] border-b-2 border-[#F7A600]">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#FFD447]" />
          <h3 className="font-condensed text-xl font-black uppercase tracking-wider text-white">
            PODIUM RESMI JUARA {hasThirdPlace || podium.fourth ? '1 — 4' : 'TURNAMEN'}
          </h3>
        </div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#FFD447]">
          HALL OF CHAMPIONS
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <PodiumCard rank={1} label="Juara 1 • Champion" team={podium.first} style={styles[1]} />
        <PodiumCard rank={2} label="Juara 2 • Runner-Up" team={podium.second} style={styles[2]} />
        {podium.thirdJoint && podium.thirdJoint.length > 0 && !podium.third ? (
          <>
            <PodiumCard rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[0]} style={styles[3]} />
            <PodiumCard rank={3} label="Juara 3 Bersama" team={podium.thirdJoint[1]} style={styles[3]} />
          </>
        ) : (
          <>
            <PodiumCard rank={3} label="Juara 3 • Bronze" team={podium.third} style={styles[3]} />
            <PodiumCard rank={4} label="Peringkat 4" team={podium.fourth} style={styles[4]} />
          </>
        )}
      </div>
    </section>
  );
}
