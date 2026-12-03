-- Applied 3 Dec 2026. Functions that act for one player need sign-in; leaderboard, season_board and public_profile stay public.
revoke execute on function public.add_friend(text), public.remove_friend(text), public.set_nickname(text), public.my_friends(), public.friends_board(text), public.season_report(text, int) from public, anon;
grant execute on function public.add_friend(text), public.remove_friend(text), public.set_nickname(text), public.my_friends(), public.friends_board(text), public.season_report(text, int) to authenticated;
