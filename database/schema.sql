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
COMMIT;
