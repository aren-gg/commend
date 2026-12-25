CREATE TABLE IF NOT EXISTS reference_requests (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'invited'
    CHECK (status IN ('invited', 'drafted', 'approved', 'declined', 'withdrawn')),
  creator_hash text NOT NULL,
  candidate_name text NOT NULL,
  candidate_email text NOT NULL,
  target_role text NOT NULL,
  highlight text NOT NULL DEFAULT '',
  referee_name text NOT NULL,
  referee_email text NOT NULL,
  delivery text NOT NULL CHECK (delivery IN ('email', 'link')),
  share_version integer NOT NULL DEFAULT 1,
  referee_title text NOT NULL DEFAULT '',
  referee_org text NOT NULL DEFAULT '',
  answers jsonb NOT NULL DEFAULT '{}',
  draft jsonb NOT NULL DEFAULT '[]',
  drafted_by text CHECK (drafted_by IN ('ai', 'verbatim')),
  letter text NOT NULL DEFAULT '',
  include_recordings boolean NOT NULL DEFAULT false,
  contact_ok boolean NOT NULL DEFAULT false,
  approved_at timestamptz
);
CREATE INDEX IF NOT EXISTS reference_requests_creator ON reference_requests (creator_hash, created_at);
CREATE INDEX IF NOT EXISTS reference_requests_referee ON reference_requests (referee_email, created_at);

CREATE TABLE IF NOT EXISTS recordings (
  request_id text NOT NULL REFERENCES reference_requests (id) ON DELETE CASCADE,
  question_id text NOT NULL,
  mime text NOT NULL,
  audio bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, question_id)
);

CREATE TABLE IF NOT EXISTS ai_uses (
  day text NOT NULL,
  who text NOT NULL,
  uses integer NOT NULL,
  PRIMARY KEY (day, who)
);
