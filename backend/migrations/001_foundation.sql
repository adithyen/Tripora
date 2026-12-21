-- Phase 2 foundation. No client database credentials or public API are exposed.
CREATE TABLE IF NOT EXISTS tripora_users (
  id uuid PRIMARY KEY,
  auth_subject text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tripora_journeys (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES tripora_users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK(length(name) BETWEEN 1 AND 150),
  revision bigint NOT NULL DEFAULT 0 CHECK(revision >= 0),
  payload jsonb NOT NULL CHECK(jsonb_typeof(payload) = 'object'),
  deleted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tripora_journeys_owner ON tripora_journeys(owner_id, updated_at);
CREATE TABLE IF NOT EXISTS tripora_memberships (
  journey_id uuid NOT NULL REFERENCES tripora_journeys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES tripora_users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK(role IN ('viewer','editor')),
  PRIMARY KEY(journey_id, user_id)
);
CREATE TABLE IF NOT EXISTS tripora_inventory_events (
  id uuid PRIMARY KEY,
  journey_id uuid NOT NULL REFERENCES tripora_journeys(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES tripora_users(id),
  device_id uuid NOT NULL,
  base_revision bigint NOT NULL CHECK(base_revision >= 0),
  resulting_revision bigint NOT NULL CHECK(resulting_revision > base_revision),
  operation jsonb NOT NULL CHECK(jsonb_typeof(operation) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(journey_id, resulting_revision)
);
CREATE INDEX IF NOT EXISTS tripora_inventory_events_cursor ON tripora_inventory_events(journey_id, resulting_revision);
ALTER TABLE tripora_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripora_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripora_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripora_inventory_events ENABLE ROW LEVEL SECURITY;
-- No permissive policies: non-owner roles have no access until an authenticated
-- server API and explicit role policies are deployed in phase 2.
REVOKE ALL ON tripora_users, tripora_journeys, tripora_memberships, tripora_inventory_events FROM PUBLIC;
