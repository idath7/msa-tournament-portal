import React from 'react';
import { X, Calendar, Trophy, Users, Shield } from 'lucide-react';
import { formatSchedule } from '../api/client';

function RosterSide({ team, align = 'left' }) {
  const starters = (team?.players || []).filter((p) => p.is_starter).slice(0, 5);
  return (
    <div className="space-y-2">
      <div className={`flex items-center gap-2 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
        {team?.logo_url ? (
          <img src={team.logo_url} alt={team.name} className="w-10 h-10 rounded-lg object-contain bg-slate-950 p-1" />
        ) : (
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm"
            style={{ backgroundColor: team?.color || '#334155' }}
          >
            {team?.short_name || '?'}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-condensed text-2xl font-extrabold text-white leading-tight truncate">
            {team ? team.name : 'TBD'}
          </div>
          {team?.institution && (
            <div className="text-xs text-slate-400 truncate">{team.institution}</div>
          )}
        </div>
      </div>

      <div className="space-y-1.5 pt-2">
        {starters.length === 0 ? (
          <div className="text-xs text-slate-500 italic py-3 px-2 bg-slate-950/50 rounded-lg">
            Roster 5v5 belum diisi.
          </div>
        ) : (
          starters.map((p, idx) => (
            <div
              key={p.id || idx}
              className={`flex items-center gap-2.5 p-2 rounded-lg bg-slate-950/70 border border-slate-800 ${
                align === 'right' ? 'flex-row-reverse text-right' : ''
              }`}
            >
              <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
                {p.photo_url ? (
                  <img src={p.photo_url} alt={p.in_game_name} className="w-full h-full object-cover object-top" />
                ) : (
                  <Users className="w-4 h-4 text-slate-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">
                  {p.in_game_name}
                  {p.is_captain && (
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      CPT
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">{p.role || `Pemain ${idx + 1}`}</div>
              </div>
            </div>
          ))
        )}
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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
            <Shield className="w-4 h-4" />
            <span>{match.match_code}</span>
            <span className="text-slate-600">•</span>
            <span>{match.round_label}</span>
            <span className="text-slate-600">•</span>
            <span>BO{match.best_of}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Scoreboard Header */}
          <div className="rounded-xl bg-gradient-to-r from-indigo-950/70 via-slate-950 to-rose-950/70 border border-slate-800 p-4 flex flex-col items-center gap-2">
            <div className="flex items-center gap-6">
              <div className="text-4xl font-black text-white tabular-nums">{match.score_a}</div>
              <div className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-slate-800 text-amber-300 uppercase">
                {match.status === 'live'
                  ? 'LIVE'
                  : match.status === 'finished'
                  ? 'FINAL'
                  : match.status === 'walkover'
                  ? 'WALKOVER'
                  : 'VS'}
              </div>
              <div className="text-4xl font-black text-white tabular-nums">{match.score_b}</div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Hari {match.day_number} • {formatSchedule(match.scheduled_at)}
              </span>
              {match.mvp_name && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Trophy className="w-3.5 h-3.5" />
                  MVP: {match.mvp_name} {match.mvp_hero ? `(${match.mvp_hero})` : ''}
                </span>
              )}
            </div>
            {match.notes && <p className="text-xs text-slate-400 text-center">{match.notes}</p>}
          </div>

          {/* 5v5 Roster Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <RosterSide team={teamA} align="left" />
            <RosterSide team={teamB} align="right" />
          </div>
        </div>
      </div>
    </div>
  );
}
