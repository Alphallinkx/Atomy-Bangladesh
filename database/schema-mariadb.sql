-- In phpMyAdmin, select the cPanel database before importing this file.
CREATE TABLE IF NOT EXISTS leads (
  id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  mobile VARCHAR(16) CHARACTER SET ascii NOT NULL UNIQUE,
  payload JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  interest VARCHAR(24) GENERATED ALWAYS AS (JSON_UNQUOTE(JSON_EXTRACT(payload, '$.values.interest'))) PERSISTENT,
  city VARCHAR(120) GENERATED ALWAYS AS (JSON_UNQUOTE(JSON_EXTRACT(payload, '$.city'))) PERSISTENT,
  CONSTRAINT leads_mobile_check CHECK (mobile REGEXP '^[+]8801[3-9][0-9]{8}$'),
  INDEX leads_created_idx (created_at, id),
  INDEX leads_interest_idx (interest)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lead_deliveries (
  lead_id CHAR(36) CHARACTER SET ascii NOT NULL,
  channel VARCHAR(16) CHARACTER SET ascii NOT NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  available_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  delivered_at DATETIME(3),
  lease_id CHAR(36) CHARACTER SET ascii,
  error_code TEXT,
  provider_message_id TEXT,
  PRIMARY KEY (lead_id, channel),
  CONSTRAINT delivery_channel_check CHECK (channel IN ('admin', 'confirmation', 'meta')),
  CONSTRAINT delivery_lead_fk FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  INDEX deliveries_pending_idx (delivered_at, available_at, lead_id, channel),
  INDEX deliveries_lease_idx (lease_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  filename VARCHAR(180) NOT NULL,
  alt VARCHAR(500) NOT NULL DEFAULT '',
  mime_type VARCHAR(16) CHARACTER SET ascii NOT NULL,
  width INT UNSIGNED NOT NULL,
  height INT UNSIGNED NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  CONSTRAINT media_type_check CHECK (mime_type = 'image/webp'),
  CONSTRAINT media_size_check CHECK (width > 0 AND height > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_translations (
  locale CHAR(2) CHARACTER SET ascii NOT NULL,
  field VARCHAR(255) CHARACTER SET ascii NOT NULL,
  value TEXT NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (locale, field),
  CONSTRAINT content_locale_check CHECK (locale IN ('en', 'bn'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_images (
  slot VARCHAR(100) CHARACTER SET ascii PRIMARY KEY,
  media_id CHAR(36) CHARACTER SET ascii NOT NULL,
  CONSTRAINT content_media_fk FOREIGN KEY (media_id) REFERENCES media_assets(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seo_pages (
  locale CHAR(2) CHARACTER SET ascii NOT NULL,
  page VARCHAR(20) CHARACTER SET ascii NOT NULL,
  settings JSON NOT NULL,
  image_id CHAR(36) CHARACTER SET ascii,
  updated_at DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (locale, page),
  CONSTRAINT seo_locale_check CHECK (locale IN ('en', 'bn')),
  CONSTRAINT seo_page_check CHECK (page IN ('home', 'privacy')),
  CONSTRAINT seo_media_fk FOREIGN KEY (image_id) REFERENCES media_assets(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_accounts (
  username VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  password_hash CHAR(66) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  CONSTRAINT admin_password_hash_check CHECK (
    password_hash REGEXP '^[A-Za-z0-9_-]{22}[.][A-Za-z0-9_-]{43}$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS rate_limit_counters (
  counter_key VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  hits INT UNSIGNED NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  INDEX rate_limit_expiry_idx (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
