-- NuraFolio — 0001: core schema
-- Run order: 0001_schema.sql -> 0002_security.sql -> 0003_seed.sql

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- First day (UTC) of the month a timestamp falls in. Used to bucket AI usage.
create or replace function public.month_start(ts timestamptz default now())
returns date
language sql
stable
as $$
  select date_trunc('month', ts at time zone 'utc')::date;
$$;

-- Slugs that must never be handed out to a user portfolio.
create or replace function public.is_reserved_slug(s text)
returns boolean
language sql
immutable
as $$
  select lower(s) = any (array[
    'admin','api','app','auth','login','signup','logout','dashboard','settings',
    'templates','pricing','p','static','assets','www','mail','support','help',
    'about','terms','privacy','nurafolio','new','edit','preview','null','undefined'
  ]);
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one row per auth user) + structured CV data
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text not null default '' check (char_length(full_name) <= 120),
  headline            text not null default '' check (char_length(headline) <= 160),
  email               text not null default '' check (char_length(email) <= 254),
  phone               text not null default '' check (char_length(phone) <= 40),
  location            text not null default '' check (char_length(location) <= 120),
  summary             text not null default '' check (char_length(summary) <= 3000),
  avatar_url          text not null default '' check (char_length(avatar_url) <= 600),
  social_links        jsonb not null default '{}'::jsonb check (jsonb_typeof(social_links) = 'object'),
  cv_path             text,
  cv_filename         text,
  cv_uploaded_at      timestamptz,
  cv_parsed_at        timestamptz,
  notification_prefs  jsonb not null default '{"publish_emails": true, "quota_reminders": true}'::jsonb,
  preferred_language  text not null default 'en' check (preferred_language in ('en', 'ar')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  position   int not null default 0,
  created_at timestamptz not null default now()
);
create unique index skills_user_name_uq on public.skills (user_id, lower(name));
create index skills_user_idx on public.skills (user_id, position);

create table public.experiences (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        text not null default '' check (char_length(role) <= 120),
  company     text not null default '' check (char_length(company) <= 120),
  start_date  text not null default '' check (char_length(start_date) <= 40),
  end_date    text not null default '' check (char_length(end_date) <= 40),
  is_current  boolean not null default false,
  description text not null default '' check (char_length(description) <= 2000),
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index experiences_user_idx on public.experiences (user_id, position);
create trigger experiences_updated_at before update on public.experiences
  for each row execute function public.set_updated_at();

create table public.education (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null default '' check (char_length(title) <= 160),
  institution text not null default '' check (char_length(institution) <= 160),
  start_date  text not null default '' check (char_length(start_date) <= 40),
  end_date    text not null default '' check (char_length(end_date) <= 40),
  description text not null default '' check (char_length(description) <= 2000),
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index education_user_idx on public.education (user_id, position);
create trigger education_updated_at before update on public.education
  for each row execute function public.set_updated_at();

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  url         text not null default '' check (char_length(url) <= 600),
  image_url   text not null default '' check (char_length(image_url) <= 600),
  tags        text[] not null default '{}',
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index projects_user_idx on public.projects (user_id, position);
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Plans, subscriptions, usage, payments
-- ---------------------------------------------------------------------------
create table public.plans (
  code                     text primary key,
  name                     text not null,
  price_cents              int check (price_cents is null or price_cents >= 0),  -- null = "configured later"
  currency                 text not null default 'USD',
  monthly_generation_limit int check (monthly_generation_limit is null or monthly_generation_limit >= 0), -- null = unlimited
  regen_cost               int not null default 1 check (regen_cost >= 0),       -- cost of regenerating one section
  cv_parses_per_month      int not null default 5 check (cv_parses_per_month >= 0),
  premium_templates        boolean not null default false,
  advanced_ai              boolean not null default false,
  is_active                boolean not null default true,
  sort_order               int not null default 0,
  created_at               timestamptz not null default now()
);

create table public.subscriptions (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references public.profiles (id) on delete cascade,
  plan_code                text not null references public.plans (code),
  status                   text not null check (status in ('pending', 'active', 'past_due', 'canceled', 'expired')),
  current_period_start     timestamptz,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  provider                 text,
  provider_subscription_id text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions (user_id, created_at desc);
create unique index subscriptions_provider_uq on public.subscriptions (provider, provider_subscription_id)
  where provider_subscription_id is not null;
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles (id) on delete cascade,
  subscription_id     uuid references public.subscriptions (id) on delete set null,
  plan_code           text references public.plans (code),
  provider            text not null,
  provider_payment_id text not null,
  amount_cents        int not null check (amount_cents >= 0),
  currency            text not null default 'USD',
  status              text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (provider, provider_payment_id)
);
create index payments_user_idx on public.payments (user_id, created_at desc);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- Webhook de-duplication: a provider event is processed at most once.
create table public.webhook_events (
  provider    text not null,
  event_id    text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Templates and portfolios
-- ---------------------------------------------------------------------------
create table public.templates (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name           text not null,
  name_ar        text not null default '',
  description    text not null default '',
  description_ar text not null default '',
  category       text not null check (category in ('developers', 'designers', 'freelancers', 'students')),
  is_premium     boolean not null default false,
  is_active      boolean not null default true,
  section_count  int not null default 0,
  -- { preset, theme: {mode, colors, fonts, radius}, sections: [{type, variant?}], info_fields: [..] }
  config         jsonb not null check (jsonb_typeof(config) = 'object'),
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);

create table public.portfolios (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  title             text not null check (char_length(title) between 1 and 120),
  slug              text check (
                      slug is null or (
                        slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'
                        and slug !~ '--'
                        and not public.is_reserved_slug(slug)
                      )
                    ),
  status            text not null default 'draft' check (status in ('draft', 'published')),
  creation_method   text not null check (creation_method in ('template', 'ai')),
  template_id       uuid references public.templates (id) on delete set null,
  prompt            text check (prompt is null or char_length(prompt) <= 4000),
  content           jsonb not null check (jsonb_typeof(content) = 'object' and pg_column_size(content) < 1000000),
  published_content jsonb check (published_content is null or (jsonb_typeof(published_content) = 'object' and pg_column_size(published_content) < 1000000)),
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (status <> 'published' or (slug is not null and published_content is not null))
);
create unique index portfolios_slug_uq on public.portfolios (lower(slug)) where slug is not null;
create index portfolios_user_idx on public.portfolios (user_id, updated_at desc);
create index portfolios_status_idx on public.portfolios (user_id, status);
create trigger portfolios_updated_at before update on public.portfolios
  for each row execute function public.set_updated_at();

create table public.generation_usage (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  portfolio_id uuid references public.portfolios (id) on delete set null,
  kind         text not null check (kind in ('generate_template', 'generate_scratch', 'regenerate_section', 'cv_parse')),
  cost         int not null default 1 check (cost >= 0),
  status       text not null default 'reserved' check (status in ('reserved', 'succeeded', 'refunded')),
  period_start date not null default public.month_start(),
  error        text,
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index generation_usage_user_period_idx on public.generation_usage (user_id, period_start, status);

-- ---------------------------------------------------------------------------
-- New user bootstrap: create the profile row from auth metadata.
-- Users without a subscription row are on the Free plan (see _effective_plan).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
