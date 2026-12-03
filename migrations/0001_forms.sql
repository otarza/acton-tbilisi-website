-- Website form data (Cloudflare D1, EU jurisdiction). See docs/BACKEND.md.
-- Times are ISO 8601 strings in UTC. Apply with: npx wrangler d1 migrations apply acton-forms --remote

-- The exact consent wording a person agreed to. Add a new version whenever the wording on the site changes.
CREATE TABLE consent_texts (
  version    TEXT PRIMARY KEY,
  form       TEXT NOT NULL,
  text_ka    TEXT NOT NULL,
  valid_from TEXT NOT NULL
);
INSERT INTO consent_texts (version, form, text_ka, valid_from) VALUES
  ('contact-2026-11', 'lead, club', 'ვეთანხმები, რომ სკოლა დამიკავშირდეს ამ ნომერზე.', '2026-11-01T00:00:00Z'),
  ('newsletter-2026-12', 'newsletter', 'ვეთანხმები, რომ სკოლამ კვირაში ერთხელ მომწეროს ამ მისამართზე. გამოწერის გაუქმება ნებისმიერ დროს შეიძლება.', '2026-12-03T00:00:00Z');

-- "Book a meeting" requests (kind = lead) and club sign-ups (kind = club). Never the child's name.
CREATE TABLE submissions (
  id              TEXT PRIMARY KEY,          -- also written to the Sheet row (column "ID")
  kind            TEXT NOT NULL CHECK (kind IN ('lead', 'club')),
  received_at     TEXT NOT NULL,
  parent_name     TEXT NOT NULL,
  phone           TEXT NOT NULL,
  child_age       INTEGER,
  preferred_time  TEXT,                      -- lead only
  clubs           TEXT,                      -- club only: JSON array of club names
  school          TEXT CHECK (school IN ('ours', 'other')),
  source          TEXT,                      -- home-join, mobile-sheet, clubs
  page            TEXT,
  consent_version TEXT NOT NULL REFERENCES consent_texts(version),
  consented_at    TEXT NOT NULL,
  sheet_synced_at TEXT,                      -- NULL until the Google Sheet has the row
  notified_at     TEXT,                      -- NULL until staff were told (Telegram)
  attempts        INTEGER NOT NULL DEFAULT 0,
  last_error      TEXT,
  purge_after     TEXT NOT NULL              -- deleted by the jobs Worker after this time
);
CREATE INDEX submissions_pending ON submissions (received_at) WHERE sheet_synced_at IS NULL OR notified_at IS NULL;
CREATE INDEX submissions_purge ON submissions (purge_after);

-- Weekly email, double opt-in.
CREATE TABLE subscribers (
  email           TEXT PRIMARY KEY,          -- lowercased
  status          TEXT NOT NULL CHECK (status IN ('pending', 'active', 'unsubscribed')),
  token           TEXT NOT NULL UNIQUE,      -- confirm and unsubscribe links
  page            TEXT,
  consent_version TEXT NOT NULL REFERENCES consent_texts(version),
  created_at      TEXT NOT NULL,
  confirm_sent_at TEXT,
  confirmed_at    TEXT,
  unsubscribed_at TEXT
);
CREATE INDEX subscribers_status ON subscribers (status);

-- Anonymous.
CREATE TABLE votes (
  id         INTEGER PRIMARY KEY,
  question   INTEGER NOT NULL,
  option     INTEGER NOT NULL CHECK (option BETWEEN 0 AND 3),
  created_at TEXT NOT NULL
);
CREATE INDEX votes_question ON votes (question, option);

CREATE TABLE feedback (
  id         INTEGER PRIMARY KEY,
  article    TEXT NOT NULL,
  helpful    INTEGER NOT NULL CHECK (helpful IN (0, 1)),
  created_at TEXT NOT NULL
);
