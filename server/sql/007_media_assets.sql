-- V40: exclusivamente BD nueva; no cambia el workspace ni el esquema legado.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'depofibra_crm_v2' OR to_regclass('crm.business_workspace') IS NULL OR to_regclass('crm.media_assets') IS NOT NULL THEN
 RAISE EXCEPTION 'Migracion 007 detenida: base/esquema inesperados';
 END IF;
END $$;
SET LOCAL ROLE depofibra_v2_owner;
CREATE TABLE crm.media_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 category_id text NOT NULL CHECK (length(category_id) BETWEEN 1 AND 120),
 product_id text CHECK (product_id IS NULL OR length(product_id) BETWEEN 1 AND 120),
 title text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
 provenance text NOT NULL CHECK (length(provenance) BETWEEN 1 AND 240),
 share_allowed boolean NOT NULL DEFAULT false,
 mime text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp','video/mp4','application/pdf')),
 payload bytea NOT NULL CHECK (octet_length(payload) BETWEEN 1 AND 12582912),
 size_bytes integer GENERATED ALWAYS AS (octet_length(payload)) STORED,
 sha256 char(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 created_by uuid NOT NULL REFERENCES crm.users(id),
 archived_at timestamptz,
 archived_by uuid REFERENCES crm.users(id),
 CHECK ((archived_at IS NULL) = (archived_by IS NULL))
);
CREATE INDEX media_assets_category_idx ON crm.media_assets(category_id,product_id,created_at DESC);
REVOKE ALL ON crm.media_assets FROM PUBLIC;
GRANT SELECT,INSERT ON crm.media_assets TO depofibra_v2_api;
GRANT UPDATE(archived_at,archived_by) ON crm.media_assets TO depofibra_v2_api;
COMMIT;
