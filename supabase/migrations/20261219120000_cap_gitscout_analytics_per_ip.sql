-- Daily per-IP caps on the analytics writes that had none, so one address can't fill the tables with rows:
-- distinct events, distinct page paths and rating lookups. The caps sit far above what a person does in a day.
-- Existing signatures are kept, so the deployed app keeps working before and after its next release.

alter table gitscout.seen drop constraint seen_kind_check;
alter table gitscout.seen add constraint seen_kind_check
  check (kind in ('path', 'profile', 'duel', 'event', 'path-ip', 'rating'));

-- Whether the visitor has stayed under `p_limit` rows of one kind today.
create function gitscout.under_kind_cap(p_visitor bytea, p_kind text, p_limit integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < p_limit from gitscout.seen
  where day = (now() at time zone 'utc')::date and visitor = p_visitor and kind = p_kind;
$$;

revoke all on function gitscout.under_kind_cap(bytea, text, integer) from public, anon, authenticated, service_role;

create or replace function gitscout.record_event(p_name text, p_data jsonb, p_ip text, p_ua text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_data jsonb := coalesce(p_data, '{}');
  v_login text;
  v_ip bytea;
begin
  if p_name is null or p_name not in (
    'card_requested', 'card_request_failed', 'card_downloaded', 'card_shared',
    'duel_shared', 'github_star_clicked', 'readme_badge_copied', 'sign_in_started',
    'recap_story_opened', 'recap_finale_reached', 'recap_image_downloaded', 'recap_shared',
    'invite_shared', 'challenge_opened',
    'duel_started', 'league_action', 'profile_updated', 'profile_setup', 'special_card_saved',
    'recap_embed_copied', 'player_link_clicked', 'outbound_clicked', 'cta_clicked', 'feature_used',
    'sign_in_completed', 'sign_in_failed', 'site_referred', 'recap_story_left'
  ) then
    raise exception 'unknown event' using errcode = '22023';
  end if;

  -- Every login an event names must be a registered player.
  foreach v_login in array array[v_data ->> 'login', v_data ->> 'left', v_data ->> 'right'] loop
    if v_login is not null
      and not exists (select 1 from gitscout.players where login = lower(v_login)) then
      return;
    end if;
  end loop;

  v_ip := gitscout.visitor_hash(p_ip, 'ip');
  -- At most 500 distinct events an address a day; repeats of one are already counted once.
  if not gitscout.under_kind_cap(v_ip, 'event', 500) then
    return;
  end if;

  if not gitscout.first_seen(v_ip, 'event', p_name || v_data::text) then
    return;
  end if;

  insert into gitscout.events as t (day, name, data, count, visitors, source)
  values ((now() at time zone 'utc')::date, p_name, v_data, 1, 1, 'site')
  on conflict (day, name, data, source) do update
    set count = t.count + 1, visitors = t.visitors + 1;
end;
$$;

create or replace function gitscout.record_page_view(p_path text, p_ip text, p_ua text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  login_re constant text := '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$';
  v bytea;
  v_ip bytea;
  is_new boolean;
  profile text[];
  recap text[];
  duel text[];
  a text;
  b text;
begin
  if p_path is null or p_path !~ '^/' or char_length(p_path) > 2048 then
    raise exception 'invalid path' using errcode = '22023';
  end if;

  -- Profile and duel pages count only for registered players; anything else is not recorded at all.
  profile := regexp_match(p_path, '^(?:/(?:tr|en))?/u/([^/]+)/?$');
  recap := regexp_match(p_path, '^(?:/(?:tr|en))?/u/([^/]+)/recap/?$');
  duel := regexp_match(p_path, '^(?:/(?:tr|en))?/vs/([^/]+)/([^/]+)/?$');
  if profile is not null then
    a := lower(profile[1]);
    if a !~ login_re or not exists (select 1 from gitscout.players where login = a) then
      return;
    end if;
  elsif recap is not null then
    -- A year recap counts as a page path only, never as a profile view, and only for a registered player.
    a := lower(recap[1]);
    if a !~ login_re or not exists (select 1 from gitscout.players where login = a) then
      return;
    end if;
  elsif duel is not null then
    a := least(lower(duel[1]), lower(duel[2]));
    b := greatest(lower(duel[1]), lower(duel[2]));
    if a = b or a !~ login_re or b !~ login_re
      or (select count(*) from gitscout.players where login in (a, b)) < 2 then
      return;
    end if;
  end if;

  v := gitscout.visitor_hash(p_ip, p_ua);
  v_ip := gitscout.visitor_hash(p_ip, 'ip');

  -- At most 1000 distinct paths an address a day, whatever user agent it sends: every duel pair is its own
  -- path, so without this one address could open a row for each pair. A path it already opened today still counts.
  if not gitscout.under_kind_cap(v_ip, 'path-ip', 1000)
    and not exists (
      select 1 from gitscout.seen
      where day = today and visitor = v_ip and kind = 'path-ip' and target = p_path
    ) then
    return;
  end if;
  perform gitscout.first_seen(v_ip, 'path-ip', p_path);

  -- pageviews counts every open (traffic), visitors the day's unique people.
  is_new := gitscout.first_seen(v, 'path', p_path);
  insert into gitscout.page_views as t (day, path, pageviews, visitors, source)
  values (today, p_path, 1, case when is_new then 1 else 0 end, 'site')
  on conflict (day, path, source) do update
    set pageviews = t.pageviews + 1,
        visitors = t.visitors + case when is_new then 1 else 0 end;

  if not gitscout.under_daily_cap(v_ip) then
    return;
  end if;

  -- One count per IP per day; the language prefix and casing merge, and A–B equals B–A.
  if profile is not null then
    if gitscout.first_seen(v_ip, 'profile', a) then
      insert into gitscout.profile_views as t (login, day, views, source)
      values (a, today, 1, 'site')
      on conflict (login, day, source) do update set views = t.views + 1;
    end if;
  elsif duel is not null then
    if gitscout.first_seen(v_ip, 'duel', a || '|' || b) then
      insert into gitscout.duel_views as t (left_login, right_login, day, views, source)
      values (a, b, today, 1, 'site')
      on conflict (left_login, right_login, day, source) do update set views = t.views + 1;
    end if;
  end if;
end;
$$;

-- The IP is optional so the deployed app's two-argument call keeps working until its next release.
drop function gitscout.record_rating_lookup(text, bigint);

create function gitscout.record_rating_lookup(p_login text, p_viewer bigint, p_ip text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ip bytea;
begin
  if p_login is null or not exists (select 1 from gitscout.players where login = lower(p_login)) then
    return;
  end if;

  if p_ip is not null then
    v_ip := gitscout.visitor_hash(p_ip, 'ip');
    -- One count per address, player and day, and at most 300 players an address a day.
    if not gitscout.under_kind_cap(v_ip, 'rating', 300)
      or not gitscout.first_seen(v_ip, 'rating', lower(p_login)) then
      return;
    end if;
  end if;

  insert into gitscout.rating_lookups as t (login, viewer_github_id)
  values (lower(p_login), p_viewer)
  on conflict (day, login, (coalesce(viewer_github_id, 0))) do update
    set count = t.count + 1;
end;
$$;

revoke all on function gitscout.record_rating_lookup(text, bigint, text) from public, anon, authenticated, service_role;
grant execute on function gitscout.record_rating_lookup(text, bigint, text) to gitscout_app;
