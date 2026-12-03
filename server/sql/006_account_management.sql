-- Migración aditiva V23. Solo BD V2; conservar todos los datos.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'depofibra_crm_v2' OR to_regclass('crm.email_outbox') IS NULL OR to_regclass('crm.account_mail_jobs') IS NOT NULL
 THEN RAISE EXCEPTION 'Base o versión inesperada'; END IF;
END $$;
SET LOCAL ROLE depofibra_v2_owner;
ALTER TABLE crm.email_outbox DROP CONSTRAINT email_outbox_kind_check;
ALTER TABLE crm.email_outbox ADD CONSTRAINT email_outbox_kind_check CHECK(kind IN ('new_opportunity','opportunity_due','task_due','quote_expiry','order_started','order_ready','order_shipped','order_delivered'));
CREATE TABLE crm.account_mail_jobs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES crm.users(id),
 purpose text NOT NULL CHECK(purpose IN ('verify','invite','reset')),
 created_at timestamptz NOT NULL DEFAULT now(),
 processed_at timestamptz,
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 CHECK(attempts BETWEEN 0 AND 5)
);
CREATE INDEX account_mail_pending ON crm.account_mail_jobs(next_attempt_at,id) WHERE processed_at IS NULL;
CREATE INDEX account_mail_user ON crm.account_mail_jobs(user_id,created_at);
CREATE TABLE crm.account_tokens (
 token_hash char(64) PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 user_id uuid NOT NULL REFERENCES crm.users(id),
 purpose text NOT NULL CHECK(purpose IN ('verify','invite','reset')),
 email text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 used_at timestamptz,
 CHECK(expires_at > created_at)
);
CREATE INDEX account_tokens_user ON crm.account_tokens(user_id) WHERE used_at IS NULL;
CREATE TABLE crm.activity_log (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 at timestamptz NOT NULL DEFAULT now(),
 actor_id uuid NOT NULL REFERENCES crm.users(id),
 actor_role text NOT NULL CHECK(actor_role IN ('direccion','oficina')),
 action text NOT NULL,
 resource text NOT NULL,
 resource_id text NOT NULL DEFAULT ''
);
CREATE INDEX activity_log_recent ON crm.activity_log(at DESC,id DESC);
-- Nunca almacenar valores de campos, contraseñas ni tokens en auditoría.
CREATE FUNCTION crm.log_workspace_changes() RETURNS trigger LANGUAGE plpgsql
 SET search_path = pg_catalog, crm AS $$
DECLARE k text; before_state jsonb; r record; who text;
BEGIN
 SELECT role INTO STRICT who FROM crm.users WHERE id=NEW.updated_by;
 IF TG_OP='INSERT' THEN before_state := '{}'::jsonb; ELSE before_state := OLD.state; END IF;
 FOREACH k IN ARRAY ARRAY['opportunities','quotes','customers','orders','tasks','products','productCategories','commissionPayments','orderAlerts','internalNotes'] LOOP
  FOR r IN
   SELECT coalesce(a.v->>'id',b.v->>'id','') AS rid,
     CASE WHEN a.v IS NULL THEN 'created' WHEN b.v IS NULL THEN 'deleted' ELSE 'updated' END AS act
   FROM jsonb_array_elements(coalesce(before_state->k,'[]'::jsonb)) a(v)
   FULL JOIN jsonb_array_elements(coalesce(NEW.state->k,'[]'::jsonb)) b(v)
    ON a.v->>'id'=b.v->>'id'
   WHERE a.v IS DISTINCT FROM b.v
  LOOP
   INSERT INTO crm.activity_log(actor_id,actor_role,action,resource,resource_id)
    VALUES(NEW.updated_by,who,r.act,k,left(r.rid,120));
  END LOOP;
 END LOOP;
 IF before_state->'transport' IS DISTINCT FROM NEW.state->'transport' THEN
  INSERT INTO crm.activity_log(actor_id,actor_role,action,resource) VALUES(NEW.updated_by,who,'updated','transport');
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER workspace_activity AFTER INSERT OR UPDATE OF state ON crm.business_workspace
 FOR EACH ROW EXECUTE FUNCTION crm.log_workspace_changes();
REVOKE ALL ON crm.account_mail_jobs,crm.account_tokens,crm.activity_log FROM PUBLIC;
GRANT INSERT(username,password_hash,role,active,email) ON crm.users TO depofibra_v2_api;
GRANT UPDATE(password_hash,active,email,email_verified_at,email_alerts_enabled) ON crm.users TO depofibra_v2_api;
GRANT SELECT,INSERT ON crm.account_mail_jobs,crm.account_tokens,crm.activity_log TO depofibra_v2_api;
GRANT UPDATE(processed_at,attempts,next_attempt_at) ON crm.account_mail_jobs TO depofibra_v2_api;
GRANT UPDATE(used_at) ON crm.account_tokens TO depofibra_v2_api;
GRANT SELECT ON crm.audit TO depofibra_v2_api;
GRANT USAGE ON SEQUENCE crm.account_mail_jobs_id_seq,crm.activity_log_id_seq TO depofibra_v2_api;
COMMIT;
