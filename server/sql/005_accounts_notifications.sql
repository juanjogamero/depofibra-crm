-- CRM V21 / 01-12-2026: cuentas por email y avisos, por defecto DESACTIVADOS.
-- Aplicar solo con respaldo/verificación aislada sobre depofibra_crm_v2.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'depofibra_crm_v2'
      OR to_regclass('crm.users') IS NULL
      OR to_regclass('crm.business_workspace') IS NULL
      OR EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema='crm' AND table_name='users' AND column_name='email'
      )
  THEN RAISE EXCEPTION 'Migración 005 bloqueada: base/esquema/versión inesperados';
  END IF;
END $$;
SET LOCAL ROLE depofibra_v2_owner;

ALTER TABLE crm.users
  ADD COLUMN email text,
  ADD COLUMN email_verified_at timestamptz,
  ADD COLUMN email_alerts_enabled boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT users_email_lowercase_chk CHECK (
    email IS NULL OR (email = lower(email) AND length(email) <= 254
      AND email ~ '^[a-z0-9._%+!-]+@[a-z0-9.-]+[.][a-z]{2,})
  ),
  ADD CONSTRAINT users_email_verification_chk CHECK (
    email_verified_at IS NULL OR email IS NOT NULL
  );
CREATE UNIQUE INDEX users_email_unique_idx ON crm.users (email) WHERE email IS NOT NULL;

CREATE TABLE crm.email_outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_key text NOT NULL UNIQUE CHECK(length(event_key) BETWEEN 8 AND 240),
  user_id uuid NOT NULL REFERENCES crm.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('new_opportunity','opportunity_due','task_due','quote_expiry')),
  entity_id text NOT NULL CHECK(length(entity_id) BETWEEN 1 AND 120),
  due_date date,
  enqueued_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error_code text,
  CHECK(sent_at IS NULL OR attempts >= 1)
);
CREATE INDEX email_outbox_pending_idx
  ON crm.email_outbox(next_attempt_at,id) WHERE sent_at IS NULL;
REVOKE ALL ON crm.email_outbox FROM PUBLIC;
GRANT SELECT,INSERT ON crm.email_outbox TO depofibra_v2_api;
GRANT UPDATE(attempts,next_attempt_at,sent_at,last_error_code)
  ON crm.email_outbox TO depofibra_v2_api;
GRANT USAGE ON SEQUENCE crm.email_outbox_id_seq TO depofibra_v2_api;
COMMIT;

-- NO asigna direcciones ni verifica casillas por sí sola.
-- Configurar email_verified_at/email_alerts_enabled SOLO después de
-- comprobar pertenencia al titular por un procedimiento fuera de GitHub.
)
  ),
  ADD CONSTRAINT users_email_verification_chk CHECK (
    email_verified_at IS NULL OR email IS NOT NULL
  );
CREATE UNIQUE INDEX users_email_unique_idx ON crm.users (email) WHERE email IS NOT NULL;

CREATE TABLE crm.email_outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_key text NOT NULL UNIQUE CHECK(length(event_key) BETWEEN 8 AND 180),
  user_id uuid NOT NULL REFERENCES crm.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('new_opportunity','opportunity_due','task_due')),
  entity_id text NOT NULL CHECK(length(entity_id) BETWEEN 1 AND 120),
  due_date date,
  enqueued_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error_code text,
  CHECK(sent_at IS NULL OR attempts >= 1)
);
CREATE INDEX email_outbox_pending_idx
  ON crm.email_outbox(next_attempt_at,id) WHERE sent_at IS NULL;
REVOKE ALL ON crm.email_outbox FROM PUBLIC;
GRANT SELECT,INSERT ON crm.email_outbox TO depofibra_v2_api;
GRANT UPDATE(attempts,next_attempt_at,sent_at,last_error_code)
  ON crm.email_outbox TO depofibra_v2_api;
GRANT USAGE ON SEQUENCE crm.email_outbox_id_seq TO depofibra_v2_api;
COMMIT;

-- NO asigna direcciones ni verifica casillas por sí sola.
-- Configurar email_verified_at/email_alerts_enabled SOLO después de
-- comprobar pertenencia al titular por un procedimiento fuera de GitHub.
