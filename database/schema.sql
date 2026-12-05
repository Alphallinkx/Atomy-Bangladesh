BEGIN;

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY,
  mobile text NOT NULL UNIQUE CHECK (mobile ~ '^\+8801[3-9][0-9]{8}$'),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_interest_idx ON leads ((payload->'values'->>'interest'));
CREATE INDEX IF NOT EXISTS leads_city_idx ON leads ((payload->>'city'));

CREATE TABLE IF NOT EXISTS lead_deliveries (
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('admin', 'confirmation', 'meta')),
  attempts integer NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  lease_id uuid,
  error_code text,
  PRIMARY KEY (lead_id, channel)
);

ALTER TABLE lead_deliveries ADD COLUMN IF NOT EXISTS provider_message_id text;

CREATE INDEX IF NOT EXISTS lead_deliveries_pending_idx ON lead_deliveries (available_at) WHERE delivered_at IS NULL;
CREATE TABLE IF NOT EXISTS media_assets (
  id uuid PRIMARY KEY,
  filename text NOT NULL,
  alt text NOT NULL DEFAULT '',
  mime_type text NOT NULL CHECK (mime_type = 'image/webp'),
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS content_translations (
  locale text NOT NULL CHECK (locale IN ('en', 'bn')),
  field text NOT NULL,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (locale, field)
);

CREATE TABLE IF NOT EXISTS content_images (
  slot text PRIMARY KEY,
  media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS seo_pages (
  locale text NOT NULL CHECK (locale IN ('en', 'bn')),
  page text NOT NULL CHECK (page IN ('home', 'privacy')),
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  image_id uuid REFERENCES media_assets(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (locale, page)
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  username varchar(64) PRIMARY KEY,
  password_hash text NOT NULL CHECK (password_hash ~ '^[A-Za-z0-9_-]{22}[.][A-Za-z0-9_-]{43}$')
);

COMMIT;
