-- One table for all collections of the app (settings, plans, sessions, weights, food, favourites, to-dos).
-- The entries are small documents that the app always reads as a whole, so jsonb fits better than seven tables.
create table public.entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection text not null check (collection in ('one', 'plans', 'sessions', 'weights', 'food', 'favs', 'todos')),
  id text not null check (length(id) between 1 and 64),
  data jsonb not null check (jsonb_typeof(data) in ('object', 'null') and pg_column_size(data) < 262144),
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);

-- Everybody only sees and changes their own rows. Without signing in there is no access at all.
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;
grant select, insert, update, delete on public.entries to authenticated;

-- "(select auth.uid())" is evaluated once per query instead of once per row.
create policy "read own entries" on public.entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "add own entries" on public.entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change own entries" on public.entries
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own entries" on public.entries
  for delete to authenticated using (user_id = (select auth.uid()));

create function public.touch_entry() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger touch_entry before update on public.entries
  for each row execute function public.touch_entry();

-- Same rule as deepMerge() in src/lib/util.ts: objects are merged, everything else is replaced.
create function public.merge_json(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(a) = 'object' and jsonb_typeof(b) = 'object' then
      a || coalesce(
        (select jsonb_object_agg(e.key, case when a ? e.key then public.merge_json(a -> e.key, e.value) else e.value end)
         from jsonb_each(b) e),
        '{}'::jsonb)
    else b
  end
$$;

-- Merges in one step, so changes from two devices do not overwrite each other. Runs with the rights of the
-- caller, the policies above apply.
create function public.merge_entry(p_collection text, p_id text, p_patch jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.entries as e (collection, id, data)
  values (p_collection, p_id, p_patch)
  on conflict (user_id, collection, id) do update set data = public.merge_json(e.data, excluded.data);
$$;
revoke all on function public.merge_entry(text, text, jsonb) from public, anon;
revoke all on function public.merge_json(jsonb, jsonb) from public, anon;
revoke all on function public.touch_entry() from public, anon, authenticated;
grant execute on function public.merge_entry(text, text, jsonb) to authenticated;
grant execute on function public.merge_json(jsonb, jsonb) to authenticated;
