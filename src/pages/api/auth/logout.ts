import { createSupabaseServer } from '../../../lib/supabase';

export async function POST({ request }: { request: Request }) {
  const cookieHeaders = new Headers();
  const supabase = createSupabaseServer(request, cookieHeaders);
  await supabase.auth.signOut();

  const response = new Response(null, {
    status: 302,
    headers: { Location: '/admin/login' },
  });
  cookieHeaders.forEach((value, key) => response.headers.append(key, value));
  return response;
}
