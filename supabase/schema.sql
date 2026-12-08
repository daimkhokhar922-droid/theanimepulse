create table if not exists public.content_engagement (
  content_slug text not null,
  viewer_id uuid not null,
  episode_key text not null check (episode_key ~ '^s[1-9][0-9]*e[1-9][0-9]*$'),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (content_slug, viewer_id, episode_key)
);

alter table public.content_engagement enable row level security;
revoke all on public.content_engagement from anon, authenticated;

create or replace function public.record_content_engagement(
  p_content_slug text,
  p_viewer_id uuid,
  p_episode_key text,
  p_completed boolean
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.content_engagement as existing (
    content_slug,
    viewer_id,
    episode_key,
    completed_at
  )
  values (
    p_content_slug,
    p_viewer_id,
    p_episode_key,
    case when p_completed then now() else null end
  )
  on conflict (content_slug, viewer_id, episode_key)
  do update set completed_at = coalesce(existing.completed_at, excluded.completed_at);
$$;

create or replace function public.get_content_like_stats(p_content_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with counts as (
    select
      count(distinct viewer_id)::integer as viewers,
      (count(distinct viewer_id) filter (where completed_at is not null))::integer as likes
    from public.content_engagement
    where content_slug = p_content_slug
  )
  select jsonb_build_object(
    'viewers', viewers,
    'likes', likes,
    'percentage', case when viewers = 0 then null else round(likes * 100.0 / viewers)::integer end
  )
  from counts;
$$;

revoke all on function public.record_content_engagement(text, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.get_content_like_stats(text) from public, anon, authenticated;
grant execute on function public.record_content_engagement(text, uuid, text, boolean) to service_role;
grant execute on function public.get_content_like_stats(text) to service_role;