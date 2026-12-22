import React from 'react';
import { X, Calendar, Trophy, Users } from 'lucide-react';
import { formatSchedule } from '../api/client';

function MatchRosterColumn({ team, side }) {
  const starters = Array.from({ length: 5 }, (_, idx) => {
    const list = (team?.players || []).filter((p) => p.is_starter);
    return list[idx] || null;
  });

  return (
    <div className="space-y-3">
      <div className={`flex items-center gap-3 ${side === 'B' ? 'flex-row-reverse text-right' : ''}`}>
        <div
          className={`w-12 h-12 border-2 flex items-center justify-center overflow-hidden bg-[#090612] shrink-0 ${
            side === 'A' ? 'border-[#1D63FF]' : 'border-[#E5137E]'
          }`}
        >
          {team?.logo_url ? (
            <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-1" />
          ) : (
            <span className="font-condensed text-xl font-black text-white">
              {team?.short_name || '?'}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div
            className={`text-[10px] font-extrabold uppercase tracking-[0.16em] ${
              side === 'A' ? 'text-[#60A5FA]' : 'text-[#F472B6]'
            }`}
          >
            {side === 'A' ? 'BLUE SIDE' : 'RED SIDE'}
          </div>
          <div className="font-condensed text-3xl font-black uppercase text-white leading-none truncate">
            {team ? team.name : 'TBD'}
          </div>
        </div>
      </div>

      {/* Signature MSA 5-Column Warm Gold Player Cards */}
      <div className="grid grid-cols-5 gap-1.5">
        {starters.map((p, idx) => (
          <div key={p?.id || idx} className="bg-[#0B0714] border border-[#F7A600]/35 overflow-hidden">
            <div className="aspect-[3/4] msa-player-gold-bg flex items-end justify-center overflow-hidden relative">
              {p?.photo_url ? (
                <img
                  src={p.photo_url}
                  alt={p.in_game_name}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Users className="w-6 h-6 text-[#120B20]/40 mb-4" />
              )}
              {p?.is_captain && (
                <span className="absolute top-1 left-1 px-1 bg-[#6C0E67] text-[#FFD447] text-[8px] font-black">
                  CPT
                </span>
              )}
            </div>
            <div className="px-1 py-1.5 text-center bg-[#140D24] border-t border-[#F7A600]/40">
              <div className="font-condensed text-sm font-black text-white uppercase truncate leading-none">
                {p ? p.in_game_name : `SLOT ${idx + 1}`}
              </div>
              <div className="text-[9px] font-bold text-[#FFD447] uppercase truncate mt-0.5">
                {p?.role || '—'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MatchDetailModal({ match, teamsById, onClose }) {
  if (!match) return null;
  const teamA = match.team_a_id ? teamsById.get(match.team_a_id) : null;
  const teamB = match.team_b_id ? teamsById.get(match.team_b_id) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto msa-panel-gold msa-cut"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="msa-stripe-bar" />
        <div className="flex items-center justify-between px-5 py-3 bg-[#6C0E67] border-b border-[#F7A600]/50">
          <div className="flex items-center gap-2 font-condensed text-xl font-black uppercase tracking-wider text-white">
            <span className="text-[#FFD447] font-mono text-sm">{match.match_code}</span>
            <span className="opacity-40">//</span>
            <span>{match.round_label}</span>
            <span className="opacity-40">//</span>
            <span>BEST OF {match.best_of}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-black/30 hover:bg-black/60 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Scoreboard Banner */}
          <div className="border border-white/10 bg-[#0B0714] overflow-hidden">
            <div className="p-5 flex flex-col items-center gap-2">
              <div className="flex items-center gap-8">
                <div className="font-condensed text-6xl font-black text-white tabular-nums leading-none">
                  {match.score_a}
                </div>
                <div className="msa-skew px-4 py-1.5 bg-[#E5137E] border-b-2 border-[#F7A600]">
                  <span className="msa-unskew block font-condensed text-2xl font-black tracking-widest text-white">
                    {match.status === 'live'
                      ? 'LIVE NOW'
                      : match.status === 'finished'
                      ? 'FINAL'
                      : match.status === 'walkover'
                      ? 'WALKOVER'
                      : 'VS'}
                  </span>
                </div>
                <div className="font-condensed text-6xl font-black text-white tabular-nums leading-none">
                  {match.score_b}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/60 mt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#F7A600]" />
                  HARI {match.day_number} • {formatSchedule(match.scheduled_at)}
                </span>
                {match.mvp_name && (
                  <span className="inline-flex items-center gap-1.5 text-[#FFD447] font-bold">
                    <Trophy className="w-3.5 h-3.5" />
                    MVP: {match.mvp_name} {match.mvp_hero ? `(${match.mvp_hero})` : ''}
                  </span>
                )}
              </div>
              {match.notes && <p className="text-xs text-white/55 text-center">{match.notes}</p>}
            </div>
            <div className="msa-vs-split-bar" />
          </div>

          {/* 5v5 Official Line-Up */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MatchRosterColumn team={teamA} side="A" />
            <MatchRosterColumn team={teamB} side="B" />
          </div>
        </div>
      </div>
    </div>
  );
}
