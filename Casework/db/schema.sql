-- Casework database (Postgres). Safe to run any number of times: scripts/migrate.mjs runs it on every deploy.
-- Redis still holds the anonymous live counters and votes. This holds people, progress, events and email.

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  google_sub    text not null unique,
  email         text not null,
  name          text,
  role          text check (role in ('student', 'junior', 'mid', 'senior', 'other')),
  tz            text not null default 'UTC',
  email_freq    text not null default 'off' check (email_freq in ('off', 'daily', 'weekdays', 'weekly')),
  email_hour    smallint not null default 8 check (email_hour between 0 and 23),
  email_since   timestamptz,                                  -- when they said yes to email
  unsub_token   uuid not null default gen_random_uuid() unique,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);

create table if not exists sessions (
  token_hash    text primary key,                             -- sha-256 of the cookie, never the cookie itself
  user_id       uuid not null references users(id) on delete cascade,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null
);
create index if not exists sessions_user on sessions (user_id);

-- One row per answered case per person. This is what syncs between devices.
create table if not exists progress (
  user_id       uuid not null references users(id) on delete cascade,
  kind          text not null,
  key           text not null,                                -- case id, or the local date for a daily case
  track         text,
  case_id       text not null,
  verdict       text not null check (verdict in ('strong', 'okay', 'costly')),
  answer        jsonb not null,
  at            timestamptz not null,
  primary key (user_id, kind, key)
);

-- 'review' rows are missed ideas coming back (added Dec 2026; older databases get the wider check here).
alter table progress drop constraint if exists progress_kind_check;
alter table progress add constraint progress_kind_check check (kind in ('case', 'daily', 'review'));

-- Everything that happens, from everyone. sid is the random id in the browser; user_id is set when signed in.
create table if not exists events (
  id            bigint generated always as identity primary key,
  at            timestamptz not null default now(),
  sid           text not null,
  user_id       uuid references users(id) on delete set null,
  e             text not null,
  track         text,
  case_id       text,
  verdict       text,
  choice        text,
  meta          jsonb
);
create index if not exists events_at on events (at);
create index if not exists events_sid on events (sid, at);
create index if not exists events_case on events (case_id) where e in ('case_answer', 'daily_answer');

-- Joins a browser's earlier anonymous visits to the person who later signed in on it.
create table if not exists sid_links (
  sid           text primary key,
  user_id       uuid not null references users(id) on delete cascade
);

create table if not exists email_log (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id) on delete cascade,
  day           date not null,                                -- the person's local date
  case_id       text not null,
  status        text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  provider_id   text,
  error         text,
  created_at    timestamptz not null default now(),
  clicked_at    timestamptz,
  unique (user_id, day)                                       -- never two emails on one day
);
