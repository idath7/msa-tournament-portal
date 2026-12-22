import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Columns2, ArrowRight, Trophy, Medal } from 'lucide-react';
import { formatSchedule } from '../api/client';

function TeamRow({ team, placeholder, score, isWinner, isLoser, isHighlighted, onTeamClick }) {
  const label = team ? team.name : placeholder || 'TBD';
  const isBye = !team && placeholder === 'BYE';

  return (
    <div
      onClick={(e) => {
        if (team && onTeamClick) {
          e.stopPropagation();
          onTeamClick(team.id);
        }
      }}
      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 transition-colors ${
        isHighlighted
          ? 'bg-amber-500/25 ring-1 ring-inset ring-amber-400/70'
          : isWinner
          ? 'bg-emerald-500/12'
          : 'bg-slate-900/60'
      } ${team ? 'cursor-pointer hover:bg-slate-800/80' : ''}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {team?.logo_url ? (
          <img
            src={team.logo_url}
            alt={team.short_name}
            className="w-5 h-5 rounded object-contain bg-slate-950/80 p-0.5 shrink-0"
          />
        ) : (
          <div
            className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold text-white shrink-0"
            style={{ backgroundColor: team ? team.color || '#334155' : '#1e293b' }}
          >
            {team ? (team.short_name || '?').slice(0, 3) : isBye ? '—' : '?'}
          </div>
        )}
        <span
          className={`font-condensed text-[15px] leading-tight truncate tracking-wide ${
            isWinner
              ? 'font-extrabold text-white'
              : isLoser
              ? 'font-semibold text-slate-400'
              : team
              ? 'font-bold text-slate-100'
              : 'italic text-slate-500 text-xs font-sans'
          }`}
          title={label}
        >
          {label}
        </span>
      </div>

      <span
        className={`w-6 h-6 rounded flex items-center justify-center text-xs font-extrabold shrink-0 ${
          isWinner
            ? 'bg-amber-400 text-slate-950'
            : isLoser
            ? 'bg-slate-800 text-slate-400'
            : 'bg-slate-800/80 text-slate-300'
        }`}
      >
        {isBye ? '-' : score}
      </span>
    </div>
  );
}

function BracketMatchCard({ match, teamsById, highlightedTeamId, onSelectMatch, onTeamClick, accent = 'default' }) {
  const teamA = match.team_a_id ? teamsById.get(match.team_a_id) : null;
  const teamB = match.team_b_id ? teamsById.get(match.team_b_id) : null;
  const isDone = match.status === 'finished' || match.status === 'walkover';
  const isLive = match.status === 'live';

  const borderClass =
    isLive
      ? 'border-rose-500 shadow-lg shadow-rose-500/20'
      : accent === 'gold'
      ? 'border-amber-400/70 shadow-lg shadow-amber-500/15'
      : accent === 'bronze'
      ? 'border-orange-400/60'
      : 'border-slate-700/80 hover:border-indigo-400/70';

  return (
    <div
      onClick={() => onSelectMatch?.(match)}
      className={`w-[238px] rounded-xl border bg-slate-900/95 overflow-hidden cursor-pointer transition-all ${borderClass}`}
    >
      <div className="flex items-center justify-between px-2.5 py-1 bg-slate-950/90 border-b border-slate-800 text-[10px] font-semibold">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400 font-mono">{match.match_code}</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-400">BO{match.best_of}</span>
        </div>
        {isLive ? (
          <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            LIVE
          </span>
        ) : match.status === 'walkover' ? (
          <span className="text-amber-400 font-bold">WO</span>
        ) : match.is_bye ? (
          <span className="text-slate-500">BYE</span>
        ) : match.scheduled_at ? (
          <span className="text-slate-400 truncate max-w-[115px]">{formatSchedule(match.scheduled_at)}</span>
        ) : (
          <span className="text-slate-500">Hari {match.day_number}</span>
        )}
      </div>

      <div className="divide-y divide-slate-800/80">
        <TeamRow
          team={teamA}
          placeholder={match.team_a_placeholder}
          score={match.score_a}
          isWinner={isDone && match.winner_team_id && match.winner_team_id === match.team_a_id}
          isLoser={isDone && match.winner_team_id && match.winner_team_id !== match.team_a_id}
          isHighlighted={Boolean(highlightedTeamId && match.team_a_id === highlightedTeamId)}
          onTeamClick={onTeamClick}
        />
        <TeamRow
          team={teamB}
          placeholder={match.team_b_placeholder}
          score={match.score_b}
          isWinner={isDone && match.winner_team_id && match.winner_team_id === match.team_b_id}
          isLoser={isDone && match.winner_team_id && match.winner_team_id !== match.team_b_id}
          isHighlighted={Boolean(highlightedTeamId && match.team_b_id === highlightedTeamId)}
          onTeamClick={onTeamClick}
        />
      </div>
    </div>
  );
}

function RoundColumn({ title, matches, teamsById, highlightedTeamId, onSelectMatch, onTeamClick, connectorSide = 'none' }) {
  return (
    <div className="flex flex-col shrink-0">
      <div className="text-center mb-3 px-2 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
        {title}
      </div>
      <div className="flex-1 flex flex-col justify-around gap-4 relative">
        {matches.map((m) => (
          <div key={m.id} className="relative flex items-center">
            {connectorSide === 'left' && (
              <div className="w-5 h-px bg-slate-700 shrink-0" />
            )}
            <BracketMatchCard
              match={m}
              teamsById={teamsById}
              highlightedTeamId={highlightedTeamId}
              onSelectMatch={onSelectMatch}
              onTeamClick={onTeamClick}
            />
            {connectorSide === 'right' && (
              <div className="w-5 h-px bg-slate-700 shrink-0" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BracketView({ tournament, teams, matches, onSelectMatch }) {
  const [layoutMode, setLayoutMode] = useState(tournament?.bracket_layout || 'standard');
  const [zoom, setZoom] = useState(1);
  const [highlightedTeamId, setHighlightedTeamId] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all'); // all | upper | lower

  const teamsById = useMemo(() => new Map((teams || []).map((t) => [t.id, t])), [teams]);

  const knockoutMatches = useMemo(
    () => (matches || []).filter((m) => m.stage_type !== 'group'),
    [matches]
  );

  const upperMatches = useMemo(
    () => knockoutMatches.filter((m) => m.stage_type === 'upper'),
    [knockoutMatches]
  );
  const lowerMatches = useMemo(
    () => knockoutMatches.filter((m) => m.stage_type === 'lower'),
    [knockoutMatches]
  );
  const grandFinal = useMemo(
    () => knockoutMatches.find((m) => m.stage_type === 'grand_final'),
    [knockoutMatches]
  );
  const grandFinalReset = useMemo(
    () => knockoutMatches.find((m) => m.stage_type === 'grand_final_reset' && !m.is_bye),
    [knockoutMatches]
  );
  const thirdPlace = useMemo(
    () => knockoutMatches.find((m) => m.stage_type === 'third_place'),
    [knockoutMatches]
  );

  const isDoubleElim = lowerMatches.length > 0;
  const canSplit = useMemo(
    () => upperMatches.some((m) => m.bracket_side === 'left') && upperMatches.some((m) => m.bracket_side === 'right'),
    [upperMatches]
  );

  const groupByRound = (list) => {
    const map = new Map();
    for (const m of list) {
      if (!map.has(m.round_number)) map.set(m.round_number, []);
      map.get(m.round_number).push(m);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([roundNum, items]) => ({
        roundNum,
        label: items[0]?.round_label || `RONDE ${roundNum}`,
        items: items.sort((a, b) => a.match_order - b.match_order)
      }));
  };

  const upperRoundsStandard = useMemo(() => groupByRound(upperMatches), [upperMatches]);
  const lowerRounds = useMemo(() => groupByRound(lowerMatches), [lowerMatches]);

  // For Split Left-Right Symmetrical layout:
  // Left wing: bracket_side === 'left' (Round 1 -> Semifinal Left)
  // Center: Upper Final (in DE) or Grand Final + 3rd/4th Place (in SE)
  // Right wing: bracket_side === 'right' (reversed order: Semifinal Right -> Round 1)
  const leftRounds = useMemo(
    () => groupByRound(upperMatches.filter((m) => m.bracket_side === 'left')),
    [upperMatches]
  );
  const rightRounds = useMemo(
    () => groupByRound(upperMatches.filter((m) => m.bracket_side === 'right')).reverse(),
    [upperMatches]
  );
  const centerUpperMatches = useMemo(
    () => upperMatches.filter((m) => m.bracket_side === 'center'),
    [upperMatches]
  );

  const toggleHighlight = (teamId) => {
    setHighlightedTeamId((cur) => (cur === teamId ? null : teamId));
  };

  if (knockoutMatches.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-slate-400">
        Bagan babak gugur belum digenerate oleh panitia.
      </div>
    );
  }

  const effectiveSplit = layoutMode === 'split' && canSplit;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {canSplit && (
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setLayoutMode('standard')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  layoutMode === 'standard'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                Standar (Kiri → Kanan)
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                  layoutMode === 'split'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Split Kanan–Kiri
              </button>
            </div>
          )}

          {isDoubleElim && (
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'upper', label: 'Upper Bracket' },
                { id: 'lower', label: 'Lower Bracket' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    sectionFilter === tab.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {highlightedTeamId && (
            <button
              type="button"
              onClick={() => setHighlightedTeamId(null)}
              className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40"
            >
              Reset Sorotan Tim
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            title="Perkecil"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-300 w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            title="Perbesar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            title="Reset Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Bracket Canvas */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          className="inline-block min-w-full space-y-8"
        >
          {/* UPPER / SINGLE ELIMINATION BRACKET */}
          {(sectionFilter === 'all' || sectionFilter === 'upper') && (
            <div>
              {isDoubleElim && (
                <div className="mb-3 flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    UPPER BRACKET
                  </span>
                </div>
              )}

              {effectiveSplit ? (
                /* SYMMETRICAL SPLIT LEFT-RIGHT BRACKET */
                <div className="flex items-stretch justify-center gap-5">
                  {/* LEFT WING (Left -> Right) */}
                  <div className="flex items-stretch gap-5">
                    {leftRounds.map((col) => (
                      <RoundColumn
                        key={`L-${col.roundNum}`}
                        title={`${col.label} (KIRI)`}
                        matches={col.items}
                        teamsById={teamsById}
                        highlightedTeamId={highlightedTeamId}
                        onSelectMatch={onSelectMatch}
                        onTeamClick={toggleHighlight}
                        connectorSide="right"
                      />
                    ))}
                  </div>

                  {/* CENTER STAGE: GRAND FINAL + 3RD/4TH PLACE */}
                  <div className="flex flex-col justify-center items-center gap-5 px-4 py-3 rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-slate-900/70 to-slate-950/80 shrink-0">
                    {isDoubleElim && centerUpperMatches.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-center text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                          UPPER FINAL
                        </div>
                        {centerUpperMatches.map((m) => (
                          <BracketMatchCard
                            key={m.id}
                            match={m}
                            teamsById={teamsById}
                            highlightedTeamId={highlightedTeamId}
                            onSelectMatch={onSelectMatch}
                            onTeamClick={toggleHighlight}
                          />
                        ))}
                      </div>
                    )}

                    {grandFinal && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                          <Trophy className="w-4 h-4" />
                          {grandFinal.round_label}
                        </div>
                        <BracketMatchCard
                          match={grandFinal}
                          teamsById={teamsById}
                          highlightedTeamId={highlightedTeamId}
                          onSelectMatch={onSelectMatch}
                          onTeamClick={toggleHighlight}
                          accent="gold"
                        />
                      </div>
                    )}

                    {grandFinalReset && (
                      <div className="space-y-2">
                        <div className="text-center text-[11px] font-bold uppercase tracking-wider text-rose-300">
                          GRAND FINAL RESET
                        </div>
                        <BracketMatchCard
                          match={grandFinalReset}
                          teamsById={teamsById}
                          highlightedTeamId={highlightedTeamId}
                          onSelectMatch={onSelectMatch}
                          onTeamClick={toggleHighlight}
                          accent="gold"
                        />
                      </div>
                    )}

                    {thirdPlace && (
                      <div className="space-y-2 pt-2 border-t border-slate-800/80 w-full flex flex-col items-center">
                        <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                          <Medal className="w-3.5 h-3.5" />
                          PEREBUTAN JUARA 3 & 4
                        </div>
                        <BracketMatchCard
                          match={thirdPlace}
                          teamsById={teamsById}
                          highlightedTeamId={highlightedTeamId}
                          onSelectMatch={onSelectMatch}
                          onTeamClick={toggleHighlight}
                          accent="bronze"
                        />
                      </div>
                    )}
                  </div>

                  {/* RIGHT WING (Right -> Left) */}
                  <div className="flex items-stretch gap-5">
                    {rightRounds.map((col) => (
                      <RoundColumn
                        key={`R-${col.roundNum}`}
                        title={`${col.label} (KANAN)`}
                        matches={col.items}
                        teamsById={teamsById}
                        highlightedTeamId={highlightedTeamId}
                        onSelectMatch={onSelectMatch}
                        onTeamClick={toggleHighlight}
                        connectorSide="left"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                /* STANDARD LEFT-TO-RIGHT BRACKET */
                <div className="flex items-stretch gap-6">
                  {upperRoundsStandard.map((col) => (
                    <RoundColumn
                      key={`U-${col.roundNum}`}
                      title={col.label}
                      matches={col.items}
                      teamsById={teamsById}
                      highlightedTeamId={highlightedTeamId}
                      onSelectMatch={onSelectMatch}
                      onTeamClick={toggleHighlight}
                      connectorSide="right"
                    />
                  ))}

                  {/* Final Column */}
                  {(grandFinal || thirdPlace) && (
                    <div className="flex flex-col justify-center gap-6 shrink-0">
                      {grandFinal && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                            <Trophy className="w-3.5 h-3.5" />
                            {grandFinal.round_label}
                          </div>
                          <BracketMatchCard
                            match={grandFinal}
                            teamsById={teamsById}
                            highlightedTeamId={highlightedTeamId}
                            onSelectMatch={onSelectMatch}
                            onTeamClick={toggleHighlight}
                            accent="gold"
                          />
                        </div>
                      )}
                      {grandFinalReset && (
                        <div className="space-y-2">
                          <div className="text-center px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-[11px] font-bold uppercase text-rose-300">
                            GRAND FINAL RESET
                          </div>
                          <BracketMatchCard
                            match={grandFinalReset}
                            teamsById={teamsById}
                            highlightedTeamId={highlightedTeamId}
                            onSelectMatch={onSelectMatch}
                            onTeamClick={toggleHighlight}
                            accent="gold"
                          />
                        </div>
                      )}
                      {thirdPlace && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg bg-orange-500/15 border border-orange-400/30 text-[11px] font-bold uppercase text-orange-300">
                            <Medal className="w-3.5 h-3.5" />
                            JUARA 3 & 4
                          </div>
                          <BracketMatchCard
                            match={thirdPlace}
                            teamsById={teamsById}
                            highlightedTeamId={highlightedTeamId}
                            onSelectMatch={onSelectMatch}
                            onTeamClick={toggleHighlight}
                            accent="bronze"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* LOWER BRACKET (Double Elimination) */}
          {isDoubleElim && (sectionFilter === 'all' || sectionFilter === 'lower') && (
            <div className="pt-6 border-t border-slate-800">
              <div className="mb-3 flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-400/30">
                  LOWER BRACKET
                </span>
                <span className="text-xs text-slate-400">
                  Kalah Lower Final = Juara 3 • Kalah Lower Semifinal = Juara 4
                </span>
              </div>
              <div className="flex items-stretch gap-6">
                {lowerRounds.map((col) => (
                  <RoundColumn
                    key={`LB-${col.roundNum}`}
                    title={col.label}
                    matches={col.items}
                    teamsById={teamsById}
                    highlightedTeamId={highlightedTeamId}
                    onSelectMatch={onSelectMatch}
                    onTeamClick={toggleHighlight}
                    connectorSide="right"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Tips: Klik nama tim untuk menyorot jalurnya di bagan. Klik kartu pertandingan untuk melihat detail skor & roster 5v5.
      </p>
    </div>
  );
}
