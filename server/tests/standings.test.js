'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateGroupStandings } = require('../src/services/standings');

test('Standings tie-breaker resolves Points -> Head-to-Head -> Game Diff -> Game Wins', () => {
  const teams = [
    { id: 't1', name: 'TIM 1', group_name: 'A', seed_order: 1 },
    { id: 't2', name: 'TIM 2', group_name: 'A', seed_order: 2 },
    { id: 't3', name: 'TIM 3', group_name: 'A', seed_order: 3 }
  ];

  // t1 & t2 both finish 1W-1L (3 pts), but t2 beat t1 head-to-head!
  const matches = [
    {
      stage_type: 'group',
      group_name: 'A',
      team_a_id: 't1',
      team_b_id: 't2',
      score_a: 1,
      score_b: 2,
      winner_team_id: 't2',
      status: 'finished'
    },
    {
      stage_type: 'group',
      group_name: 'A',
      team_a_id: 't1',
      team_b_id: 't3',
      score_a: 2,
      score_b: 0,
      winner_team_id: 't1',
      status: 'finished'
    },
    {
      stage_type: 'group',
      group_name: 'A',
      team_a_id: 't2',
      team_b_id: 't3',
      score_a: 0,
      score_b: 2,
      winner_team_id: 't3',
      status: 'finished'
    }
  ];

  // All three have 3 points (3-way circle), so H2H is 0 between pair? Let's verify pairwise:
  // Actually let's test clean 2-way tie: t3 loses both, t1 beats t3 2-0, t2 beats t1 2-1 and loses to t3 -> wait:
  // Better: 4 teams where t2 beats t1 H2H and both end with 6 points!
  const teams4 = [
    ...teams,
    { id: 't4', name: 'TIM 4', group_name: 'A', seed_order: 4 }
  ];
  const matches4 = [
    // t2 beats t1 (2-1)
    { stage_type: 'group', group_name: 'A', team_a_id: 't1', team_b_id: 't2', score_a: 1, score_b: 2, winner_team_id: 't2', status: 'finished' },
    // t1 beats t3 (2-0) and t4 (2-0) -> t1 has 2W 1L, 6pts, GD +3
    { stage_type: 'group', group_name: 'A', team_a_id: 't1', team_b_id: 't3', score_a: 2, score_b: 0, winner_team_id: 't1', status: 'finished' },
    { stage_type: 'group', group_name: 'A', team_a_id: 't1', team_b_id: 't4', score_a: 2, score_b: 0, winner_team_id: 't1', status: 'finished' },
    // t2 beats t4 (2-1) and loses to t3 (1-2) -> t2 has 2W 1L, 6pts, GD +1
    { stage_type: 'group', group_name: 'A', team_a_id: 't2', team_b_id: 't4', score_a: 2, score_b: 1, winner_team_id: 't2', status: 'finished' },
    { stage_type: 'group', group_name: 'A', team_a_id: 't2', team_b_id: 't3', score_a: 1, score_b: 2, winner_team_id: 't3', status: 'finished' },
    // t3 loses to t4 (0-2) -> t3 & t4 have 1W 2L (3pts)
    { stage_type: 'group', group_name: 'A', team_a_id: 't3', team_b_id: 't4', score_a: 0, score_b: 2, winner_team_id: 't4', status: 'finished' }
  ];

  const standings = calculateGroupStandings(teams4, matches4, { pointsWin: 3, pointsLoss: 0 });
  assert.equal(standings.A[0].teamId, 't2', 't2 menang H2H atas t1 meski GD lebih kecil');
  assert.equal(standings.A[1].teamId, 't1');
  assert.equal(standings.A[2].teamId, 't4', 't4 menang H2H atas t3');
  assert.equal(standings.A[3].teamId, 't3');
});
