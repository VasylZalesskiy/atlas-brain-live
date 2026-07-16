create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  city text,
  headline text not null,
  can_help text not null,
  can_share text,
  needs text,
  contact text not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  city text,
  status text not null default 'open',
  result jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.requests enable row level security;

drop policy if exists "Public profiles readable" on public.profiles;
create policy "Public profiles readable"
on public.profiles for select using (is_public = true);

drop policy if exists "Anyone can create profile" on public.profiles;
create policy "Anyone can create profile"
on public.profiles for insert with check (true);

drop policy if exists "Anyone can create request" on public.requests;
create policy "Anyone can create request"
on public.requests for insert with check (true);

create index if not exists profiles_created_idx on public.profiles(created_at desc);
create index if not exists profiles_search_idx on public.profiles using gin (
  to_tsvector('simple',
    coalesce(name,'') || ' ' || coalesce(city,'') || ' ' ||
    coalesce(headline,'') || ' ' || coalesce(can_help,'') || ' ' ||
    coalesce(can_share,'') || ' ' || coalesce(needs,'')
  )
);
