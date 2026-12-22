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
          ? 'bg-[#F7A600]/25 ring-1 ring-inset ring-[#F7A600]'
          : isWinner
          ? 'bg-[#FFFFFF]/[0.07]'
          : 'bg-[#120B21]'
      } ${team ? 'cursor-pointer hover:bg-white/[0.09]' : ''}`}
    >
      {/* Side vertical accent bar */}
      <div
        className="w-1 shrink-0"
        style={{
          backgroundColor: isWinner
            ? '#F7A600'
            : sideAccent === 'blue'
            ? '#1D63FF'
            : sideAccent === 'magenta'
            ? '#E5137E'
            : team?.color || 'rgba(255,255,255,0.12)'
        }}
      />

      <div className="flex items-center gap-2 px-2.5 py-2 min-w-0 flex-1">
        {team?.logo_url ? (
          <img
            src={team.logo_url}
            alt={team.short_name}
            className="w-5 h-5 object-contain bg-[#090611] p-0.5 shrink-0 border border-white/10"
          />
        ) : (
          <div
            className="w-5 h-5 flex items-center justify-center font-condensed text-[11px] font-black text-white shrink-0"
            style={{ backgroundColor: team ? team.color || '#382985' : '#1E1435' }}
          >
            {team ? (team.short_name || '?').slice(0, 3) : isBye ? '—' : '?'}
          </div>
        )}
        <span
          className={`font-condensed text-[18px] leading-none uppercase truncate ${
            isWinner
              ? 'font-black text-white'
              : isLoser
              ? 'font-bold text-white/40 line-through decoration-white/25'
              : team
              ? 'font-extrabold text-[#F4F1FA]'
              : 'italic text-white/35 text-[11px] font-sans normal-case'
          }`}
          title={label}
        >
          {label}
        </span>
      </div>

      <div
        className={`w-8 flex items-center justify-center font-condensed text-xl font-black shrink-0 border-l border-white/10 ${
          isWinner
            ? 'bg-[#F7A600] text-[#120B20]'
            : isLoser
            ? 'bg-[#0B0714] text-white/35'
            : 'bg-[#0B0714]/80 text-white/80'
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
    ? 'border-[#E5137E] shadow-[0_0_24px_rgba(229,19,126,0.38)]'
    : accent === 'gold'
    ? 'border-[#F7A600] shadow-[0_0_24px_rgba(247,166,0,0.22)]'
    : accent === 'bronze'
    ? 'border-orange-400/70'
    : wingColor === 'blue'
    ? 'border-[#1D63FF]/40 hover:border-[#60A5FA]'
    : wingColor === 'magenta'
    ? 'border-[#E5137E]/40 hover:border-[#F472B6]'
    : 'border-white/15 hover:border-[#F7A600]/80';

  const headerBg = isLive
    ? 'bg-[#E5137E] text-white'
    : accent === 'gold'
    ? 'bg-[#6C0E67] text-[#FFD447]'
    : accent === 'bronze'
    ? 'bg-[#431407] text-orange-200'
    : 'bg-[#090612] text-white/60';

  return (
    <div
      onClick={() => onSelectMatch?.(match)}
      className={`w-[252px] border bg-[#140D24] overflow-hidden cursor-pointer transition-all msa-cut-sm ${frameClass}`}
    >
      <div className={`flex items-center justify-between px-2.5 py-1 text-[10px] font-bold ${headerBg}`}>
        <div className="flex items-center gap-1.5 font-mono">
          <span className={isLive || accent === 'gold' ? 'text-white' : 'text-[#F7A600]'}>
            {match.match_code}
          </span>
          <span className="opacity-40">//</span>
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
      ? 'border-[#1D63FF]/55'
      : wingColor === 'magenta'
      ? 'border-[#E5137E]/55'
      : 'border-[#F7A600]/45';
  const lineBg =
    wingColor === 'blue'
      ? 'bg-[#1D63FF]/55'
      : wingColor === 'magenta'
      ? 'bg-[#E5137E]/55'
      : 'bg-[#F7A600]/45';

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
        className={`mb-4 px-3 py-1.5 text-center border-b-2 font-condensed text-lg font-black uppercase tracking-wider ${
          wingColor === 'blue'
            ? 'bg-[#1D63FF]/18 border-[#1D63FF] text-[#93C5FD]'
            : wingColor === 'magenta'
            ? 'bg-[#E5137E]/18 border-[#E5137E] text-[#F9A8D4]'
            : 'bg-[#6C0E67]/60 border-[#F7A600] text-[#FFD447]'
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
    <div className="space-y-4">
      {/* Tactical Bracket Toolbar */}
      <div className="no-print msa-panel px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {canSplit && (
            <div className="inline-flex bg-[#0B0714] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                  layoutMode === 'split'
                    ? 'bg-[#F7A600] text-[#120B20]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Split Kanan–Kiri
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('standard')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                  layoutMode === 'standard'
                    ? 'bg-[#6C0E67] text-[#FFD447]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                Standar L→R
              </button>
            </div>
          )}

          {isDoubleElim && (
            <div className="inline-flex bg-[#0B0714] p-0.5 border border-white/10">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'upper', label: 'Upper' },
                { id: 'lower', label: 'Lower' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                    sectionFilter === tab.id
                      ? 'bg-[#E5137E] text-white'
                      : 'text-white/55 hover:text-white'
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
              className="text-xs px-3 py-1.5 bg-[#F7A600]/20 text-[#FFD447] border border-[#F7A600]/60 font-bold"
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
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold text-[#FFD447] w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 msa-btn-ghost"
            title="Perbesar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 msa-btn-ghost"
            title="Reset Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Arena Bracket Canvas */}
      <div className="overflow-x-auto border border-[#F7A600]/25 bg-[#090612]/90 relative">
        <div className="msa-vs-split-bar" />
        <div className="p-6">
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
                          title={`${col.label} // KIRI`}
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
                    <div className="flex flex-col justify-center items-center gap-5 px-5 py-5 border-2 border-[#F7A600]/65 bg-gradient-to-b from-[#6C0E67]/35 via-[#18102B] to-[#0E091A] shrink-0 relative msa-cut">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-[0.22em] text-[#FFD447]">
                        CHAMPIONSHIP STAGE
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
                          title={`${col.label} // KANAN`}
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
                            <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#6C0E67] border-b-2 border-[#F7A600] font-condensed text-xl font-black uppercase tracking-wider text-[#FFD447]">
                              <Trophy className="w-4 h-4" />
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
                            <div className="flex items-center justify-center gap-1.5 px-3 py-1 bg-[#431407] border-b-2 border-orange-400 font-condensed text-lg font-black uppercase text-orange-200">
                              <Medal className="w-4 h-4" />
                              JUARA 3 & 4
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
