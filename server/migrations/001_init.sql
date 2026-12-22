-- ============================================================================
-- MSA Tournament Portal — Migration 001: Initial Schema
-- Dirancang portabel & kompatibel lintas versi PostgreSQL (PG 10 sampai PG 19+)
-- - Tidak membutuhkan ekstensi (pgcrypto / uuid-ossp) maupun hak SUPERUSER
-- - UUID dibangkitkan dari layer aplikasi (Node.js crypto.randomUUID)
-- - Hanya menggunakan sintaks standar PostgreSQL 10+
-- ============================================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('superadmin', 'operator')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tournaments (
  id UUID PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  game_name TEXT NOT NULL DEFAULT 'Mobile Legends: Bang Bang',
  format TEXT NOT NULL DEFAULT 'single_elim' CHECK (format IN ('single_elim', 'double_elim', 'group_playoff')),
  playoff_format TEXT NOT NULL DEFAULT 'single_elim' CHECK (playoff_format IN ('single_elim', 'double_elim')),
  bracket_layout TEXT NOT NULL DEFAULT 'standard' CHECK (bracket_layout IN ('standard', 'split')),
  has_third_place BOOLEAN NOT NULL DEFAULT TRUE,
  has_grand_final_reset BOOLEAN NOT NULL DEFAULT FALSE,
  separate_same_school BOOLEAN NOT NULL DEFAULT TRUE,
  group_count INTEGER NOT NULL DEFAULT 4 CHECK (group_count >= 1 AND group_count <= 16),
  advance_per_group INTEGER NOT NULL DEFAULT 2 CHECK (advance_per_group >= 1 AND advance_per_group <= 8),
  default_best_of INTEGER NOT NULL DEFAULT 3 CHECK (default_best_of IN (1, 3, 5, 7)),
  points_win INTEGER NOT NULL DEFAULT 3,
  points_loss INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'registration', 'ongoing', 'completed')),
  registration_open BOOLEAN NOT NULL DEFAULT FALSE,
  logo_url TEXT NOT NULL DEFAULT '',
  banner_url TEXT NOT NULL DEFAULT '',
  rules_markdown TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  obs_api_key TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  institution TEXT NOT NULL DEFAULT '',
  squad_label TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#f59e0b',
  captain_name TEXT NOT NULL DEFAULT '',
  captain_contact TEXT NOT NULL DEFAULT '',
  seed_order INTEGER NOT NULL DEFAULT 0,
  group_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'verified' CHECK (status IN ('pending', 'verified', 'disqualified')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_teams_tournament_name UNIQUE (tournament_id, name)
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  in_game_name TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  game_id TEXT NOT NULL DEFAULT '',
  game_server TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  slot_order INTEGER NOT NULL DEFAULT 1 CHECK (slot_order >= 1 AND slot_order <= 15),
  is_starter BOOLEAN NOT NULL DEFAULT TRUE,
  is_captain BOOLEAN NOT NULL DEFAULT FALSE,
  photo_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  stage_type TEXT NOT NULL CHECK (stage_type IN ('group', 'upper', 'lower', 'third_place', 'grand_final', 'grand_final_reset')),
  group_name TEXT NOT NULL DEFAULT '',
  bracket_side TEXT NOT NULL DEFAULT 'center' CHECK (bracket_side IN ('left', 'right', 'center')),
  round_number INTEGER NOT NULL DEFAULT 1,
  match_order INTEGER NOT NULL DEFAULT 1,
  match_code TEXT NOT NULL,
  round_label TEXT NOT NULL DEFAULT '',
  day_number INTEGER NOT NULL DEFAULT 1,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  best_of INTEGER NOT NULL DEFAULT 3 CHECK (best_of IN (1, 3, 5, 7)),
  team_a_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  team_b_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  team_a_placeholder TEXT NOT NULL DEFAULT '',
  team_b_placeholder TEXT NOT NULL DEFAULT '',
  score_a INTEGER NOT NULL DEFAULT 0 CHECK (score_a >= 0),
  score_b INTEGER NOT NULL DEFAULT 0 CHECK (score_b >= 0),
  winner_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  loser_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  is_bye BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'live', 'finished', 'walkover')),
  next_winner_match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
  next_winner_slot TEXT CHECK (next_winner_slot IS NULL OR next_winner_slot IN ('A', 'B')),
  next_loser_match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
  next_loser_slot TEXT CHECK (next_loser_slot IS NULL OR next_loser_slot IN ('A', 'B')),
  mvp_name TEXT NOT NULL DEFAULT '',
  mvp_hero TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS backup_logs (
  id BIGSERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  storage_type TEXT NOT NULL DEFAULT 'local' CHECK (storage_type IN ('local', 'gdrive', 'local+gdrive')),
  size_bytes BIGINT NOT NULL DEFAULT 0,
  sha256 TEXT NOT NULL DEFAULT '',
  gdrive_file_id TEXT NOT NULL DEFAULT '',
  gdrive_web_link TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'partial', 'failed')),
  error_message TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_teams_tournament_status
  ON teams (tournament_id, status, seed_order);

CREATE INDEX IF NOT EXISTS idx_teams_institution
  ON teams (tournament_id, institution);

CREATE INDEX IF NOT EXISTS idx_players_team_slot
  ON players (team_id, slot_order);

CREATE INDEX IF NOT EXISTS idx_matches_tournament_stage
  ON matches (tournament_id, stage_type, round_number, match_order);

CREATE INDEX IF NOT EXISTS idx_matches_tournament_schedule
  ON matches (tournament_id, day_number, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tournament_created
  ON audit_logs (tournament_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_backup_logs_created
  ON backup_logs (created_at DESC);
