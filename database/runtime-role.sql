BEGIN;

-- Run as the schema owner after schema.sql. Provision the login password separately.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'atomy_web') THEN
    CREATE ROLE atomy_web NOLOGIN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_roles r
    WHERE r.rolname = 'atomy_web' AND (
      r.rolsuper OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication OR r.rolbypassrls
      OR EXISTS (SELECT 1 FROM pg_auth_members WHERE member = r.oid)
      OR EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relowner = r.oid AND n.nspname = 'public'
      )
      OR EXISTS (
        SELECT 1 FROM pg_namespace WHERE nspname = 'public' AND nspowner = r.oid
      )
      OR EXISTS (
        SELECT 1 FROM pg_database WHERE datname = current_database() AND datdba = r.oid
      )
    )
  ) THEN
    RAISE EXCEPTION 'atomy_web must be a dedicated non-owner role without elevated privileges or role memberships';
  END IF;
END $$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC, atomy_web;
REVOKE ALL ON TABLE public.leads, public.lead_deliveries, public.media_assets,
  public.content_translations, public.content_images, public.seo_pages, public.admin_accounts
  FROM PUBLIC, atomy_web;

GRANT USAGE ON SCHEMA public TO atomy_web;
GRANT SELECT ON public.admin_accounts TO atomy_web;
GRANT SELECT, INSERT ON public.leads TO atomy_web;
GRANT SELECT, INSERT, UPDATE ON public.lead_deliveries TO atomy_web;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets, public.content_translations,
  public.content_images TO atomy_web;
GRANT SELECT, INSERT, UPDATE ON public.seo_pages TO atomy_web;

COMMIT;
