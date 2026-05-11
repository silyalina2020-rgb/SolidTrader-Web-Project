import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  console.log('[subscribe] Endpoint called');
  try {
    const body = await request.json();
    console.log('[subscribe] Request body:', body);
    const { email } = body;

    if (!email || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
      console.log('[subscribe] Invalid email:', email);
      return new Response(JSON.stringify({ error: 'Please enter a valid email address.' }), { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    console.log('[subscribe] Supabase admin client created. Inserting email...');
    
    const { data, error } = await supabase
      .from('subscriptions')
      .insert([{ email, status: 'active' }])
      .select();

    if (error) {
      console.error('[subscribe] Supabase insert error:', JSON.stringify(error));
      // Unique constraint violation — already subscribed
      if (error.code === '23505') {
        return new Response(JSON.stringify({ alreadySubscribed: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: `DB Error: ${error.message} (Code: ${error.code})` }), { status: 500 });
    }

    console.log('[subscribe] Successfully inserted:', email, data);
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    console.error('[subscribe] Unexpected server error:', err.message, err.stack);
    return new Response(JSON.stringify({ error: `Server error: ${err.message}` }), { status: 500 });
  }
}
