-- English version of the site (2026-12-03): which language the form was filled in, and the English wording of each
-- consent version (the English sentence is a translation of the same consent, so the version stays the same).
-- Nullable columns: the site keeps working whether or not this migration has been applied yet.
ALTER TABLE submissions ADD COLUMN lang TEXT;
ALTER TABLE subscribers ADD COLUMN lang TEXT;
ALTER TABLE consent_texts ADD COLUMN text_en TEXT;
UPDATE consent_texts SET text_en = 'I agree that the school may contact me on this number.' WHERE version = 'contact-2026-11';
UPDATE consent_texts SET text_en = 'I agree that the school may email me once a week at this address. I can unsubscribe at any time.' WHERE version = 'newsletter-2026-12';
