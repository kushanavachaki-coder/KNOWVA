import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { Request } from 'express';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabasePublishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export type AuthenticatedSupabaseContext = {
  client: SupabaseClient;
  user: User;
};

/**
 * Creates a request-scoped Supabase client using the caller's access token.
 *
 * The publishable key is not a secret. The user's access token is forwarded
 * so Postgres RLS evaluates every query as that user. Never replace this with
 * a service-role key or a shared privileged client.
 */
export async function createAuthenticatedSupabaseContext(
  req: Request,
): Promise<AuthenticatedSupabaseContext> {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Supabase server configuration is missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.',
    );
  }

  const authorization = req.headers.authorization ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  const accessToken = match?.[1]?.trim();

  if (!accessToken) {
    throw new Error('A valid Supabase access token is required.');
  }

  const client = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  // Verify the token with Supabase Auth. Do not trust decoded client claims.
  const { data, error } = await client.auth.getUser(accessToken);
  if (error || !data.user) {
    throw new Error('Supabase session is invalid or expired.');
  }

  return { client, user: data.user };
}
