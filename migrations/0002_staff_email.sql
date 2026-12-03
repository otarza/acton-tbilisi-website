-- Staff email alerts (list in the STAFF_EMAILS secret), tracked like the Sheet copy and Telegram alert.
ALTER TABLE submissions ADD COLUMN emailed_at TEXT;
DROP INDEX IF EXISTS submissions_pending;
CREATE INDEX submissions_pending ON submissions (received_at)
  WHERE sheet_synced_at IS NULL OR notified_at IS NULL OR emailed_at IS NULL;
