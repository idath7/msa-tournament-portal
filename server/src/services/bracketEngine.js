'use strict';

const crypto = require('crypto');

function nextPowerOf2(n) {
  let p = 1;
  while (p < n) p *= 2;
  return Math.max(4, p);
}

/**
 * Standard tournament bracket seed placement so Seed 1 & Seed 2 are on opposite halves.
 * Example for P=8: [1, 8, 4, 5, 2, 7, 3, 6]
 * Match 0 (left): 1 vs 8, Match 1 (left): 4 vs 5
 * Match 2 (right): 2 vs 7, Match 3 (right): 3 vs 6
 */
function buildStandardSeedOrder(size) {
  let seeds = [1, 2];
  while (seeds.length < size) {
    const nextSize = seeds.length * 2;
    const expanded = [];
    for (const s of seeds) {
      expanded.push(s);
      expanded.push(nextSize + 1 - s);
    }
    seeds = expanded;
  }
  return seeds;
}

/**
 * Normalize school/institution key so multi-team schools (e.g. "SMPN 1 PUGER (A)" & "SMPN 1 PUGER (B)")
 * are automatically recognized as belonging to the same school even if institution field is blank.
 */
function normalizeSchoolKey(team) {
  if (!team) return '';
  const rawInst = String(team.institution || '').trim();
  if (rawInst) {
    return rawInst.toLowerCase().replace(/\s+/g, ' ');
  }
  const name = String(team.name || '').trim();
  const stripped = name
    .replace(/\s*\(\s*(?:tim\s*)?[a-z0-9]{1,3}\s*\)\s*$/i, '')
    .replace(/\s+(?:tim|team|skuad|squad)\s+[a-z0-9]{1,3}\s*$/i, '')
    .replace(/\s+[a-d]\s*$/i, '')
    .trim();
  return (stripped || name).toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Reorders teams into Round-1 bracket slots so teams from the same school are maximally separated
 * (opposite halves first, then opposite quarters, avoiding Round-1 civil wars whenever possible).
 * Preserves BYE positions (high seeds get BYEs).
 */
function arrangeSlotsWithSameSchoolProtection(teams, size, separateSameSchool = true) {
  const seedOrder = buildStandardSeedOrder(size);
  // Slot index i corresponds to bracket seed seedOrder[i] (1..size).
  // Positions where seedOrder[i] <= teams.length receive real teams; others are BYE (null).
  const activeSlotIndices = [];
  for (let i = 0; i < size; i++) {
    if (seedOrder[i] <= teams.length) {
      activeSlotIndices.push({ slotIndex: i, seed: seedOrder[i], matchIdx: Math.floor(i / 2) });
    }
  }

  if (!separateSameSchool) {
    const slots = new Array(size).fill(null);
    for (const item of activeSlotIndices) {
      slots[item.slotIndex] = teams[item.seed - 1] || null;
    }
    return slots;
  }

  // Group teams by school, keeping their original seed preference
  const schoolMap = new Map();
  teams.forEach((t, idx) => {
    const key = normalizeSchoolKey(t) || `__unique_${t.id || idx}`;
    if (!schoolMap.has(key)) schoolMap.set(key, []);
    schoolMap.get(key).push({ team: t, origIdx: idx, schoolKey: key });
  });

  const multiSchoolGroups = [];
  const singleTeams = [];
  for (const [, list] of schoolMap.entries()) {
    if (list.length > 1) {
      multiSchoolGroups.push(list);
    } else {
      singleTeams.push(list[0]);
    }
  }

  // If no school has > 1 team, keep exact standard seeding
  if (multiSchoolGroups.length === 0) {
    const slots = new Array(size).fill(null);
    for (const item of activeSlotIndices) {
      slots[item.slotIndex] = teams[item.seed - 1] || null;
    }
    return slots;
  }

  // Sort multi-team schools largest first, then by best original seed
  multiSchoolGroups.sort(
    (a, b) => b.length - a.length || a[0].origIdx - b[0].origIdx
  );

  const slots = new Array(size).fill(null);
  const slotSchool = new Array(size).fill('');
  const usedSlots = new Set();

  // Helper: computes minimum bracket distance (in tree height) between slotIndex and any existing slot of same school
  const scoreCandidateSlot = (candIdx, schoolKey, preferredSeed) => {
    let minConflictLevel = 99; // 0=same R1 match, 1=same quarter(R2), 2=same half(SF), 3+=opposite half
    for (let j = 0; j < size; j++) {
      if (slotSchool[j] !== schoolKey) continue;
      let level = 0;
      let a = candIdx;
      let b = j;
      while (Math.floor(a / 2) !== Math.floor(b / 2)) {
        a = Math.floor(a / 2);
        b = Math.floor(b / 2);
        level += 1;
      }
      if (level < minConflictLevel) minConflictLevel = level;
    }
    // Prefer largest separation first, then closest to original seed
    const seedPenalty = Math.abs(seedOrder[candIdx] - preferredSeed) * 0.01;
    return minConflictLevel * 100 - seedPenalty;
  };

  // Place multi-team schools first to guarantee maximal separation
  for (const group of multiSchoolGroups) {
    for (const entry of group) {
      let bestSlot = null;
      let bestScore = -Infinity;
      for (const item of activeSlotIndices) {
        if (usedSlots.has(item.slotIndex)) continue;
        const sc = scoreCandidateSlot(item.slotIndex, entry.schoolKey, entry.origIdx + 1);
        if (sc > bestScore) {
          bestScore = sc;
          bestSlot = item.slotIndex;
        }
      }
      if (bestSlot !== null) {
        slots[bestSlot] = entry.team;
        slotSchool[bestSlot] = entry.schoolKey;
        usedSlots.add(bestSlot);
      }
    }
  }

  // Fill remaining active slots with single-team schools in seed order
  const remainingSlots = activeSlotIndices
    .filter((item) => !usedSlots.has(item.slotIndex))
    .sort((a, b) => a.seed - b.seed);
  singleTeams.sort((a, b) => a.origIdx - b.origIdx);

  for (let i = 0; i < remainingSlots.length && i < singleTeams.length; i++) {
    const idx = remainingSlots[i].slotIndex;
    slots[idx] = singleTeams[i].team;
    slotSchool[idx] = singleTeams[i].schoolKey;
    usedSlots.add(idx);
  }

  return slots;
}

function getEliminationRoundLabel(teamsRemaining, prefix = '') {
  const pre = prefix ? `${prefix} ` : '';
  if (teamsRemaining === 2) return prefix ? `${prefix} FINAL` : 'GRAND FINAL';
  if (teamsRemaining === 4) return `${pre}SEMIFINAL`.trim();
  return `${pre}BABAK ${teamsRemaining} BESAR`.trim();
}

function getLowerRoundLabel(lbRound, totalLbRounds) {
  if (lbRound === totalLbRounds) return 'LOWER FINAL';
  if (lbRound === totalLbRounds - 1 && totalLbRounds >= 2) return 'LOWER SEMIFINAL';
  return `LOWER ROUND ${lbRound}`;
}

function createMatchObject({
  tournamentId,
  stageType,
  groupName = '',
  bracketSide = 'center',
  roundNumber,
  matchOrder,
  matchCode,
  roundLabel,
  dayNumber = 1,
  bestOf = 3,
  teamAId = null,
  teamBId = null,
  teamAPlaceholder = '',
  teamBPlaceholder = ''
}) {
  return {
    id: crypto.randomUUID(),
    tournament_id: tournamentId,
    stage_type: stageType,
    group_name: groupName,
    bracket_side: bracketSide,
    round_number: roundNumber,
    match_order: matchOrder,
    match_code: matchCode,
    round_label: roundLabel,
    day_number: dayNumber,
    scheduled_at: null,
    best_of: bestOf,
    team_a_id: teamAId,
    team_b_id: teamBId,
    team_a_placeholder: teamAPlaceholder,
    team_b_placeholder: teamBPlaceholder,
    score_a: 0,
    score_b: 0,
    winner_team_id: null,
    loser_team_id: null,
    is_bye: false,
    status: teamAId && teamBId ? 'scheduled' : 'pending',
    next_winner_match_id: null,
    next_winner_slot: null,
    next_loser_match_id: null,
    next_loser_slot: null,
    mvp_name: '',
    mvp_hero: '',
    notes: ''
  };
}

/**
 * Resolves all initial BYEs across Single & Double Elimination brackets iteratively.
 * Rule:
 * - If a match has 1 real team and 1 'BYE' placeholder -> auto-advance real team to next_winner_match
 *   and mark next_loser_match slot (if any) as 'BYE'.
 * - If a match has BOTH slots as 'BYE' -> permanently empty BYE match; propagate 'BYE' to both
 *   next_winner_match and next_loser_match slots!
 */
function resolveInitialByes(matches) {
  const byId = new Map(matches.map((m) => [m.id, m]));
  let changed = true;
  let guard = 0;

  while (changed && guard < 100) {
    changed = false;
    guard += 1;

    for (const m of matches) {
      if (m.status === 'finished' || m.status === 'walkover') continue;

      const aIsBye = !m.team_a_id && m.team_a_placeholder === 'BYE';
      const bIsBye = !m.team_b_id && m.team_b_placeholder === 'BYE';

      if (aIsBye && bIsBye) {
        m.is_bye = true;
        m.status = 'finished';
        m.winner_team_id = null;
        m.loser_team_id = null;
        propagateSlot(byId, m.next_winner_match_id, m.next_winner_slot, null, 'BYE');
        propagateSlot(byId, m.next_loser_match_id, m.next_loser_slot, null, 'BYE');
        changed = true;
      } else if (m.team_a_id && bIsBye) {
        m.is_bye = true;
        m.status = 'finished';
        m.winner_team_id = m.team_a_id;
        m.loser_team_id = null;
        propagateSlot(byId, m.next_winner_match_id, m.next_winner_slot, m.team_a_id, '');
        propagateSlot(byId, m.next_loser_match_id, m.next_loser_slot, null, 'BYE');
        changed = true;
      } else if (m.team_b_id && aIsBye) {
        m.is_bye = true;
        m.status = 'finished';
        m.winner_team_id = m.team_b_id;
        m.loser_team_id = null;
        propagateSlot(byId, m.next_winner_match_id, m.next_winner_slot, m.team_b_id, '');
        propagateSlot(byId, m.next_loser_match_id, m.next_loser_slot, null, 'BYE');
        changed = true;
      } else if (m.team_a_id && m.team_b_id && m.status === 'pending') {
        m.status = 'scheduled';
        changed = true;
      }
    }
  }

  return matches;
}

function propagateSlot(byId, targetMatchId, slot, teamId, placeholder) {
  if (!targetMatchId || !slot) return;
  const target = byId.get(targetMatchId);
  if (!target) return;
  if (slot === 'A') {
    target.team_a_id = teamId;
    if (placeholder) target.team_a_placeholder = placeholder;
  } else if (slot === 'B') {
    target.team_b_id = teamId;
    if (placeholder) target.team_b_placeholder = placeholder;
  }
  if (target.team_a_id && target.team_b_id && target.status === 'pending') {
    target.status = 'scheduled';
  }
}

/**
 * 1. SINGLE ELIMINATION (+ Optional 3rd/4th Place Bronze Match)
 * Supports both 'standard' (L->R) and 'split' (Left & Right halves meeting at Center Final) layouts.
 */
function generateSingleElimination(teams, options = {}) {
  if (!Array.isArray(teams) || teams.length < 2) {
    throw new Error('Minimal 2 tim terverifikasi untuk membuat bagan Single Elimination.');
  }

  const {
    tournamentId = crypto.randomUUID(),
    bestOf = 3,
    finalBestOf = bestOf,
    hasThirdPlace = true,
    separateSameSchool = true,
    startDay = 1
  } = options;

  const size = teams.length <= 2 ? 2 : nextPowerOf2(teams.length);
  const totalRounds = Math.log2(size);
  const slots =
    size === 2
      ? [teams[0], teams[1]]
      : arrangeSlotsWithSameSchoolProtection(teams, size, separateSameSchool);

  const rounds = [];
  const allMatches = [];

  for (let r = 1; r <= totalRounds; r++) {
    const matchCount = size / Math.pow(2, r);
    const teamsRemaining = matchCount * 2;
    const isFinal = r === totalRounds;
    const roundLabel = getEliminationRoundLabel(teamsRemaining);
    const roundMatches = [];

    for (let i = 0; i < matchCount; i++) {
      let bracketSide = 'center';
      if (!isFinal && matchCount >= 2) {
        bracketSide = i < matchCount / 2 ? 'left' : 'right';
      }

      const matchCode = isFinal ? 'FINAL' : `R${r}-${i + 1}`;
      const m = createMatchObject({
        tournamentId,
        stageType: isFinal ? 'grand_final' : 'upper',
        bracketSide,
        roundNumber: r,
        matchOrder: i + 1,
        matchCode,
        roundLabel,
        dayNumber: startDay + (r - 1),
        bestOf: isFinal ? finalBestOf : bestOf
      });

      if (r === 1) {
        const teamA = slots[i * 2];
        const teamB = slots[i * 2 + 1];
        m.team_a_id = teamA ? teamA.id : null;
        m.team_b_id = teamB ? teamB.id : null;
        m.team_a_placeholder = teamA ? '' : 'BYE';
        m.team_b_placeholder = teamB ? '' : 'BYE';
        m.status = m.team_a_id && m.team_b_id ? 'scheduled' : 'pending';
      }

      roundMatches.push(m);
      allMatches.push(m);
    }
    rounds.push(roundMatches);
  }

  // Wire winner pointers round r -> round r+1
  for (let r = 0; r < totalRounds - 1; r++) {
    const cur = rounds[r];
    const next = rounds[r + 1];
    for (let i = 0; i < cur.length; i++) {
      const target = next[Math.floor(i / 2)];
      const slot = i % 2 === 0 ? 'A' : 'B';
      cur[i].next_winner_match_id = target.id;
      cur[i].next_winner_slot = slot;
      if (slot === 'A') target.team_a_placeholder = `Pemenang ${cur[i].match_code}`;
      else target.team_b_placeholder = `Pemenang ${cur[i].match_code}`;
    }
  }

  // Wire optional 3rd & 4th place match from Semifinal losers
  if (hasThirdPlace && totalRounds >= 2 && teams.length >= 4) {
    const semiMatches = rounds[totalRounds - 2];
    const thirdMatch = createMatchObject({
      tournamentId,
      stageType: 'third_place',
      bracketSide: 'center',
      roundNumber: totalRounds,
      matchOrder: 2,
      matchCode: '3RD',
      roundLabel: 'PEREBUTAN JUARA 3 & 4',
      dayNumber: startDay + (totalRounds - 1),
      bestOf,
      teamAPlaceholder: `Kalah ${semiMatches[0].match_code}`,
      teamBPlaceholder: `Kalah ${semiMatches[1].match_code}`
    });
    semiMatches[0].next_loser_match_id = thirdMatch.id;
    semiMatches[0].next_loser_slot = 'A';
    semiMatches[1].next_loser_match_id = thirdMatch.id;
    semiMatches[1].next_loser_slot = 'B';
    allMatches.push(thirdMatch);
  }

  resolveInitialByes(allMatches);
  return allMatches;
}

/**
 * 2. DOUBLE ELIMINATION (Upper Bracket + Lower Bracket + Grand Final + Optional Reset)
 * Automatically handles any N >= 4 teams with full WB -> LB BYE propagation and cross-mirroring.
 */
function generateDoubleElimination(teams, options = {}) {
  if (!Array.isArray(teams) || teams.length < 4) {
    throw new Error('Minimal 4 tim terverifikasi untuk membuat bagan Double Elimination.');
  }

  const {
    tournamentId = crypto.randomUUID(),
    bestOf = 3,
    finalBestOf = bestOf,
    hasGrandFinalReset = false,
    separateSameSchool = true,
    startDay = 1
  } = options;

  const size = nextPowerOf2(teams.length);
  const wbRoundCount = Math.log2(size);
  const lbRoundCount = 2 * (wbRoundCount - 1);
  const slots = arrangeSlotsWithSameSchoolProtection(teams, size, separateSameSchool);

  const wbRounds = [];
  const lbRounds = [];
  const allMatches = [];

  // Build Upper Bracket
  for (let r = 1; r <= wbRoundCount; r++) {
    const matchCount = size / Math.pow(2, r);
    const teamsRemaining = matchCount * 2;
    const isWbFinal = r === wbRoundCount;
    const roundLabel = getEliminationRoundLabel(teamsRemaining, 'UPPER');
    const roundMatches = [];

    for (let i = 0; i < matchCount; i++) {
      let bracketSide = 'center';
      if (!isWbFinal && matchCount >= 2) {
        bracketSide = i < matchCount / 2 ? 'left' : 'right';
      }
      const matchCode = isWbFinal ? 'WF' : `W${r}-${i + 1}`;
      const m = createMatchObject({
        tournamentId,
        stageType: 'upper',
        bracketSide,
        roundNumber: r,
        matchOrder: i + 1,
        matchCode,
        roundLabel,
        dayNumber: startDay + (r - 1),
        bestOf
      });

      if (r === 1) {
        const teamA = slots[i * 2];
        const teamB = slots[i * 2 + 1];
        m.team_a_id = teamA ? teamA.id : null;
        m.team_b_id = teamB ? teamB.id : null;
        m.team_a_placeholder = teamA ? '' : 'BYE';
        m.team_b_placeholder = teamB ? '' : 'BYE';
        m.status = m.team_a_id && m.team_b_id ? 'scheduled' : 'pending';
      }

      roundMatches.push(m);
      allMatches.push(m);
    }
    wbRounds.push(roundMatches);
  }

  // Wire Upper Bracket winner pointers
  for (let r = 0; r < wbRoundCount - 1; r++) {
    const cur = wbRounds[r];
    const next = wbRounds[r + 1];
    for (let i = 0; i < cur.length; i++) {
      const target = next[Math.floor(i / 2)];
      const slot = i % 2 === 0 ? 'A' : 'B';
      cur[i].next_winner_match_id = target.id;
      cur[i].next_winner_slot = slot;
      if (slot === 'A') target.team_a_placeholder = `Pemenang ${cur[i].match_code}`;
      else target.team_b_placeholder = `Pemenang ${cur[i].match_code}`;
    }
  }

  // Build Lower Bracket
  for (let lr = 1; lr <= lbRoundCount; lr++) {
    const pairIndex = Math.floor((lr - 1) / 2); // 0,0, 1,1, 2,2 ...
    const matchCount = size / Math.pow(2, pairIndex + 2);
    const isLbFinal = lr === lbRoundCount;
    const roundLabel = getLowerRoundLabel(lr, lbRoundCount);
    const roundMatches = [];

    for (let i = 0; i < matchCount; i++) {
      const matchCode = isLbFinal ? 'LF' : `L${lr}-${i + 1}`;
      const m = createMatchObject({
        tournamentId,
        stageType: 'lower',
        bracketSide: 'center',
        roundNumber: lr,
        matchOrder: i + 1,
        matchCode,
        roundLabel,
        dayNumber: startDay + Math.floor(lr / 2),
        bestOf
      });
      roundMatches.push(m);
      allMatches.push(m);
    }
    lbRounds.push(roundMatches);
  }

  // Wire WB Round 1 losers -> LB Round 1 (paired 2-by-2)
  const wbR1 = wbRounds[0];
  const lbR1 = lbRounds[0];
  for (let i = 0; i < wbR1.length; i++) {
    const target = lbR1[Math.floor(i / 2)];
    const slot = i % 2 === 0 ? 'A' : 'B';
    wbR1[i].next_loser_match_id = target.id;
    wbR1[i].next_loser_slot = slot;
    if (slot === 'A') target.team_a_placeholder = `Kalah ${wbR1[i].match_code}`;
    else target.team_b_placeholder = `Kalah ${wbR1[i].match_code}`;
  }

  // Wire Lower Bracket progression + WB Round (k >= 2) loser drop-downs
  for (let lr = 1; lr < lbRoundCount; lr++) {
    const curLb = lbRounds[lr - 1];
    const nextLb = lbRounds[lr];
    const nextIsMajor = (lr + 1) % 2 === 0; // LB Round 2, 4, 6... receive WB dropouts

    if (nextIsMajor) {
      // 1-to-1 from curLb -> nextLb slot A
      for (let i = 0; i < curLb.length; i++) {
        curLb[i].next_winner_match_id = nextLb[i].id;
        curLb[i].next_winner_slot = 'A';
        nextLb[i].team_a_placeholder = `Pemenang ${curLb[i].match_code}`;
      }
      // Drop WB losers into nextLb slot B with alternating reversal to avoid early rematches
      const wbRoundIdx = (lr + 1) / 2; // lr=1 -> next=2 -> wbRoundIdx=1 (WB Round 2)
      const wbSource = wbRounds[wbRoundIdx];
      const reverseDrop = wbRoundIdx % 2 === 1;
      for (let i = 0; i < wbSource.length; i++) {
        const targetIdx = reverseDrop ? wbSource.length - 1 - i : i;
        const target = nextLb[targetIdx];
        wbSource[i].next_loser_match_id = target.id;
        wbSource[i].next_loser_slot = 'B';
        target.team_b_placeholder = `Kalah ${wbSource[i].match_code}`;
      }
    } else {
      // Minor round: halve curLb -> nextLb
      for (let i = 0; i < curLb.length; i++) {
        const target = nextLb[Math.floor(i / 2)];
        const slot = i % 2 === 0 ? 'A' : 'B';
        curLb[i].next_winner_match_id = target.id;
        curLb[i].next_winner_slot = slot;
        if (slot === 'A') target.team_a_placeholder = `Pemenang ${curLb[i].match_code}`;
        else target.team_b_placeholder = `Pemenang ${curLb[i].match_code}`;
      }
    }
  }

  // Grand Final (WB Final Winner vs LB Final Winner)
  const wbFinal = wbRounds[wbRoundCount - 1][0];
  const lbFinal = lbRounds[lbRoundCount - 1][0];
  const gf1 = createMatchObject({
    tournamentId,
    stageType: 'grand_final',
    bracketSide: 'center',
    roundNumber: wbRoundCount + 1,
    matchOrder: 1,
    matchCode: 'GF1',
    roundLabel: 'GRAND FINAL',
    dayNumber: startDay + wbRoundCount,
    bestOf: finalBestOf,
    teamAPlaceholder: `Pemenang ${wbFinal.match_code}`,
    teamBPlaceholder: `Pemenang ${lbFinal.match_code}`
  });
  wbFinal.next_winner_match_id = gf1.id;
  wbFinal.next_winner_slot = 'A';
  lbFinal.next_winner_match_id = gf1.id;
  lbFinal.next_winner_slot = 'B';
  allMatches.push(gf1);

  if (hasGrandFinalReset) {
    const gf2 = createMatchObject({
      tournamentId,
      stageType: 'grand_final_reset',
      bracketSide: 'center',
      roundNumber: wbRoundCount + 2,
      matchOrder: 1,
      matchCode: 'GF2',
      roundLabel: 'GRAND FINAL RESET',
      dayNumber: startDay + wbRoundCount,
      bestOf: finalBestOf,
      teamAPlaceholder: 'Jika Juara Lower Menang GF1',
      teamBPlaceholder: 'Kalah GF1 (Upper)'
    });
    gf1.next_winner_match_id = gf2.id;
    gf1.next_winner_slot = 'A';
    gf1.next_loser_match_id = gf2.id;
    gf1.next_loser_slot = 'B';
    allMatches.push(gf2);
  }

  resolveInitialByes(allMatches);
  return allMatches;
}

/**
 * 3. GROUP STAGE (Round-Robin with Anti-Same-School Group Assignment)
 */
function assignTeamsToGroups(teams, groupCount, separateSameSchool = true) {
  const letters = 'ABCDEFGHIJKLMNOP';
  const count = Math.max(1, Math.min(letters.length, Number(groupCount) || 2));
  const groups = Array.from({ length: count }, (_, idx) => ({
    name: letters[idx],
    teams: [],
    schoolCounts: new Map()
  }));

  // Respect teams that already have an explicit valid group_name assigned manually by Admin
  const unassigned = [];
  for (const t of teams) {
    const existing = String(t.group_name || '').trim().toUpperCase();
    const target = groups.find((g) => g.name === existing);
    if (target) {
      const sk = normalizeSchoolKey(t);
      target.teams.push(t);
      target.schoolCounts.set(sk, (target.schoolCounts.get(sk) || 0) + 1);
    } else {
      unassigned.push(t);
    }
  }

  if (unassigned.length > 0) {
    if (!separateSameSchool) {
      // Classic snake seeding
      unassigned.forEach((t, idx) => {
        const block = Math.floor(idx / count);
        const pos = idx % count;
        const gIdx = block % 2 === 0 ? pos : count - 1 - pos;
        const sk = normalizeSchoolKey(t);
        groups[gIdx].teams.push(t);
        groups[gIdx].schoolCounts.set(sk, (groups[gIdx].schoolCounts.get(sk) || 0) + 1);
      });
    } else {
      // Place multi-team schools first so each squad lands in a different group
      const bySchool = new Map();
      unassigned.forEach((t, idx) => {
        const sk = normalizeSchoolKey(t) || `__u_${t.id || idx}`;
        if (!bySchool.has(sk)) bySchool.set(sk, []);
        bySchool.get(sk).push(t);
      });
      const orderedSchools = Array.from(bySchool.entries()).sort((a, b) => b[1].length - a[1].length);
      for (const [sk, squadList] of orderedSchools) {
        for (const t of squadList) {
          // Pick group with minimum count of this school, tie-broken by smallest total size
          let chosen = groups[0];
          for (const g of groups) {
            const gSame = g.schoolCounts.get(sk) || 0;
            const cSame = chosen.schoolCounts.get(sk) || 0;
            if (gSame < cSame || (gSame === cSame && g.teams.length < chosen.teams.length)) {
              chosen = g;
            }
          }
          chosen.teams.push(t);
          chosen.schoolCounts.set(sk, (chosen.schoolCounts.get(sk) || 0) + 1);
        }
      }
    }
  }

  return groups.map((g) => ({ name: g.name, teams: g.teams }));
}

function generateRoundRobinForGroup(groupName, groupTeams, { tournamentId, bestOf = 3, startDay = 1 }) {
  const list = [...groupTeams];
  if (list.length < 2) return [];
  if (list.length % 2 === 1) list.push(null); // BYE dummy for odd group size

  const n = list.length;
  const totalRounds = n - 1;
  const matches = [];
  let seq = 1;

  for (let r = 0; r < totalRounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (!a || !b) continue;
      const swap = (r + i) % 2 === 1;
      const teamA = swap ? b : a;
      const teamB = swap ? a : b;
      matches.push(
        createMatchObject({
          tournamentId,
          stageType: 'group',
          groupName,
          bracketSide: 'center',
          roundNumber: r + 1,
          matchOrder: seq,
          matchCode: `G${groupName}-${seq}`,
          roundLabel: `GRUP ${groupName} • RONDE ${r + 1}`,
          dayNumber: startDay + r,
          bestOf,
          teamAId: teamA.id,
          teamBId: teamB.id
        })
      );
      seq += 1;
    }
    // Circle rotation: keep index 0 fixed, rotate rest
    const last = list.pop();
    list.splice(1, 0, last);
  }

  return matches;
}

function generateGroupStage(teams, options = {}) {
  if (!Array.isArray(teams) || teams.length < 3) {
    throw new Error('Minimal 3 tim terverifikasi untuk membuat Fase Grup.');
  }
  const {
    tournamentId = crypto.randomUUID(),
    groupCount = 2,
    bestOf = 3,
    separateSameSchool = true,
    startDay = 1
  } = options;

  const groups = assignTeamsToGroups(teams, groupCount, separateSameSchool);
  const groupAssignments = {};
  const matches = [];

  for (const g of groups) {
    for (const t of g.teams) {
      groupAssignments[t.id] = g.name;
    }
    matches.push(
      ...generateRoundRobinForGroup(g.name, g.teams, { tournamentId, bestOf, startDay })
    );
  }

  return { groups, groupAssignments, matches };
}

/**
 * Promotes top-K teams from each group standing into Playoff (Single or Double Elimination)
 * using classic cross-seeding (e.g. A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2).
 */
function promoteGroupsToPlayoff(standingsByGroup, options = {}) {
  const {
    tournamentId = crypto.randomUUID(),
    advancePerGroup = 2,
    playoffFormat = 'single_elim',
    bestOf = 3,
    finalBestOf = bestOf,
    hasThirdPlace = true,
    hasGrandFinalReset = false,
    separateSameSchool = false, // Cross-seeding takes precedence by default unless requested
    startDay = 1
  } = options;

  const groupNames = Object.keys(standingsByGroup).sort();
  if (groupNames.length === 0) {
    throw new Error('Belum ada data klasemen grup untuk dipromosikan ke Playoff.');
  }

  const qualifiersByRank = [];
  for (let rank = 0; rank < advancePerGroup; rank++) {
    const rankSlice = [];
    for (const gName of groupNames) {
      const row = (standingsByGroup[gName] || [])[rank];
      if (row && row.team) rankSlice.push(row.team);
    }
    // Reverse order for runner-up / even ranks so group winners cross-match opposite groups
    if (rank % 2 === 1) rankSlice.reverse();
    qualifiersByRank.push(...rankSlice);
  }

  if (qualifiersByRank.length < 2) {
    throw new Error('Minimal 2 tim lolos untuk membuat babak Playoff.');
  }

  if (playoffFormat === 'double_elim' && qualifiersByRank.length >= 4) {
    return generateDoubleElimination(qualifiersByRank, {
      tournamentId,
      bestOf,
      finalBestOf,
      hasGrandFinalReset,
      separateSameSchool,
      startDay
    });
  }

  return generateSingleElimination(qualifiersByRank, {
    tournamentId,
    bestOf,
    finalBestOf,
    hasThirdPlace,
    separateSameSchool,
    startDay
  });
}

/**
 * Computes Podium Ranks 1, 2, 3, and 4 from current matches.
 */
function computePodium(tournament, matches, teamsById) {
  const getTeam = (id) => (id ? teamsById.get(id) || null : null);
  const podium = {
    first: null,
    second: null,
    third: null,
    fourth: null,
    thirdJoint: []
  };

  const gfReset = matches.find((m) => m.stage_type === 'grand_final_reset' && !m.is_bye);
  const gf1 = matches.find((m) => m.stage_type === 'grand_final' && !m.is_bye);
  const decisiveFinal =
    gfReset && (gfReset.status === 'finished' || gfReset.status === 'walkover')
      ? gfReset
      : gf1;

  if (decisiveFinal && (decisiveFinal.status === 'finished' || decisiveFinal.status === 'walkover')) {
    podium.first = getTeam(decisiveFinal.winner_team_id);
    podium.second = getTeam(decisiveFinal.loser_team_id);
  }

  // Third & Fourth place
  const thirdMatch = matches.find((m) => m.stage_type === 'third_place' && !m.is_bye);
  if (thirdMatch) {
    if (thirdMatch.status === 'finished' || thirdMatch.status === 'walkover') {
      podium.third = getTeam(thirdMatch.winner_team_id);
      podium.fourth = getTeam(thirdMatch.loser_team_id);
    }
    return podium;
  }

  // Double Elimination 3rd & 4th from Lower Bracket
  const lowerMatches = matches.filter((m) => m.stage_type === 'lower' && !m.is_bye);
  if (lowerMatches.length > 0) {
    const maxLbRound = Math.max(...lowerMatches.map((m) => m.round_number));
    const lowerFinal = lowerMatches.find((m) => m.round_number === maxLbRound);
    if (lowerFinal && (lowerFinal.status === 'finished' || lowerFinal.status === 'walkover')) {
      podium.third = getTeam(lowerFinal.loser_team_id);
    }
    const lowerSemi = lowerMatches.filter((m) => m.round_number === maxLbRound - 1);
    if (lowerSemi.length === 1 && (lowerSemi[0].status === 'finished' || lowerSemi[0].status === 'walkover')) {
      podium.fourth = getTeam(lowerSemi[0].loser_team_id);
    }
    return podium;
  }

  // Single Elimination without 3rd place match -> joint 3rd from Semifinals
  const upperMatches = matches.filter((m) => m.stage_type === 'upper' && !m.is_bye);
  if (upperMatches.length > 0) {
    const maxUpperRound = Math.max(...upperMatches.map((m) => m.round_number));
    const semis = upperMatches.filter((m) => m.round_number === maxUpperRound);
    const losers = semis
      .filter((m) => m.status === 'finished' || m.status === 'walkover')
      .map((m) => getTeam(m.loser_team_id))
      .filter(Boolean);
    podium.thirdJoint = losers;
  }

  return podium;
}

module.exports = {
  nextPowerOf2,
  buildStandardSeedOrder,
  normalizeSchoolKey,
  arrangeSlotsWithSameSchoolProtection,
  generateSingleElimination,
  generateDoubleElimination,
  assignTeamsToGroups,
  generateGroupStage,
  promoteGroupsToPlayoff,
  resolveInitialByes,
  computePodium
};
