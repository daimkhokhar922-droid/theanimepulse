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

create table if not exists public.content_reviews (
  content_slug text not null,
  viewer_id uuid not null,
  rating integer not null check (rating between 1 and 5),
  review text not null check (char_length(btrim(review)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (content_slug, viewer_id)
);

alter table public.content_reviews enable row level security;
revoke all on public.content_reviews from anon, authenticated;

create or replace function public.upsert_content_review(
  p_content_slug text,
  p_viewer_id uuid,
  p_rating integer,
  p_review text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.content_reviews as existing (
    content_slug,
    viewer_id,
    rating,
    review
  )
  values (
    p_content_slug,
    p_viewer_id,
    p_rating,
    btrim(p_review)
  )
  on conflict (content_slug, viewer_id)
  do update set
    rating = excluded.rating,
    review = excluded.review,
    updated_at = now();
$$;

create or replace function public.get_content_reviews(p_content_slug text, p_viewer_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'averageRating', (
      select round(avg(rating)::numeric, 1)
      from public.content_reviews
      where content_slug = p_content_slug
    ),
    'reviewCount', (
      select count(*)::integer
      from public.content_reviews
      where content_slug = p_content_slug
    ),
    'reviews', coalesce((
      select jsonb_agg(
        jsonb_build_object('rating', recent.rating, 'review', recent.review, 'createdAt', recent.updated_at)
        order by recent.updated_at desc
      )
      from (
        select rating, review, updated_at
        from public.content_reviews
        where content_slug = p_content_slug
        order by updated_at desc
        limit 10
      ) as recent
    ), '[]'::jsonb),
    'myReview', (
      select jsonb_build_object('rating', rating, 'review', review, 'createdAt', updated_at)
      from public.content_reviews
      where content_slug = p_content_slug and viewer_id = p_viewer_id
      limit 1
    )
  );
$$;

revoke all on function public.upsert_content_review(text, uuid, integer, text) from public, anon, authenticated;
revoke all on function public.get_content_reviews(text, uuid) from public, anon, authenticated;
grant execute on function public.upsert_content_review(text, uuid, integer, text) to service_role;
grant execute on function public.get_content_reviews(text, uuid) to service_role;