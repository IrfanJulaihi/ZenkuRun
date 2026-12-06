-- ZenkuRun Cloudflare D1 Database Schema (SQLite)
-- Execute with: npx wrangler d1 execute zenkurun-db --file=./d1-schema.sql

-- 1. Running Shoes / Gear
CREATE TABLE IF NOT EXISTS running_shoes (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  max_mileage_km REAL NOT NULL DEFAULT 650,
  initial_mileage_km REAL NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_retired INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  purchase_date TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Activities Table
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  date TEXT NOT NULL,
  distance_km REAL NOT NULL,
  duration_seconds INTEGER NOT NULL,
  workout_type TEXT NOT NULL,
  location TEXT,
  video_url TEXT,
  avg_heart_rate INTEGER,
  max_heart_rate INTEGER,
  effort INTEGER NOT NULL CHECK (effort BETWEEN 1 AND 10),
  cadence INTEGER,
  terrain TEXT,
  feeling TEXT,
  shoe_id TEXT REFERENCES running_shoes(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activities_date ON activities (date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_shoe ON activities (shoe_id);

-- 3. Recovery & Soreness Check-ins
CREATE TABLE IF NOT EXISTS recovery_checkins (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  date TEXT NOT NULL UNIQUE,
  sleep_hours REAL NOT NULL,
  sleep_quality INTEGER NOT NULL CHECK (sleep_quality BETWEEN 1 AND 5),
  muscle_soreness INTEGER NOT NULL CHECK (muscle_soreness BETWEEN 1 AND 10),
  soreness_areas TEXT NOT NULL DEFAULT '[]', -- JSON stringified array
  energy_level INTEGER NOT NULL CHECK (energy_level BETWEEN 1 AND 10),
  mental_readiness INTEGER NOT NULL CHECK (mental_readiness BETWEEN 1 AND 10),
  resting_heart_rate INTEGER,
  readiness_score INTEGER NOT NULL CHECK (readiness_score BETWEEN 0 AND 100),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recovery_date ON recovery_checkins (date DESC);

-- 4. Weekly Training Plans
CREATE TABLE IF NOT EXISTS weekly_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  week_start_date TEXT NOT NULL,
  name TEXT NOT NULL,
  focus TEXT NOT NULL,
  workouts TEXT NOT NULL DEFAULT '[]', -- JSON stringified array of planned workouts
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
