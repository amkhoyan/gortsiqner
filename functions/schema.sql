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

-- Tool usage counter (functions/api/usage.ts): one number per UTC day and tool.
-- No visitor data at all, only how many times each tool page was opened.
CREATE TABLE IF NOT EXISTS tool_usage (
  day TEXT NOT NULL,
  tool TEXT NOT NULL,
  opens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, tool)
);
