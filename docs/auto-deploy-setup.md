# Auto-deploy setup: Supabase → Vercel

When a new post is inserted into Supabase, a Postgres trigger fires a POST
request to `/api/deploy-hook`, which in turn calls the Vercel Deploy Hook and
kicks off a new static build.

---

## 1. Generate the Vercel Deploy Hook URL

1. Open [vercel.com](https://vercel.com) and go to your project.
2. **Settings → Git → Deploy Hooks**.
3. Click **Create Hook**, give it a name (e.g. `supabase-post-publish`), and
   choose the branch to deploy (usually `main`).
4. Copy the generated URL — it looks like:
   ```
   https://api.vercel.com/v1/integrations/deploy/prj_xxxx/yyyyyyy
   ```

---

## 2. Set environment variables in Vercel

1. Go to your project → **Settings → Environment Variables**.
2. Add the following two variables (all environments, or Production only):

   | Name | Value |
   |------|-------|
   | `DEPLOY_HOOK_SECRET` | A random string — generate one with `openssl rand -hex 32` |
   | `VERCEL_DEPLOY_HOOK_URL` | The URL you copied in step 1 |

3. **Redeploy** the project once so the new env vars take effect.

---

## 3. Enable the Supabase Postgres trigger

1. Open your Supabase project → **SQL Editor → New query**.
2. Open `supabase/deploy-webhook.sql` from this repository.
3. Replace the two placeholder values at the top of the function:
   - `YOUR_VERCEL_DEPLOY_HOOK_URL` → the URL from step 1
   - `YOUR_DEPLOY_HOOK_SECRET` → the same secret you set in Vercel
4. Run the query. You should see no errors.

> **Optional:** If your `posts` table has a `status` column, uncomment the
> `WHEN (new.status = 'published')` line in the trigger so only published
> posts cause a rebuild.

---

## 4. Test the webhook manually

### Test the `/api/deploy-hook` endpoint directly

```bash
curl -X POST https://YOUR_VERCEL_DOMAIN/api/deploy-hook \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_DEPLOY_HOOK_SECRET"
```

Expected response:
```json
{"ok":true,"message":"Deploy triggered"}
```

### Test that the Postgres trigger fires

```sql
-- Insert a dummy post and check pg_net's request log
insert into public.posts (slug, title, created_at)
values ('test-auto-deploy', 'Test Auto Deploy', now());

-- Inspect the outbound request (pg_net stores results here)
select id, status_code, error_msg, response_body
from net._http_response
order by id desc
limit 5;
```

A `status_code` of `200` confirms the trigger reached your endpoint and the
deploy was queued.

---

## How it works

```
Supabase INSERT
  └─ Postgres trigger (on_post_insert)
       └─ pg_net HTTP POST → /api/deploy-hook
            └─ validates x-webhook-secret header
                 └─ fetch() → VERCEL_DEPLOY_HOOK_URL
                      └─ Vercel rebuilds & redeploys the site
```
