-- Requires the pg_net extension (enabled by default on Supabase).
-- Run this once in Supabase Dashboard → SQL Editor.

-- 1. Enable pg_net if it isn't already active.
create extension if not exists pg_net with schema extensions;

-- 2. Function that fires the Vercel deploy hook.
--    Replace the two placeholder values before running.
create or replace function public.trigger_vercel_deploy()
returns trigger
language plpgsql
security definer          -- runs as the function owner, not the calling role
set search_path = public
as $$
declare
  deploy_hook_url  text := 'https://YOUR_VERCEL_DEPLOY_HOOK_URL'; -- replace
  webhook_secret   text := 'YOUR_DEPLOY_HOOK_SECRET';             -- replace
begin
  -- Fire-and-forget HTTP POST; pg_net is non-blocking.
  perform net.http_post(
    url     := deploy_hook_url,
    headers := jsonb_build_object(
                 'Content-Type',      'application/json',
                 'x-webhook-secret',  webhook_secret
               ),
    body    := '{}'::jsonb
  );

  return new;
end;
$$;

-- 3. Trigger: fires after every INSERT on the posts table.
--    Only new published posts should cause a rebuild; adjust the WHEN
--    clause below if your table has a status/published column.
create or replace trigger on_post_insert
  after insert on public.posts
  for each row
  -- Optional: only deploy when the post is published
  -- when (new.status = 'published')
  execute function public.trigger_vercel_deploy();
