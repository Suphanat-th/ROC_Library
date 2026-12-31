-- Wisdom pages gathered by the Awakening quest's Wisdom quiz tool (/awakening). Run once in the Supabase SQL editor.
-- The site reads and writes with the service key (server-side only), so no public policy is created:
-- with row level security on and no policy, the browser can neither read nor write this table.
create table if not exists public.wisdom_pages (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  text         text        not null, -- the sentence as the first OCR reading gave it
  key          text        not null unique, -- the same sentence with what OCR misreads taken out (src/utils/wisdomText.ts)
  seen         integer     not null default 1, -- how many times players pasted it
  last_seen_at timestamptz not null default now(),
  hidden_at    timestamptz -- set from the dev board (/dev/wisdom-pages) for a bad reading; null = shown
);

alter table public.wisdom_pages enable row level security;
