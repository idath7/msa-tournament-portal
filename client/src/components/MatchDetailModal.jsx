import React from 'react';
import { X, Calendar, Trophy, Users } from 'lucide-react';
import { formatSchedule } from '../api/client';

function MatchRosterColumn({ team, side }) {
  const starters = Array.from({ length: 5 }, (_, idx) => {
    const list = (team?.players || []).filter((p) => p.is_starter);
    return list[idx] || null;
  });

  return (
    <div className="space-y-2.5">
      <div className={`flex items-center gap-2.5 ${side === 'B' ? 'flex-row-reverse text-right' : ''}`}>
        <div
          className={`w-9 h-9 rounded-md border flex items-center justify-center overflow-hidden bg-slate-950 shrink-0 ${
            side === 'A' ? 'border-blue-500/60' : 'border-rose-500/60'
          }`}
        >
          {team?.logo_url ? (
            <img src={team.logo_url} alt={team.name} className="w-full h-full object-contain p-0.5" />
          ) : (
            <span className="font-condensed text-base font-black text-white">
              {team?.short_name || '?'}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div
            className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${
              side === 'A' ? 'text-blue-400' : 'text-rose-400'
            }`}
          >
            {side === 'A' ? 'Blue Side' : 'Red Side'}
          </div>
          <div className="font-bold text-base text-slate-100 leading-tight truncate">
            {team ? team.name : 'TBD'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {starters.map((p, idx) => (
          <div key={p?.id || idx} className="rounded-md bg-slate-950 border border-slate-800 overflow-hidden">
            <div className="aspect-[4/5] msa-player-gold-bg flex items-end justify-center overflow-hidden relative">
              {p?.photo_url ? (
                <img
                  src={p.photo_url}
                  alt={p.in_game_name}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Users className="w-5 h-5 text-slate-600 mb-3" />
              )}
              {p?.is_captain && (
                <span className="absolute top-0.5 left-0.5 px-1 rounded-sm bg-amber-400 text-slate-950 text-[8px] font-black">
                  C
                </span>
              )}
            </div>
            <div className="px-1 py-1 text-center bg-slate-900 border-t border-slate-800">
              <div className="text-[10px] font-bold text-slate-100 truncate leading-tight">
                {p ? p.in_game_name : `P${idx + 1}`}
              </div>
              <div className="text-[8.5px] font-mono text-amber-300/85 uppercase truncate">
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
  const isLive = match.status === 'live';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 msa-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto msa-panel border-slate-700 msa-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="msa-vs-split-bar" />
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
            <span className="text-amber-400 font-bold">{match.match_code}</span>
            <span className="text-slate-600">•</span>
            <span className="font-semibold text-slate-100">{match.round_label}</span>
            <span className="text-slate-600">•</span>
            <span>BO{match.best_of}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Compact Scoreboard */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3.5 flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-6">
              <div className="font-condensed text-5xl font-black text-white tabular-nums leading-none">
                {match.score_a}
              </div>
              <span
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold uppercase tracking-wider ${
                  isLive
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 border border-slate-700 text-slate-200'
                }`}
              >
                {isLive
                  ? 'LIVE'
                  : match.status === 'finished'
                  ? 'FINAL'
                  : match.status === 'walkover'
                  ? 'WO'
                  : 'VS'}
              </span>
              <div className="font-condensed text-5xl font-black text-white tabular-nums leading-none">
                {match.score_b}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400 font-mono">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-amber-400" />
                Hari {match.day_number} • {formatSchedule(match.scheduled_at)}
              </span>
              {match.mvp_name && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Trophy className="w-3 h-3" />
                  MVP: {match.mvp_name}{match.mvp_hero ? ` (${match.mvp_hero})` : ''}
                </span>
              )}
            </div>
            {match.notes && <p className="text-[11px] text-slate-400 text-center">{match.notes}</p>}
          </div>

          {/* 5v5 Line-Up */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MatchRosterColumn team={teamA} side="A" />
            <MatchRosterColumn team={teamB} side="B" />
          </div>
        </div>
      </div>
    </div>
  );
}
