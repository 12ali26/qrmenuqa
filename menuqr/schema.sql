-- ============================================================
--  Menuto — database setup
--  Paste this whole file into the Supabase SQL Editor and click "Run".
--  Safe to run more than once.
-- ============================================================

create extension if not exists "uuid-ossp";

-- ---------- Tables ----------

-- A restaurant / business. One per user in this version.
create table if not exists organizations (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  slug       text unique not null,
  created_at timestamptz not null default now()
);

-- Links a logged-in user to their restaurant.
create table if not exists organization_members (
  organization_id uuid references organizations(id) on delete cascade,
  user_id         uuid references auth.users(id) on delete cascade,
  role            text not null default 'owner',
  created_at      timestamptz not null default now(),
  primary key (organization_id, user_id)
);

-- A menu (e.g. "Dinner", "Drinks"). The QR code points at one of these.
create table if not exists menus (
  id              uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name            text not null,
  description     text,
  is_published    boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- A line on a menu. "section" is a free-text group like "Starters".
create table if not exists menu_items (
  id           uuid primary key default uuid_generate_v4(),
  menu_id      uuid not null references menus(id) on delete cascade,
  section      text,
  name         text not null,
  description  text,
  price        numeric(10,2),
  sort_order   int not null default 0,
  is_available boolean not null default true,
  created_at   timestamptz not null default now()
);

-- One row per time a customer opens a public menu. Used for analytics later.
create table if not exists menu_views (
  id         bigint generated always as identity primary key,
  menu_id    uuid not null references menus(id) on delete cascade,
  viewed_at  timestamptz not null default now(),
  user_agent text
);

create index if not exists menu_items_menu_id_idx on menu_items(menu_id);
create index if not exists menus_org_id_idx on menus(organization_id);
create index if not exists menu_views_menu_id_idx on menu_views(menu_id);

-- ---------- Helper ----------
-- SECURITY DEFINER so it can check membership without tripping row-level
-- security on organization_members (which would otherwise recurse).
-- Lives in a `private` schema so it is NOT reachable via the public REST API,
-- only from inside the RLS policies below.
create schema if not exists private;

create or replace function private.is_org_member(org uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from organization_members m
    where m.organization_id = org and m.user_id = auth.uid()
  );
$$;

-- ---------- Row Level Security ----------
alter table organizations        enable row level security;
alter table organization_members enable row level security;
alter table menus                enable row level security;
alter table menu_items           enable row level security;
alter table menu_views           enable row level security;

-- organizations
--   Name + slug are shown on the public menu page, so reads are open.
--   (No sensitive columns live here. Tighten if that changes.)
drop policy if exists "orgs are readable" on organizations;
create policy "orgs are readable" on organizations
  for select using (true);

drop policy if exists "logged-in users create orgs" on organizations;
create policy "logged-in users create orgs" on organizations
  for insert with check (auth.uid() is not null);

drop policy if exists "members update their org" on organizations;
create policy "members update their org" on organizations
  for update using (private.is_org_member(id));

-- organization_members
drop policy if exists "see your own membership" on organization_members;
create policy "see your own membership" on organization_members
  for select using (user_id = auth.uid());

drop policy if exists "add yourself to an org" on organization_members;
create policy "add yourself to an org" on organization_members
  for insert with check (user_id = auth.uid());

-- menus
drop policy if exists "members manage menus" on menus;
create policy "members manage menus" on menus
  for all
  using (private.is_org_member(organization_id))
  with check (private.is_org_member(organization_id));

drop policy if exists "anyone reads a published menu" on menus;
create policy "anyone reads a published menu" on menus
  for select using (is_published = true);

-- menu_items
drop policy if exists "members manage items" on menu_items;
create policy "members manage items" on menu_items
  for all
  using (private.is_org_member((select organization_id from menus where menus.id = menu_items.menu_id)))
  with check (private.is_org_member((select organization_id from menus where menus.id = menu_items.menu_id)));

drop policy if exists "anyone reads items on a published menu" on menu_items;
create policy "anyone reads items on a published menu" on menu_items
  for select using (
    exists (select 1 from menus where menus.id = menu_items.menu_id and menus.is_published)
  );

-- menu_views
drop policy if exists "anyone can log a view" on menu_views;
create policy "anyone can log a view" on menu_views
  for insert with check (true);

drop policy if exists "members read their views" on menu_views;
create policy "members read their views" on menu_views
  for select using (
    private.is_org_member((select organization_id from menus where menus.id = menu_views.menu_id))
  );
