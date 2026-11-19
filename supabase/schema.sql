-- Tables the web app reads and writes.
-- Reconstructed from the queries in web/app/api/verify-voter/route.ts and
-- web/lib/election-config.ts. Compare with your existing project before running.

create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.verified_voters (
  id               bigint generated always as identity primary key,
  election_id      bigint not null,
  citizen_id_hash  text   not null,   -- HMAC-SHA256(pepper, citizen id). No wallet address here.
  face_similarity  real,
  face_confidence  text,
  created_at       timestamptz not null default now(),
  -- one ID card may claim one voting right per election
  constraint verified_voters_one_per_election unique (election_id, citizen_id_hash)
);

-- The web app uses the service role key, which bypasses RLS.
-- Enabling RLS with no policies blocks the anon key completely.
alter table public.app_settings    enable row level security;
alter table public.verified_voters enable row level security;
