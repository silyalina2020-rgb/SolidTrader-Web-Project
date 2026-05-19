export const prerender = false;

export async function POST({ request }: { request: Request }) {
  const secret = import.meta.env.DEPLOY_HOOK_SECRET;
  const hookUrl = import.meta.env.VERCEL_DEPLOY_HOOK_URL;

  if (!secret || !hookUrl) {
    return new Response(JSON.stringify({ error: "Server misconfiguration" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const incoming = request.headers.get("x-webhook-secret");
  if (!incoming || incoming !== secret) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const res = await fetch(hookUrl, { method: "POST" });
  if (!res.ok) {
    return new Response(JSON.stringify({ error: "Deploy hook failed", status: res.status }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ ok: true, message: "Deploy triggered" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export async function GET() {
  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: { "Content-Type": "application/json", Allow: "POST" },
  });
}
