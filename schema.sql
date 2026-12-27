create extension if not exists pgcrypto;

create table if not exists public.campaigns (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 invite_code text unique not null,
 owner_id uuid not null references auth.users(id) on delete cascade,
 notes text default '',
 created_at timestamptz default now()
);
create table if not exists public.memberships (
 campaign_id uuid references public.campaigns(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 role text not null check (role in ('master','player')),
 primary key(campaign_id,user_id)
);
create table if not exists public.characters (
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid not null references public.campaigns(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 player_name text default '',
 role text not null default 'Solo',
 origin text default '',
 stats jsonb not null default '[5,5,5,5,5,5,5,5,5,5]'::jsonb,
 skills jsonb not null default '{}'::jsonb,
 hp_max integer not null default 60,
 hp_current integer not null default 60,
 updated_at timestamptz default now()
);
create table if not exists public.enemies (
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid not null references public.campaigns(id) on delete cascade,
 name text not null,
 type text default '',
 hp integer default 30,
 armor integer default 7,
 attack text default '',
 notes text default '',
 created_at timestamptz default now()
);

create or replace function public.is_campaign_member(cid uuid)
returns boolean language sql security definer set search_path=public
as $$ select exists(select 1 from public.memberships where campaign_id=cid and user_id=auth.uid()) $$;
create or replace function public.is_campaign_master(cid uuid)
returns boolean language sql security definer set search_path=public
as $$ select exists(select 1 from public.memberships where campaign_id=cid and user_id=auth.uid() and role='master') $$;

create or replace function public.join_campaign(invite text)
returns json language plpgsql security definer set search_path=public
as $$
declare c public.campaigns;
begin
 if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
 select * into c from public.campaigns where invite_code=upper(trim(invite));
 if c.id is null then raise exception 'Código de campanha inválido'; end if;
 insert into public.memberships(campaign_id,user_id,role) values(c.id,auth.uid(),'player') on conflict do nothing;
 return json_build_object('campaign_id',c.id,'name',c.name);
end $$;

alter table public.campaigns enable row level security;
alter table public.memberships enable row level security;
alter table public.characters enable row level security;
alter table public.enemies enable row level security;

create policy "campaign read members" on public.campaigns for select using (public.is_campaign_member(id));
create policy "campaign create owner" on public.campaigns for insert with check (owner_id=auth.uid());
create policy "campaign update master" on public.campaigns for update using (public.is_campaign_master(id)) with check (public.is_campaign_master(id));

create policy "membership read campaign" on public.memberships for select using (public.is_campaign_member(campaign_id));
create policy "membership owner add self" on public.memberships for insert with check (user_id=auth.uid() and (role='player' or exists(select 1 from public.campaigns c where c.id=campaign_id and c.owner_id=auth.uid())));
create policy "membership master remove" on public.memberships for delete using (public.is_campaign_master(campaign_id));

create policy "characters read members" on public.characters for select using (public.is_campaign_member(campaign_id));
create policy "characters insert self" on public.characters for insert with check (user_id=auth.uid() and public.is_campaign_member(campaign_id));
create policy "characters update owner or master" on public.characters for update using (user_id=auth.uid() or public.is_campaign_master(campaign_id)) with check (user_id=auth.uid() or public.is_campaign_master(campaign_id));
create policy "characters delete owner or master" on public.characters for delete using (user_id=auth.uid() or public.is_campaign_master(campaign_id));

create policy "enemies read members" on public.enemies for select using (public.is_campaign_member(campaign_id));
create policy "enemies insert master" on public.enemies for insert with check (public.is_campaign_master(campaign_id));
create policy "enemies update master" on public.enemies for update using (public.is_campaign_master(campaign_id)) with check (public.is_campaign_master(campaign_id));
create policy "enemies delete master" on public.enemies for delete using (public.is_campaign_master(campaign_id));
