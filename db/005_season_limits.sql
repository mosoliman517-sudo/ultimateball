-- Season ranking: the browser reports its own points, so limit what one account can claim.
-- This slows cheating; it does not stop it. A full fix needs the other player to confirm the result (as ballknowledge does).
-- Run once: Supabase (project qzskqkfidobxbxqlgexh) -> SQL editor -> paste -> Run. Safe to run again.
create or replace function public.season_report(p_world text, p_delta int) returns text
language plpgsql security definer set search_path = public as $$
declare d int := greatest(-32, least(32, p_delta)); today int; n int;
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where user_id = auth.uid()) then return 'noname'; end if;
  if (select count(*) from public.ranked_results where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 10 then return 'slow'; end if;
  select count(*), coalesce(sum(delta), 0) into n, today from public.ranked_results where user_id = auth.uid() and created_at > now() - interval '1 day';
  if n >= 40 then return 'slow'; end if;
  if today + d > 200 then d := greatest(0, 200 - today); end if;   -- at most 200 points gained in any 24 hours
  insert into public.ranked_results (user_id, world, delta) values (auth.uid(), p_world, d);
  return 'ok';
end $$;
revoke all on function public.season_report(text, int) from public, anon;
grant execute on function public.season_report(text, int) to authenticated;
