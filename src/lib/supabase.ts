import { createClient } from '@supabase/supabase-js';
import { createServerClient, parseCookieHeader, serializeCookieHeader } 
  from '@supabase/ssr';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // In UI prototype mode, fail gracefully or throw if required
  console.warn('Missing PUBLIC_SUPABASE_URL or PUBLIC_SUPABASE_ANON_KEY. Falling back to local placeholder.');
}

// Browser client (for React islands — read only, respects RLS)
export const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true }
});
export const supabaseBrowser = supabase; 

// Server-side ADMIN client factory — use only on the server.
export function getSupabaseAdmin() {
  if (!supabaseServiceRoleKey) {
     console.warn('Missing SUPABASE_SERVICE_ROLE_KEY. Set this only on the server.');
  }

  return createClient(supabaseUrl || 'https://placeholder.supabase.co', 
    supabaseServiceRoleKey || 'placeholder-service-key', {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

// Server client factory (for Astro pages + middleware — session/auth only)
export function createSupabaseServer(
  request: Request,
  headers: Headers
) {
  return createServerClient(supabaseUrl || 'https://placeholder.supabase.co', 
    supabaseAnonKey || 'placeholder-anon-key', {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '');
      },
      setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          headers.append(
            'Set-Cookie',
            serializeCookieHeader(name, value, options)
          );
        });
      },
    },
  });
}
