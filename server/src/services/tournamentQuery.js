'use strict';

const { query } = require('../db/pool');
const { calculateGroupStandings } = require('./standings');
const { computePodium } = require('./bracketEngine');

function isUuid(val) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));
}

async function getTournamentFullSnapshot(identifier, { includePrivate = false } = {}) {
  const byId = isUuid(identifier);
  const tRes = await query(
    byId ? 'SELECT * FROM tournaments WHERE id = $1' : 'SELECT * FROM tournaments WHERE slug = $1',
    [byId ? identifier : String(identifier).toLowerCase()]
  );
  if (tRes.rowCount === 0) return null;

  const rawTournament = tRes.rows[0];
  const tournament = includePrivate
    ? rawTournament
    : {
        id: rawTournament.id,
        slug: rawTournament.slug,
        name: rawTournament.name,
        subtitle: rawTournament.subtitle,
        game_name: rawTournament.game_name,
        format: rawTournament.format,
        playoff_format: rawTournament.playoff_format,
        bracket_layout: rawTournament.bracket_layout,
        has_third_place: rawTournament.has_third_place,
        has_grand_final_reset: rawTournament.has_grand_final_reset,
        separate_same_school: rawTournament.separate_same_school,
        group_count: rawTournament.group_count,
        advance_per_group: rawTournament.advance_per_group,
        default_best_of: rawTournament.default_best_of,
        points_win: rawTournament.points_win,
        points_loss: rawTournament.points_loss,
        status: rawTournament.status,
        registration_open: rawTournament.registration_open,
        logo_url: rawTournament.logo_url,
        banner_url: rawTournament.banner_url,
        rules_markdown: rawTournament.rules_markdown,
        start_date: rawTournament.start_date,
        end_date: rawTournament.end_date,
        created_at: rawTournament.created_at,
        updated_at: rawTournament.updated_at
      };

  const teamsRes = await query(
    includePrivate
      ? 'SELECT * FROM teams WHERE tournament_id = $1 ORDER BY seed_order ASC, created_at ASC'
      : "SELECT id, tournament_id, name, short_name, institution, squad_label, logo_url, color, captain_name, seed_order, group_name, status, created_at FROM teams WHERE tournament_id = $1 AND status = 'verified' ORDER BY seed_order ASC, created_at ASC",
    [rawTournament.id]
  );

  const teamIds = teamsRes.rows.map((t) => t.id);
  const playersByTeam = new Map();
  if (teamIds.length > 0) {
    const pRes = await query(
      `SELECT id, team_id, in_game_name, ${includePrivate ? 'full_name, game_id, game_server,' : ''} role, slot_order, is_starter, is_captain, photo_url
       FROM players
       WHERE team_id = ANY($1::uuid[])
       ORDER BY slot_order ASC, created_at ASC`,
      [teamIds]
    );
    for (const p of pRes.rows) {
      if (!playersByTeam.has(p.team_id)) playersByTeam.set(p.team_id, []);
      playersByTeam.get(p.team_id).push(p);
    }
  }

  const teams = teamsRes.rows.map((t) => ({
    ...t,
    players: playersByTeam.get(t.id) || []
  }));

  const matchesRes = await query(
    `SELECT * FROM matches
     WHERE tournament_id = $1
     ORDER BY
       CASE stage_type
         WHEN 'group' THEN 1
         WHEN 'upper' THEN 2
         WHEN 'lower' THEN 3
         WHEN 'third_place' THEN 4
         WHEN 'grand_final' THEN 5
         WHEN 'grand_final_reset' THEN 6
         ELSE 9
       END,
       group_name ASC,
       round_number ASC,
       match_order ASC`,
    [rawTournament.id]
  );

  const matches = matchesRes.rows;
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const verifiedTeams = teams.filter((t) => t.status === 'verified');
  const standings = calculateGroupStandings(verifiedTeams, matches, {
    pointsWin: rawTournament.points_win,
    pointsLoss: rawTournament.points_loss
  });
  const podium = computePodium(rawTournament, matches, teamsById);

  return {
    tournament,
    teams,
    matches,
    standings,
    podium,
    serverTime: Date.now()
  };
}

module.exports = { getTournamentFullSnapshot, isUuid };
