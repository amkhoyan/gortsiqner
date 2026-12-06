-- D1 schema for the feedback endpoint (functions/api/feedback.ts).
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
  status TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created_at);
CREATE INDEX IF NOT EXISTS feedback_ip ON feedback(ip_hash, created_at);
