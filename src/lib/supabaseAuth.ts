import type { AuthChangeEvent, Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from './supabase';

/**
 * Supabase Auth operations for Knowva.
 *
 * This module is deliberately kept separate from the current app entry point
 * until the server API and data layer have been migrated to Supabase as well.
 * Do not switch the UI to these methods while API routes still require
 * Firebase ID tokens.
 */

export type KnowvaAuthUser = {
  id: string;
  email: string;
  name: string;
};

function toKnowvaUser(user: SupabaseUser): KnowvaAuthUser {
  const metadataName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === 'string'
        ? user.user_metadata.name
        : '';

  return {
    id: user.id,
    email: user.email ?? '',
    name: metadataName || user.email?.split('@')[0] || 'Student',
  };
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw error;
  if (!data.user) throw new Error('Sign-in did not return a user.');
  return toKnowvaUser(data.user);
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) throw error;

  return {
    user: data.user ? toKnowvaUser(data.user) : null,
    needsEmailConfirmation: !data.session,
  };
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });

  if (error) throw error;
  return data;
}

export async function signOutFromSupabase() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSupabaseUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user ? toKnowvaUser(data.user) : null;
}

export function subscribeToSupabaseAuth(
  callback: (user: KnowvaAuthUser | null, event: AuthChangeEvent, session: Session | null) => void,
) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(session?.user ? toKnowvaUser(session.user) : null, event, session);
  });

  return () => data.subscription.unsubscribe();
}
