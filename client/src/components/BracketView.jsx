import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Columns2, ArrowRight, Trophy, Medal } from 'lucide-react';
import { formatSchedule } from '../api/client';

function TeamSlotRow({ team, placeholder, score, isWinner, isLoser, isHighlighted, sideAccent, onTeamClick }) {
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
      className={`flex items-stretch justify-between transition-colors ${
        isHighlighted
          ? 'bg-amber-400/20 ring-1 ring-inset ring-amber-400'
          : isWinner
          ? 'bg-slate-800/55'
          : 'bg-slate-900/60'
      } ${team ? 'cursor-pointer hover:bg-slate-800/80' : ''}`}
    >
      {/* Side vertical accent bar */}
      <div
        className="w-[3px] shrink-0"
        style={{
          backgroundColor: isWinner
            ? '#f59e0b'
            : sideAccent === 'blue'
            ? '#3b82f6'
            : sideAccent === 'magenta'
            ? '#f43f5e'
            : team?.color || 'rgba(148,163,184,0.22)'
        }}
      />

      <div className="flex items-center gap-2 px-2 py-1.5 min-w-0 flex-1">
        {team?.logo_url ? (
          <img
            src={team.logo_url}
            alt={team.short_name}
            className="w-4 h-4 rounded-sm object-contain bg-slate-950 p-0.5 shrink-0 border border-slate-800"
          />
        ) : (
          <div
            className="w-4 h-4 rounded-sm flex items-center justify-center font-mono text-[8.5px] font-bold text-white shrink-0"
            style={{ backgroundColor: team ? team.color || '#334155' : '#1e293b' }}
          >
            {team ? (team.short_name || '?').slice(0, 2) : isBye ? '—' : '?'}
          </div>
        )}
        <span
          className={`text-xs leading-tight truncate ${
            isWinner
              ? 'font-bold text-white'
              : isLoser
              ? 'font-medium text-slate-300'
              : team
              ? 'font-semibold text-slate-100'
              : 'italic text-slate-500 text-[11px]'
          }`}
          title={label}
        >
          {label}
        </span>
      </div>

      <div
        className={`w-7 flex items-center justify-center font-mono text-xs font-bold shrink-0 border-l border-slate-800/80 tabular-nums ${
          isWinner
            ? 'bg-amber-500/20 text-amber-300'
            : 'bg-slate-950/70 text-slate-300'
        }`}
      >
        {isBye ? '-' : score}
      </div>
    </div>
  );
}

function BroadcastMatchCard({
  match,
  teamsById,
  highlightedTeamId,
  onSelectMatch,
  onTeamClick,
  accent = 'default',
  wingColor = 'default'
}) {
  const teamA = match.team_a_id ? teamsById.get(match.team_a_id) : null;
  const teamB = match.team_b_id ? teamsById.get(match.team_b_id) : null;
  const isDone = match.status === 'finished' || match.status === 'walkover';
  const isLive = match.status === 'live';

  const frameClass = isLive
    ? 'border-rose-500/75 shadow-[0_0_18px_rgba(244,63,94,0.25)]'
    : accent === 'gold'
    ? 'border-amber-400/65 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
    : accent === 'bronze'
    ? 'border-orange-400/50'
    : wingColor === 'blue'
    ? 'border-slate-700/85 hover:border-blue-400/65'
    : wingColor === 'magenta'
    ? 'border-slate-700/85 hover:border-rose-400/65'
    : 'border-slate-700/85 hover:border-amber-400/65';

  const headerBg = isLive
    ? 'bg-rose-500/20 text-rose-200 border-b border-rose-500/35'
    : accent === 'gold'
    ? 'bg-amber-500/15 text-amber-300 border-b border-amber-400/30'
    : accent === 'bronze'
    ? 'bg-orange-500/12 text-orange-300 border-b border-orange-400/25'
    : 'bg-slate-950/90 text-slate-400 border-b border-slate-800/80';

  return (
    <div
      onClick={() => onSelectMatch?.(match)}
      className={`w-[228px] rounded-lg border bg-[#0f1520] overflow-hidden cursor-pointer transition-colors ${frameClass}`}
    >
      <div className={`flex items-center justify-between px-2 py-1 text-[9.5px] font-mono ${headerBg}`}>
        <div className="flex items-center gap-1">
          <span className={isLive || accent === 'gold' ? 'font-bold' : 'text-amber-300 font-semibold'}>
            {match.match_code}
          </span>
          <span className="opacity-40">•</span>
          <span>BO{match.best_of}</span>
        </div>
        {isLive ? (
          <span className="inline-flex items-center gap-1 font-extrabold tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            ON AIR
          </span>
        ) : match.status === 'walkover' ? (
          <span className="text-[#FFD447] font-extrabold">WALKOVER</span>
        ) : match.is_bye ? (
          <span className="opacity-50">BYE</span>
        ) : match.scheduled_at ? (
          <span className="truncate max-w-[118px]">{formatSchedule(match.scheduled_at)}</span>
        ) : (
          <span>HARI {match.day_number}</span>
        )}
      </div>

      <div className="divide-y divide-white/10">
        <TeamSlotRow
          team={teamA}
          placeholder={match.team_a_placeholder}
          score={match.score_a}
          isWinner={isDone && match.winner_team_id && match.winner_team_id === match.team_a_id}
          isLoser={isDone && match.winner_team_id && match.winner_team_id !== match.team_a_id}
          isHighlighted={Boolean(highlightedTeamId && match.team_a_id === highlightedTeamId)}
          sideAccent={wingColor === 'default' ? 'blue' : wingColor}
          onTeamClick={onTeamClick}
        />
        <TeamSlotRow
          team={teamB}
          placeholder={match.team_b_placeholder}
          score={match.score_b}
          isWinner={isDone && match.winner_team_id && match.winner_team_id === match.team_b_id}
          isLoser={isDone && match.winner_team_id && match.winner_team_id !== match.team_b_id}
          isHighlighted={Boolean(highlightedTeamId && match.team_b_id === highlightedTeamId)}
          sideAccent={wingColor === 'default' ? 'magenta' : wingColor}
          onTeamClick={onTeamClick}
        />
      </div>
    </div>
  );
}

/**
 * Renders one round column with clean elbow bracket connectors grouping pairs of matches.
 */
function BracketColumn({
  title,
  matches,
  teamsById,
  highlightedTeamId,
  onSelectMatch,
  onTeamClick,
  direction = 'ltr', // 'ltr' | 'rtl'
  showOutgoing = true,
  wingColor = 'default'
}) {
  const lineColor =
    wingColor === 'blue'
      ? 'border-blue-500/40'
      : wingColor === 'magenta'
      ? 'border-rose-500/40'
      : 'border-amber-400/40';
  const lineBg =
    wingColor === 'blue'
      ? 'bg-blue-500/40'
      : wingColor === 'magenta'
      ? 'bg-rose-500/40'
      : 'bg-amber-400/40';

  // Group into pairs when match count is even >= 2 for crisp tournament bracket forks
  const pairs = [];
  if (showOutgoing && matches.length >= 2 && matches.length % 2 === 0) {
    for (let i = 0; i < matches.length; i += 2) {
      pairs.push([matches[i], matches[i + 1]]);
    }
  }

  return (
    <div className="flex flex-col shrink-0">
      <div
        className={`mb-3 px-2.5 py-1 rounded-md text-center border text-[11px] font-mono font-bold uppercase tracking-wider ${
          wingColor === 'blue'
            ? 'bg-blue-500/10 border-blue-500/25 text-blue-300'
            : wingColor === 'magenta'
            ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
            : 'bg-slate-800/80 border-slate-700 text-amber-300'
        }`}
      >
        {title}
      </div>

      <div className="flex-1 flex flex-col justify-around gap-5">
        {pairs.length > 0
          ? pairs.map((pair, pIdx) => (
              <div key={pIdx} className="relative flex items-center">
                {direction === 'rtl' && showOutgoing && (
                  <div className="flex items-center self-stretch">
                    <div className={`w-4 h-[2px] ${lineBg}`} />
                    <div className={`w-4 h-1/2 border-l-2 border-y-2 ${lineColor}`} />
                  </div>
                )}

                <div className="flex flex-col justify-between gap-4">
                  {pair.map((m) => (
                    <BroadcastMatchCard
                      key={m.id}
                      match={m}
                      teamsById={teamsById}
                      highlightedTeamId={highlightedTeamId}
                      onSelectMatch={onSelectMatch}
                      onTeamClick={onTeamClick}
                      wingColor={wingColor}
                    />
                  ))}
                </div>

                {direction === 'ltr' && showOutgoing && (
                  <div className="flex items-center self-stretch">
                    <div className={`w-4 h-1/2 border-r-2 border-y-2 ${lineColor}`} />
                    <div className={`w-4 h-[2px] ${lineBg}`} />
                  </div>
                )}
              </div>
            ))
          : matches.map((m) => (
              <div key={m.id} className="flex items-center">
                {direction === 'rtl' && showOutgoing && <div className={`w-6 h-[2px] ${lineBg}`} />}
                <BroadcastMatchCard
                  match={m}
                  teamsById={teamsById}
                  highlightedTeamId={highlightedTeamId}
                  onSelectMatch={onSelectMatch}
                  onTeamClick={onTeamClick}
                  wingColor={wingColor}
                />
                {direction === 'ltr' && showOutgoing && <div className={`w-6 h-[2px] ${lineBg}`} />}
              </div>
            ))}
      </div>
    </div>
  );
}

export default function BracketView({ tournament, teams, matches, onSelectMatch }) {
  const [layoutMode, setLayoutMode] = useState(tournament?.bracket_layout || 'split');
  const [zoom, setZoom] = useState(1);
  const [highlightedTeamId, setHighlightedTeamId] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');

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
      <div className="msa-panel p-10 text-center text-white/50 text-sm">
        Bagan babak gugur belum digenerate oleh panitia.
      </div>
    );
  }

  const effectiveSplit = layoutMode === 'split' && canSplit;

  return (
    <div className="space-y-3">
      {/* Compact Bracket Toolbar */}
      <div className="no-print msa-panel px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {canSplit && (
            <div className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-800">
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
                  layoutMode === 'split'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Split
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('standard')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
                  layoutMode === 'standard'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                Standar L→R
              </button>
            </div>
          )}

          {isDoubleElim && (
            <div className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-800">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'upper', label: 'Upper' },
                { id: 'lower', label: 'Lower' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionFilter(tab.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                    sectionFilter === tab.id
                      ? 'bg-slate-800 text-rose-300'
                      : 'text-slate-400 hover:text-slate-100'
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
              className="text-xs px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/40 font-semibold"
            >
              Reset Sorotan
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 msa-btn-ghost"
            title="Perkecil"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono font-bold text-slate-300 w-10 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 msa-btn-ghost"
            title="Perbesar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 msa-btn-ghost"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bracket Canvas */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0a0f17] relative">
        <div className="msa-vs-split-bar" />
        <div className="p-4 sm:p-5">
          <div
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            className="inline-block min-w-full space-y-10"
          >
            {(sectionFilter === 'all' || sectionFilter === 'upper') && (
              <div>
                {isDoubleElim && (
                  <div className="mb-4 flex items-center gap-2">
                    <span className="px-3 py-1 bg-[#382985] border-l-4 border-[#F7A600] font-condensed text-lg font-black uppercase tracking-wider text-white">
                      UPPER BRACKET
                    </span>
                  </div>
                )}

                {effectiveSplit ? (
                  /* SYMMETRICAL SPLIT LEFT (BLUE WING) vs RIGHT (MAGENTA WING) MEETING AT GOLD CENTER */
                  <div className="flex items-stretch justify-center gap-3">
                    {/* LEFT WING */}
                    <div className="flex items-stretch gap-2">
                      {leftRounds.map((col) => (
                        <BracketColumn
                          key={`L-${col.roundNum}`}
                          title={`${col.label} · Kiri`}
                          matches={col.items}
                          teamsById={teamsById}
                          highlightedTeamId={highlightedTeamId}
                          onSelectMatch={onSelectMatch}
                          onTeamClick={toggleHighlight}
                          direction="ltr"
                          wingColor="blue"
                        />
                      ))}
                    </div>

                    {/* CHAMPIONSHIP CENTER STAGE */}
                    <div className="flex flex-col justify-center items-center gap-4 px-4 py-4 rounded-xl border border-amber-400/35 bg-gradient-to-b from-amber-500/[0.06] via-slate-900/70 to-slate-950/90 shrink-0 relative">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-amber-300">
                        Final Stage
                      </div>

                      {isDoubleElim && centerUpperMatches.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-center font-condensed text-base font-black tracking-wider text-[#93C5FD]">
                            UPPER FINAL
                          </div>
                          {centerUpperMatches.map((m) => (
                            <BroadcastMatchCard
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
                          <div className="flex items-center justify-center gap-1.5 font-condensed text-2xl font-black uppercase tracking-wider text-[#FFD447]">
                            <Trophy className="w-5 h-5 text-[#F7A600]" />
                            {grandFinal.round_label}
                          </div>
                          <BroadcastMatchCard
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
                          <div className="text-center font-condensed text-lg font-black uppercase text-[#F472B6]">
                            GRAND FINAL RESET
                          </div>
                          <BroadcastMatchCard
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
                        <div className="space-y-2 pt-4 border-t border-white/15 w-full flex flex-col items-center">
                          <div className="flex items-center justify-center gap-1.5 font-condensed text-lg font-black uppercase tracking-wider text-orange-300">
                            <Medal className="w-4 h-4" />
                            PEREBUTAN JUARA 3 & 4
                          </div>
                          <BroadcastMatchCard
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

                    {/* RIGHT WING */}
                    <div className="flex items-stretch gap-2">
                      {rightRounds.map((col) => (
                        <BracketColumn
                          key={`R-${col.roundNum}`}
                          title={`${col.label} · Kanan`}
                          matches={col.items}
                          teamsById={teamsById}
                          highlightedTeamId={highlightedTeamId}
                          onSelectMatch={onSelectMatch}
                          onTeamClick={toggleHighlight}
                          direction="rtl"
                          wingColor="magenta"
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  /* STANDARD LEFT-TO-RIGHT */
                  <div className="flex items-stretch gap-3">
                    {upperRoundsStandard.map((col) => (
                      <BracketColumn
                        key={`U-${col.roundNum}`}
                        title={col.label}
                        matches={col.items}
                        teamsById={teamsById}
                        highlightedTeamId={highlightedTeamId}
                        onSelectMatch={onSelectMatch}
                        onTeamClick={toggleHighlight}
                        direction="ltr"
                      />
                    ))}

                    {(grandFinal || thirdPlace) && (
                      <div className="flex flex-col justify-center gap-6 shrink-0 pl-2">
                        {grandFinal && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/30 text-xs font-mono font-bold uppercase text-amber-300">
                              <Trophy className="w-3.5 h-3.5" />
                              {grandFinal.round_label}
                            </div>
                            <BroadcastMatchCard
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
                            <div className="text-center px-3 py-1 bg-[#E5137E]/25 border-b-2 border-[#E5137E] font-condensed text-lg font-black uppercase text-[#F9A8D4]">
                              GRAND FINAL RESET
                            </div>
                            <BroadcastMatchCard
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
                            <div className="flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-500/12 border border-orange-400/25 text-xs font-mono font-bold uppercase text-orange-300">
                              <Medal className="w-3.5 h-3.5" />
                              Juara 3 &amp; 4
                            </div>
                            <BroadcastMatchCard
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

            {/* LOWER BRACKET */}
            {isDoubleElim && (sectionFilter === 'all' || sectionFilter === 'lower') && (
              <div className="pt-6 border-t border-white/10">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 bg-[#E5137E]/25 border-l-4 border-[#E5137E] font-condensed text-lg font-black uppercase tracking-wider text-white">
                    LOWER BRACKET
                  </span>
                  <span className="text-xs text-white/50">
                    Kalah Lower Final = Juara 3 • Kalah Lower Semifinal = Juara 4
                  </span>
                </div>
                <div className="flex items-stretch gap-3">
                  {lowerRounds.map((col, idx) => (
                    <BracketColumn
                      key={`LB-${col.roundNum}`}
                      title={col.label}
                      matches={col.items}
                      teamsById={teamsById}
                      highlightedTeamId={highlightedTeamId}
                      onSelectMatch={onSelectMatch}
                      onTeamClick={toggleHighlight}
                      direction="ltr"
                      showOutgoing={idx < lowerRounds.length - 1}
                      wingColor="magenta"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-white/45">
        Klik nama tim untuk menyorot seluruh jalur pertandingan tim tersebut • Klik kartu match untuk membuka komparasi Roster 5v5.
      </p>
    </div>
  );
}
