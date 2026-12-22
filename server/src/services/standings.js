'use strict';

/**
 * Calculates deterministic Group Stage Standings with tie-breakers:
 * 1. Points (desc)
 * 2. Head-to-Head wins among tied teams (desc)
 * 3. Game Difference (gameWins - gameLosses) (desc)
 * 4. Game Wins (desc)
 * 5. Seed order (asc), then team name (asc)
 */
function calculateGroupStandings(teams, matches, options = {}) {
  const pointsWin = Number.isFinite(Number(options.pointsWin)) ? Number(options.pointsWin) : 3;
  const pointsLoss = Number.isFinite(Number(options.pointsLoss)) ? Number(options.pointsLoss) : 0;

  const groupedTeams = new Map();
  for (const t of teams) {
    const g = String(t.group_name || '').trim().toUpperCase();
    if (!g) continue;
    if (!groupedTeams.has(g)) groupedTeams.set(g, []);
    groupedTeams.get(g).push(t);
  }

  const groupMatches = matches.filter((m) => m.stage_type === 'group' && m.group_name);
  const result = {};

  for (const [groupName, gTeams] of Array.from(groupedTeams.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const statsById = new Map();
    for (const team of gTeams) {
      statsById.set(team.id, {
        teamId: team.id,
        team,
        played: 0,
        wins: 0,
        losses: 0,
        gameWins: 0,
        gameLosses: 0,
        gameDiff: 0,
        points: 0
      });
    }

    const finishedGroupMatches = groupMatches.filter(
      (m) =>
        String(m.group_name).toUpperCase() === groupName &&
        (m.status === 'finished' || m.status === 'walkover') &&
        m.team_a_id &&
        m.team_b_id
    );

    for (const m of finishedGroupMatches) {
      const stA = statsById.get(m.team_a_id);
      const stB = statsById.get(m.team_b_id);
      if (!stA || !stB) continue;

      stA.played += 1;
      stB.played += 1;
      stA.gameWins += Number(m.score_a) || 0;
      stA.gameLosses += Number(m.score_b) || 0;
      stB.gameWins += Number(m.score_b) || 0;
      stB.gameLosses += Number(m.score_a) || 0;

      if (m.winner_team_id === m.team_a_id) {
        stA.wins += 1;
        stA.points += pointsWin;
        stB.losses += 1;
        stB.points += pointsLoss;
      } else if (m.winner_team_id === m.team_b_id) {
        stB.wins += 1;
        stB.points += pointsWin;
        stA.losses += 1;
        stA.points += pointsLoss;
      }
    }

    const rows = Array.from(statsById.values()).map((r) => ({
      ...r,
      gameDiff: r.gameWins - r.gameLosses
    }));

    // Build H2H lookup for tied points
    const h2hWins = (teamIdA, teamIdB) => {
      let aWins = 0;
      let bWins = 0;
      for (const m of finishedGroupMatches) {
        const pair =
          (m.team_a_id === teamIdA && m.team_b_id === teamIdB) ||
          (m.team_a_id === teamIdB && m.team_b_id === teamIdA);
        if (!pair) continue;
        if (m.winner_team_id === teamIdA) aWins += 1;
        else if (m.winner_team_id === teamIdB) bWins += 1;
      }
      return bWins - aWins;
    };

    rows.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const h2h = h2hWins(a.teamId, b.teamId);
      if (h2h !== 0) return h2h;
      if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
      if (b.gameWins !== a.gameWins) return b.gameWins - a.gameWins;
      if ((a.team.seed_order || 999) !== (b.team.seed_order || 999)) {
        return (a.team.seed_order || 999) - (b.team.seed_order || 999);
      }
      return String(a.team.name || '').localeCompare(String(b.team.name || ''));
    });

    result[groupName] = rows.map((row, idx) => ({
      rank: idx + 1,
      ...row
    }));
  }

  return result;
}

module.exports = { calculateGroupStandings };
