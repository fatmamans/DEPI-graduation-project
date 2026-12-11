-- NuraFolio — 0002: Row Level Security, business rules (as SQL functions), storage
--
-- Design rules:
--  * Anything a user must NOT be able to change by themselves (plans, usage, payments,
--    published snapshot, slug, status) is writable only through SECURITY DEFINER functions
--    or the service role (Edge Functions). Never directly from the browser.
--  * Public visitors can only read a portfolio through get_published_portfolio().

-- ---------------------------------------------------------------------------
-- Internal helpers (not callable from the browser)
-- ---------------------------------------------------------------------------
create or replace function public._effective_plan(p_user uuid)
returns public.plans
language sql
stable
security definer
set search_path = ''
as $$
  select p.*
  from public.plans p
  where p.code = coalesce(
    (
      select s.plan_code
      from public.subscriptions s
      where s.user_id = p_user
        and s.status = 'active'
        and (s.current_period_end is null or s.current_period_end > now())
      order by s.current_period_end desc nulls first
      limit 1
    ),
    'free'
  );
$$;

create or replace function public._can_use_template(p_user uuid, p_template uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_template is null then true
    else coalesce((
      select t.is_active and (not t.is_premium or (public._effective_plan(p_user)).premium_templates)
      from public.templates t
      where t.id = p_template
    ), false)
  end;
$$;

revoke execute on function public._effective_plan(uuid) from public, anon, authenticated;
revoke execute on function public._can_use_template(uuid, uuid) from public, anon, authenticated;
grant execute on function public._effective_plan(uuid) to service_role;
grant execute on function public._can_use_template(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Client-callable helpers (always scoped to auth.uid())
-- ---------------------------------------------------------------------------
create or replace function public.can_use_template(p_template uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public._can_use_template(auth.uid(), p_template);
$$;

create or replace function public.get_my_plan()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_plan public.plans;
  v_used int;
  v_sub  public.subscriptions;
  v_sub_status text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  v_plan := public._effective_plan(v_uid);

  select coalesce(sum(cost), 0) into v_used
  from public.generation_usage
  where user_id = v_uid
    and period_start = public.month_start()
    and kind <> 'cv_parse'
    and (status = 'succeeded' or (status = 'reserved' and created_at > now() - interval '10 minutes'));

  select * into v_sub from public.subscriptions
  where user_id = v_uid
  order by created_at desc
  limit 1;

  if v_sub.id is not null then
    v_sub_status := case
      when v_sub.status = 'active' and v_sub.current_period_end is not null and v_sub.current_period_end <= now() then 'expired'
      else v_sub.status
    end;
  end if;

  return jsonb_build_object(
    'plan_code', v_plan.code,
    'plan_name', v_plan.name,
    'premium_templates', v_plan.premium_templates,
    'advanced_ai', v_plan.advanced_ai,
    'limit', v_plan.monthly_generation_limit,
    'used', v_used,
    'remaining', case when v_plan.monthly_generation_limit is null then null
                      else greatest(v_plan.monthly_generation_limit - v_used, 0) end,
    'regen_cost', v_plan.regen_cost,
    'resets_on', (public.month_start() + interval '1 month')::date,
    'subscription', case when v_sub.id is null then null else jsonb_build_object(
      'plan_code', v_sub.plan_code,
      'status', v_sub_status,
      'current_period_end', v_sub.current_period_end,
      'cancel_at_period_end', v_sub.cancel_at_period_end
    ) end
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Usage metering (service role only — called by Edge Functions after verifying the JWT)
-- ---------------------------------------------------------------------------
create or replace function public.reserve_usage(p_user uuid, p_kind text, p_portfolio uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan  public.plans;
  v_cost  int;
  v_used  int;
  v_count int;
  v_id    uuid;
begin
  if p_kind not in ('generate_template', 'generate_scratch', 'regenerate_section', 'cv_parse') then
    raise exception 'invalid usage kind';
  end if;

  -- Serialise concurrent requests per user so two tabs cannot both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));

  v_plan := public._effective_plan(p_user);

  if p_kind = 'cv_parse' then
    select count(*) into v_count
    from public.generation_usage
    where user_id = p_user and kind = 'cv_parse'
      and period_start = public.month_start() and status <> 'refunded';

    if v_count >= v_plan.cv_parses_per_month then
      return jsonb_build_object('ok', false, 'reason', 'cv_parse_limit', 'limit', v_plan.cv_parses_per_month);
    end if;
    v_cost := 0;
    v_used := 0;
  else
    if exists (
      select 1 from public.generation_usage
      where user_id = p_user and status = 'reserved' and kind <> 'cv_parse'
        and created_at > now() - interval '2 minutes'
    ) then
      return jsonb_build_object('ok', false, 'reason', 'in_progress');
    end if;

    v_cost := case when p_kind = 'regenerate_section' then v_plan.regen_cost else 1 end;

    select coalesce(sum(cost), 0) into v_used
    from public.generation_usage
    where user_id = p_user
      and period_start = public.month_start()
      and kind <> 'cv_parse'
      and (status = 'succeeded' or (status = 'reserved' and created_at > now() - interval '10 minutes'));

    if v_plan.monthly_generation_limit is not null
       and v_used + v_cost > v_plan.monthly_generation_limit then
      return jsonb_build_object(
        'ok', false, 'reason', 'limit_reached',
        'used', v_used, 'limit', v_plan.monthly_generation_limit, 'plan_code', v_plan.code
      );
    end if;
  end if;

  insert into public.generation_usage (user_id, portfolio_id, kind, cost, status)
  values (p_user, p_portfolio, p_kind, v_cost, 'reserved')
  returning id into v_id;

  return jsonb_build_object(
    'ok', true, 'usage_id', v_id, 'used', v_used + v_cost,
    'limit', v_plan.monthly_generation_limit, 'plan_code', v_plan.code,
    'advanced_ai', v_plan.advanced_ai
  );
end;
$$;

create or replace function public.finish_usage(
  p_usage uuid, p_status text, p_error text default null, p_portfolio uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.generation_usage
     set status = p_status,
         error = left(p_error, 500),
         portfolio_id = coalesce(p_portfolio, portfolio_id),
         completed_at = now()
   where id = p_usage
     and status = 'reserved'
     and p_status in ('succeeded', 'refunded');
$$;

revoke execute on function public.reserve_usage(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.finish_usage(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.reserve_usage(uuid, text, uuid) to service_role;
grant execute on function public.finish_usage(uuid, text, text, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Billing (service role only — called by the verified payment webhook)
-- ---------------------------------------------------------------------------
create or replace function public.record_webhook_event(p_provider text, p_event_id text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with ins as (
    insert into public.webhook_events (provider, event_id)
    values (p_provider, p_event_id)
    on conflict do nothing
    returning 1
  )
  select exists (select 1 from ins);
$$;

create or replace function public.activate_subscription(
  p_user uuid, p_plan text, p_provider text, p_provider_subscription text,
  p_period_start timestamptz, p_period_end timestamptz,
  p_provider_payment text, p_amount_cents int, p_currency text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub uuid;
begin
  if not exists (select 1 from public.plans where code = p_plan and is_active) then
    raise exception 'unknown plan %', p_plan;
  end if;

  -- Renewal of the same provider subscription: extend it.
  select id into v_sub from public.subscriptions
  where provider = p_provider and provider_subscription_id = p_provider_subscription;

  if v_sub is null then
    update public.subscriptions
       set status = 'canceled', cancel_at_period_end = false
     where user_id = p_user and status = 'active';

    insert into public.subscriptions
      (user_id, plan_code, status, current_period_start, current_period_end, provider, provider_subscription_id)
    values
      (p_user, p_plan, 'active', p_period_start, p_period_end, p_provider, p_provider_subscription)
    returning id into v_sub;
  else
    update public.subscriptions
       set status = 'active', plan_code = p_plan,
           current_period_start = p_period_start, current_period_end = p_period_end,
           cancel_at_period_end = false
     where id = v_sub;
  end if;

  insert into public.payments
    (user_id, subscription_id, plan_code, provider, provider_payment_id, amount_cents, currency, status)
  values
    (p_user, v_sub, p_plan, p_provider, p_provider_payment, p_amount_cents, p_currency, 'succeeded')
  on conflict (provider, provider_payment_id)
  do update set status = 'succeeded', subscription_id = excluded.subscription_id;

  return v_sub;
end;
$$;

create or replace function public.mark_payment_failed(
  p_user uuid, p_plan text, p_provider text, p_provider_payment text, p_amount_cents int, p_currency text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.payments
    (user_id, plan_code, provider, provider_payment_id, amount_cents, currency, status)
  values
    (p_user, p_plan, p_provider, p_provider_payment, p_amount_cents, p_currency, 'failed')
  on conflict (provider, provider_payment_id)
  do update set status = 'failed'
  where public.payments.status <> 'succeeded';
$$;

create or replace function public.cancel_subscription_by_provider(
  p_provider text, p_provider_subscription text, p_at_period_end boolean
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.subscriptions
     set cancel_at_period_end = p_at_period_end,
         status = case when p_at_period_end then status else 'canceled' end
   where provider = p_provider and provider_subscription_id = p_provider_subscription;
$$;

revoke execute on function public.record_webhook_event(text, text) from public, anon, authenticated;
revoke execute on function public.activate_subscription(uuid, text, text, text, timestamptz, timestamptz, text, int, text) from public, anon, authenticated;
revoke execute on function public.mark_payment_failed(uuid, text, text, text, int, text) from public, anon, authenticated;
revoke execute on function public.cancel_subscription_by_provider(text, text, boolean) from public, anon, authenticated;
grant execute on function public.record_webhook_event(text, text) to service_role;
grant execute on function public.activate_subscription(uuid, text, text, text, timestamptz, timestamptz, text, int, text) to service_role;
grant execute on function public.mark_payment_failed(uuid, text, text, text, int, text) to service_role;
grant execute on function public.cancel_subscription_by_provider(text, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- Publishing (the only way to change slug / status / published snapshot)
-- ---------------------------------------------------------------------------
create or replace function public.check_slug_available(p_slug text, p_portfolio uuid default null)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_slug !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' or v_slug ~ '--' or public.is_reserved_slug(v_slug) then
    return false;
  end if;
  return not exists (
    select 1 from public.portfolios
    where lower(slug) = v_slug and (p_portfolio is null or id <> p_portfolio)
  );
end;
$$;

create or replace function public.publish_portfolio(p_id uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_row  public.portfolios;
  v_slug text := lower(trim(coalesce(p_slug, '')));
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_row from public.portfolios where id = p_id and user_id = v_uid for update;
  if not found then
    raise exception 'portfolio_not_found' using errcode = 'P0002';
  end if;

  if not public._can_use_template(v_uid, v_row.template_id) then
    raise exception 'premium_required' using errcode = '42501';
  end if;

  begin
    update public.portfolios
       set slug = v_slug,
           status = 'published',
           published_content = content,
           published_at = now()
     where id = p_id;
  exception
    when unique_violation then
      raise exception 'slug_taken' using errcode = '23505';
    when check_violation then
      raise exception 'slug_invalid' using errcode = '23514';
  end;

  return jsonb_build_object('id', p_id, 'slug', v_slug, 'published_at', now());
end;
$$;

create or replace function public.unpublish_portfolio(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  update public.portfolios
     set status = 'draft', published_content = null, published_at = null
   where id = p_id and user_id = auth.uid();

  if not found then
    raise exception 'portfolio_not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Public read path. Returns null unless the portfolio is published AND its owner is
-- still allowed to use the template it was built on (e.g. premium lapsed => hidden).
create or replace function public.get_published_portfolio(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'title', p.title,
    'content', p.published_content,
    'published_at', p.published_at
  )
  from public.portfolios p
  where lower(p.slug) = lower(trim(p_slug))
    and p.status = 'published'
    and p.published_content is not null
    and public._can_use_template(p.user_id, p.template_id);
$$;

create or replace function public.duplicate_portfolio(p_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.portfolios (user_id, title, creation_method, template_id, prompt, content)
  select user_id, left('Copy of ' || title, 120), creation_method, template_id, prompt, content
  from public.portfolios
  where id = p_id and user_id = auth.uid()
  returning id into v_id;

  if v_id is null then
    raise exception 'portfolio_not_found' using errcode = 'P0002';
  end if;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profile + CV data saved as one transaction (security invoker => RLS applies)
-- ---------------------------------------------------------------------------
create or replace function public.save_profile_bundle(p jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  update public.profiles set
    full_name    = left(coalesce(p ->> 'full_name', ''), 120),
    headline     = left(coalesce(p ->> 'headline', ''), 160),
    email        = left(coalesce(p ->> 'email', ''), 254),
    phone        = left(coalesce(p ->> 'phone', ''), 40),
    location     = left(coalesce(p ->> 'location', ''), 120),
    summary      = left(coalesce(p ->> 'summary', ''), 3000),
    avatar_url   = left(coalesce(p ->> 'avatar_url', ''), 600),
    social_links = case when jsonb_typeof(p -> 'social_links') = 'object' then p -> 'social_links' else '{}'::jsonb end
  where id = v_uid;

  delete from public.skills where user_id = v_uid;
  insert into public.skills (user_id, name, position)
  select v_uid, left(trim(t.v), 60), t.ord - 1
  from jsonb_array_elements_text(coalesce(p -> 'skills', '[]'::jsonb)) with ordinality as t(v, ord)
  where trim(t.v) <> '' and t.ord <= 50
  on conflict do nothing;

  delete from public.experiences where user_id = v_uid;
  insert into public.experiences (user_id, role, company, start_date, end_date, is_current, description, position)
  select v_uid,
         left(coalesce(t.e ->> 'role', ''), 120),
         left(coalesce(t.e ->> 'company', ''), 120),
         left(coalesce(t.e ->> 'start_date', ''), 40),
         left(coalesce(t.e ->> 'end_date', ''), 40),
         coalesce((t.e ->> 'is_current') = 'true', false),
         left(coalesce(t.e ->> 'description', ''), 2000),
         t.ord - 1
  from jsonb_array_elements(coalesce(p -> 'experiences', '[]'::jsonb)) with ordinality as t(e, ord)
  where t.ord <= 30
    and (trim(coalesce(t.e ->> 'role', '')) <> '' or trim(coalesce(t.e ->> 'company', '')) <> '');

  delete from public.education where user_id = v_uid;
  insert into public.education (user_id, title, institution, start_date, end_date, description, position)
  select v_uid,
         left(coalesce(t.e ->> 'title', ''), 160),
         left(coalesce(t.e ->> 'institution', ''), 160),
         left(coalesce(t.e ->> 'start_date', ''), 40),
         left(coalesce(t.e ->> 'end_date', ''), 40),
         left(coalesce(t.e ->> 'description', ''), 2000),
         t.ord - 1
  from jsonb_array_elements(coalesce(p -> 'education', '[]'::jsonb)) with ordinality as t(e, ord)
  where t.ord <= 30
    and (trim(coalesce(t.e ->> 'title', '')) <> '' or trim(coalesce(t.e ->> 'institution', '')) <> '');

  delete from public.projects where user_id = v_uid;
  insert into public.projects (user_id, name, description, url, image_url, tags, position)
  select v_uid,
         left(trim(t.e ->> 'name'), 160),
         left(coalesce(t.e ->> 'description', ''), 2000),
         left(coalesce(t.e ->> 'url', ''), 600),
         left(coalesce(t.e ->> 'image_url', ''), 600),
         coalesce(array(
           select left(trim(x), 30)
           from jsonb_array_elements_text(
             case when jsonb_typeof(t.e -> 'tags') = 'array' then t.e -> 'tags' else '[]'::jsonb end
           ) as x
           where trim(x) <> ''
           limit 10
         ), '{}'::text[]),
         t.ord - 1
  from jsonb_array_elements(coalesce(p -> 'projects', '[]'::jsonb)) with ordinality as t(e, ord)
  where t.ord <= 30 and trim(coalesce(t.e ->> 'name', '')) <> '';
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.skills           enable row level security;
alter table public.experiences      enable row level security;
alter table public.education        enable row level security;
alter table public.projects         enable row level security;
alter table public.plans            enable row level security;
alter table public.subscriptions    enable row level security;
alter table public.payments         enable row level security;
alter table public.webhook_events   enable row level security;
alter table public.templates        enable row level security;
alter table public.portfolios       enable row level security;
alter table public.generation_usage enable row level security;

-- Profiles: own row only; created by trigger, removed by cascade.
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- CV data children: full control over own rows.
create policy skills_own on public.skills for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy experiences_own on public.experiences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy education_own on public.education for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy projects_own on public.projects for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Catalogues: readable by everyone (needed by the public pricing + template pages).
create policy plans_read on public.plans for select to anon, authenticated using (is_active);
create policy templates_read on public.templates for select to anon, authenticated using (is_active);

-- Billing + usage: users may READ their own rows; nobody writes from the browser.
create policy subscriptions_select_own on public.subscriptions for select to authenticated using (user_id = auth.uid());
create policy payments_select_own on public.payments for select to authenticated using (user_id = auth.uid());
create policy usage_select_own on public.generation_usage for select to authenticated using (user_id = auth.uid());
-- webhook_events: RLS on, no policies => no access except service role.

-- Portfolios: owner only. Premium templates are enforced on INSERT.
create policy portfolios_select_own on public.portfolios for select to authenticated using (user_id = auth.uid());
create policy portfolios_insert_own on public.portfolios for insert to authenticated
  with check (user_id = auth.uid() and public.can_use_template(template_id));
create policy portfolios_update_own on public.portfolios for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy portfolios_delete_own on public.portfolios for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Privileges (defence in depth on top of RLS)
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.skills, public.experiences, public.education, public.projects,
              public.subscriptions, public.payments, public.webhook_events, public.generation_usage,
              public.portfolios, public.plans, public.templates
  from anon, authenticated;

grant select on public.plans, public.templates to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, headline, email, phone, location, summary, avatar_url, social_links,
              cv_path, cv_filename, cv_uploaded_at, cv_parsed_at, notification_prefs, preferred_language)
  on public.profiles to authenticated;
grant select, insert, update, delete on public.skills, public.experiences, public.education, public.projects
  to authenticated;

grant select on public.subscriptions, public.payments, public.generation_usage to authenticated;

-- Slug, status, published snapshot: NOT writable directly.
grant select on public.portfolios to authenticated;
grant insert (user_id, title, creation_method, template_id, prompt, content) on public.portfolios to authenticated;
grant update (title, content, prompt) on public.portfolios to authenticated;
grant delete on public.portfolios to authenticated;

grant execute on function public.can_use_template(uuid) to authenticated;
grant execute on function public.get_my_plan() to authenticated;
grant execute on function public.check_slug_available(text, uuid) to authenticated;
grant execute on function public.publish_portfolio(uuid, text) to authenticated;
grant execute on function public.unpublish_portfolio(uuid) to authenticated;
grant execute on function public.duplicate_portfolio(uuid) to authenticated;
grant execute on function public.save_profile_bundle(jsonb) to authenticated;
revoke execute on function public.get_published_portfolio(text) from public;
grant execute on function public.get_published_portfolio(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage
--   cvs               PRIVATE. Only the owner can read/write: <user_id>/<file>.pdf
--   avatars           public read (shown on published portfolios), owner write
--   portfolio-assets  public read (project images on published portfolios), owner write
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('cvs', 'cvs', false, 5242880, array['application/pdf']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('portfolio-assets', 'portfolio-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy cvs_owner_all on storage.objects for all to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy avatars_owner_write on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy assets_owner_write on storage.objects for all to authenticated
  using (bucket_id = 'portfolio-assets' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'portfolio-assets' and (storage.foldername(name))[1] = auth.uid()::text);
