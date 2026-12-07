-- D1 schema for the feedback endpoint (functions/api/feedback.ts).
-- Columns added later on the live db (2026-12-06):
--   ALTER TABLE feedback ADD COLUMN triage_note TEXT;
--   ALTER TABLE feedback ADD COLUMN env TEXT NOT NULL DEFAULT 'stage';
-- Apply once: npx wrangler d1 execute gortsiqner-feedback --remote --file=functions/schema.sql
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  kind TEXT NOT NULL CHECK (kind IN ('bug','idea','other')),
  tool TEXT,
  message TEXT NOT NULL,
  contact TEXT,
  page TEXT,
  locale TEXT,
  user_agent TEXT,
  ip_hash TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  triage_note TEXT,                      -- written by the hourly triage job
  env TEXT NOT NULL DEFAULT 'stage'      -- 'stage' | 'prod' | 'preview' | 'dev', set by the server from the host
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created_at);
CREATE INDEX IF NOT EXISTS feedback_ip ON feedback(ip_hash, created_at);

-- Tool usage counter (functions/api/usage.ts). No visitor data at all, only
-- how many times each tool page was opened.
-- First version, one number per UTC day and tool (all stage); no longer written.
CREATE TABLE IF NOT EXISTS tool_usage (
  day TEXT NOT NULL,
  tool TEXT NOT NULL,
  opens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, tool)
);

-- Current counter: one number per UTC day, environment and tool. env is set by
-- the server from the page's origin: 'stage' | 'prod' | 'preview' | 'dev'.
CREATE TABLE IF NOT EXISTS tool_opens (
  day TEXT NOT NULL,
  env TEXT NOT NULL,
  tool TEXT NOT NULL,
  opens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, env, tool)
);
-- What the admin page and dashboard read: both tables, old rows as stage.
CREATE VIEW IF NOT EXISTS tool_usage_all AS
  SELECT day, env, tool, opens FROM tool_opens
  UNION ALL SELECT day, 'stage' AS env, tool, opens FROM tool_usage;
