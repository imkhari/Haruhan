create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null check (length(lesson_id) <= 128 and lesson_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  completed_at timestamptz not null check (isfinite(completed_at) and completed_at >= '2000-01-01T00:00:00Z'),
  primary key (user_id, lesson_id)
);

alter table public.lesson_progress enable row level security;

revoke all on public.lesson_progress from anon, authenticated;
grant select, insert, update on public.lesson_progress to authenticated;

create policy "Read own progress" on public.lesson_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Insert own progress" on public.lesson_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Update own progress" on public.lesson_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.merge_lesson_progress(p_user_id uuid, p_completions jsonb)
returns table (lesson_id text, completed_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  caller uuid := (select auth.uid());
begin
  if caller is null or caller is distinct from p_user_id then
    raise exception 'Progress requires the current account' using errcode = '42501';
  end if;
  if jsonb_typeof(p_completions) is distinct from 'array' or jsonb_array_length(p_completions) > 1000 then
    raise exception 'Invalid progress payload' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_completions) as item(lesson_id text, completed_at timestamptz)
    where item.lesson_id is null or length(item.lesson_id) > 128
      or item.lesson_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      or item.completed_at is null or not isfinite(item.completed_at)
      or item.completed_at < '2000-01-01T00:00:00Z'
      or item.completed_at > now() + interval '5 minutes'
  ) then
    raise exception 'Invalid lesson completion' using errcode = '22023';
  end if;

  return query
    insert into public.lesson_progress as progress (user_id, lesson_id, completed_at)
    select caller, item.lesson_id, min(item.completed_at)
    from jsonb_to_recordset(p_completions) as item(lesson_id text, completed_at timestamptz)
    group by item.lesson_id order by item.lesson_id
    on conflict (user_id, lesson_id) do update
      set completed_at = least(progress.completed_at, excluded.completed_at)
    returning progress.lesson_id, progress.completed_at;
end;
$$;

revoke execute on function public.merge_lesson_progress(uuid, jsonb) from public, anon;
grant execute on function public.merge_lesson_progress(uuid, jsonb) to authenticated;
