BEGIN;
DO $$ BEGIN
 IF current_database() <> 'depofibra_crm_v2' OR to_regclass('crm.business_workspace') IS NULL OR to_regclass('crm.activity_log') IS NULL OR to_regclass('crm.commercial_sheets') IS NOT NULL OR to_regclass('crm.media_assets') IS NOT NULL THEN
 RAISE EXCEPTION 'Migracion V41 detenida: base/esquema inesperados';
 END IF;
END $$;
SET LOCAL ROLE depofibra_v2_owner;
CREATE TABLE crm.commercial_sheets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash char(64) NOT NULL UNIQUE CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object' AND octet_length(snapshot::text)<=12000),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 created_by uuid NOT NULL REFERENCES crm.users(id),
 CHECK(expires_at>created_at AND expires_at<=created_at+interval '30 days')
);
CREATE INDEX commercial_sheets_recent ON crm.commercial_sheets(created_at DESC);
REVOKE ALL ON crm.commercial_sheets FROM PUBLIC;
GRANT SELECT,INSERT ON crm.commercial_sheets TO depofibra_v2_api;
GRANT UPDATE(revoked_at) ON crm.commercial_sheets TO depofibra_v2_api;
COMMIT;
