import { supabase } from "@/lib/supabase/client";
import type { SignInInput, SignUpInput } from "./authSchemas";

export async function signInWithPassword({ email, password }: SignInInput) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Returns true when the new account is signed in straight away (no email confirmation). */
export async function createAccount({ email, password, fullName, organization }: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
      // No role here: roles are assigned by an administrator.
      data: { full_name: fullName, organization },
    },
  });
  if (error) throw error;
  return data.session !== null;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSessionUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}
