-- Link to the request's row in the Google Sheet (returned by the Apps Script), used by the Telegram button.
ALTER TABLE submissions ADD COLUMN sheet_url TEXT;
