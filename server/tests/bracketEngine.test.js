'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generateSingleElimination,
  generateDoubleElimination,
  generateGroupStage,
  promoteGroupsToPlayoff,
  computePodium,
  normalizeSchoolKey
} = require('../src/services/bracketEngine');
const { calculateGroupStandings } = require('../src/services/standings');

function makeTeams(count, overrides = {}) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `team-${idx + 1}`,
    name: overrides[idx]?.name || `SEKOLAH ${idx + 1}`,
    short_name: `S${idx + 1}`,
    institution: overrides[idx]?.institution || `SEKOLAH ${idx + 1}`,
    seed_order: idx + 1,
    group_name: ''
  }));
}

/**
 * Simulates finishing an entire bracket in-memory to prove zero deadlocks & valid podiums.
 */
function simulateFullBracket(matches, { pickBInGF1 = false } = {}) {
  const byId = new Map(matches.map((m) => [m.id, m]));

  const placeSlot = (targetId, slot, teamId) => {
    if (!targetId || !slot) return;
    const t = byId.get(targetId);
    if (!t) return;
    if (slot === 'A') t.team_a_id = teamId;
    else t.team_b_id = teamId;

    const aBye = !t.team_a_id && t.team_a_placeholder === 'BYE';
    const bBye = !t.team_b_id && t.team_b_placeholder === 'BYE';
    if (t.team_a_id && bBye) {
      t.is_bye = true;
      t.status = 'finished';
      t.winner_team_id = t.team_a_id;
      placeSlot(t.next_winner_match_id, t.next_winner_slot, t.team_a_id);
    } else if (t.team_b_id && aBye) {
      t.is_bye = true;
      t.status = 'finished';
      t.winner_team_id = t.team_b_id;
      placeSlot(t.next_winner_match_id, t.next_winner_slot, t.team_b_id);
    } else if (t.team_a_id && t.team_b_id && t.status === 'pending') {
      t.status = 'scheduled';
    }
  };

  let guard = 0;
  while (guard < 200) {
    guard += 1;
    const playable = matches.find((m) => m.status === 'scheduled' && m.team_a_id && m.team_b_id);
    if (!playable) break;

    const lbWinsGF1 = pickBInGF1 && playable.stage_type === 'grand_final';
    playable.score_a = lbWinsGF1 ? 1 : 2;
    playable.score_b = lbWinsGF1 ? 2 : 1;
    playable.winner_team_id = lbWinsGF1 ? playable.team_b_id : playable.team_a_id;
    playable.loser_team_id = lbWinsGF1 ? playable.team_a_id : playable.team_b_id;
    playable.status = 'finished';

    if (playable.stage_type === 'grand_final' && playable.next_winner_match_id) {
      const gf2 = byId.get(playable.next_winner_match_id);
      if (gf2 && gf2.stage_type === 'grand_final_reset') {
        if (playable.winner_team_id === playable.team_b_id) {
          gf2.team_a_id = playable.team_a_id;
          gf2.team_b_id = playable.team_b_id;
          gf2.status = 'scheduled';
        } else {
          gf2.is_bye = true;
          gf2.status = 'finished';
        }
        continue;
      }
    }

    placeSlot(playable.next_winner_match_id, playable.next_winner_slot, playable.winner_team_id);
    placeSlot(playable.next_loser_match_id, playable.next_loser_slot, playable.loser_team_id);
  }

  return matches;
}

test('Single Elimination 8 teams with 3rd/4th place & Split Left-Right sides', () => {
  const teams = makeTeams(8);
  const matches = generateSingleElimination(teams, { hasThirdPlace: true });
  assert.equal(matches.length, 8); // 4 QF + 2 SF + 1 Final + 1 Third Place

  const r1 = matches.filter((m) => m.stage_type === 'upper' && m.round_number === 1);
  assert.deepEqual(
    r1.map((m) => m.bracket_side),
    ['left', 'left', 'right', 'right']
  );

  const third = matches.find((m) => m.stage_type === 'third_place');
  assert.ok(third, '3rd/4th place match exists');
  assert.equal(third.bracket_side, 'center');

  simulateFullBracket(matches);
  const unfinished = matches.filter((m) => m.status !== 'finished');
  assert.equal(unfinished.length, 0);

  const podium = computePodium({}, matches, new Map(teams.map((t) => [t.id, t])));
  assert.ok(podium.first && podium.second && podium.third && podium.fourth);
  const uniquePodium = new Set([podium.first.id, podium.second.id, podium.third.id, podium.fourth.id]);
  assert.equal(uniquePodium.size, 4, 'Juara 1, 2, 3, 4 harus 4 tim berbeda');
});

test('Single Elimination non-power-of-2 (6 teams) auto-advances BYEs cleanly', () => {
  const teams = makeTeams(6);
  const matches = generateSingleElimination(teams, { hasThirdPlace: true });
  const byes = matches.filter((m) => m.is_bye);
  assert.equal(byes.length, 2);

  simulateFullBracket(matches);
  const unfinished = matches.filter((m) => m.status !== 'finished');
  assert.equal(unfinished.length, 0);

  const podium = computePodium({}, matches, new Map(teams.map((t) => [t.id, t])));
  assert.equal(new Set([podium.first.id, podium.second.id, podium.third.id, podium.fourth.id]).size, 4);
});

test('Same-School Protection splits Tim A & Tim B onto opposite sides of bracket', () => {
  const teams = makeTeams(8, {
    0: { name: 'SMPN 1 PUGER (A)', institution: 'SMPN 1 PUGER' },
    1: { name: 'SMPN 1 PUGER (B)', institution: 'SMPN 1 PUGER' },
    2: { name: 'MTS AL-AMIEN (A)', institution: 'MTS AL-AMIEN' },
    3: { name: 'MTS AL-AMIEN (B)', institution: 'MTS AL-AMIEN' }
  });
  const matches = generateSingleElimination(teams, { separateSameSchool: true });
  const r1 = matches.filter((m) => m.stage_type === 'upper' && m.round_number === 1);

  const findSide = (teamId) => {
    const m = r1.find((x) => x.team_a_id === teamId || x.team_b_id === teamId);
    return m ? m.bracket_side : null;
  };

  assert.notEqual(findSide('team-1'), findSide('team-2'), 'SMPN 1 PUGER A & B harus beda sisi bagan (Kiri vs Kanan)');
  assert.notEqual(findSide('team-3'), findSide('team-4'), 'MTS AL-AMIEN A & B harus beda sisi bagan (Kiri vs Kanan)');
});

test('normalizeSchoolKey detects school name even without explicit institution field', () => {
  assert.equal(normalizeSchoolKey({ name: 'SMPN 1 PUGER (A)', institution: '' }), 'smpn 1 puger');
  assert.equal(normalizeSchoolKey({ name: 'SMPN 1 PUGER B', institution: '' }), 'smpn 1 puger');
  assert.equal(normalizeSchoolKey({ name: 'SMPN 1 PUGER TIM A', institution: '' }), 'smpn 1 puger');
});

for (const n of [4, 5, 6, 7, 8, 10, 12]) {
  test(`Double Elimination completes cleanly without deadlock for ${n} teams`, () => {
    const teams = makeTeams(n);
    const matches = generateDoubleElimination(teams, { hasGrandFinalReset: true });
    simulateFullBracket(matches, { pickBInGF1: true }); // Trigger Grand Final Reset!

    const unfinished = matches.filter((m) => m.status !== 'finished');
    assert.equal(unfinished.length, 0, `Semua match untuk ${n} tim harus bisa selesai`);

    const podium = computePodium({}, matches, new Map(teams.map((t) => [t.id, t])));
    assert.ok(podium.first && podium.second && podium.third && podium.fourth, `Podium 1-4 terisi untuk ${n} tim`);
    assert.equal(
      new Set([podium.first.id, podium.second.id, podium.third.id, podium.fourth.id]).size,
      4
    );
  });
}

test('Group Stage separates same-school squads across groups and promotes to Playoff', () => {
  const teams = makeTeams(8, {
    0: { name: 'SMPN 1 BALUNG (A)', institution: 'SMPN 1 BALUNG' },
    1: { name: 'SMPN 1 BALUNG (B)', institution: 'SMPN 1 BALUNG' }
  });
  const { groups, groupAssignments, matches } = generateGroupStage(teams, {
    groupCount: 2,
    separateSameSchool: true
  });

  assert.equal(groups.length, 2);
  assert.notEqual(groupAssignments['team-1'], groupAssignments['team-2'], 'Tim A & B satu sekolah dipisah grup');
  assert.equal(matches.length, 12); // 2 groups * C(4,2) = 12 matches

  // Assign group_name onto teams & finish all group matches
  teams.forEach((t) => {
    t.group_name = groupAssignments[t.id];
  });
  for (const m of matches) {
    m.score_a = 2;
    m.score_b = 0;
    m.winner_team_id = m.team_a_id;
    m.loser_team_id = m.team_b_id;
    m.status = 'finished';
  }

  const standings = calculateGroupStandings(teams, matches, { pointsWin: 3, pointsLoss: 0 });
  assert.equal(standings.A.length, 4);
  assert.equal(standings.B.length, 4);

  const playoffMatches = promoteGroupsToPlayoff(standings, {
    advancePerGroup: 2,
    playoffFormat: 'single_elim',
    hasThirdPlace: true
  });
  assert.equal(playoffMatches.length, 4); // 2 SF + 1 Final + 1 Third Place
});
