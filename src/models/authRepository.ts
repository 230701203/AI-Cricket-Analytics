import { supabase } from "@/lib/supabase/client";
import type { ProfileInput, SignInInput, SignUpInput } from "./authSchemas";

export async function signInWithPassword({ email, password }: SignInInput) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** The person's details as the database names them. */
const toColumns = (d: ProfileInput) => ({
  full_name: d.fullName,
  organization: d.organization,
  date_of_birth: d.dateOfBirth,
  city: d.city,
  experience_years: d.experienceYears === "" ? null : Number(d.experienceYears),
  level: d.level,
  playing_role: d.role === "player" ? d.playingRole : "",
  batting_style: d.role === "player" ? d.battingStyle : "",
  bowling_style: d.role === "player" ? d.bowlingStyle : "",
  age_group: d.role === "coach" ? d.ageGroup : "",
});

/** Returns true when the new account is signed in straight away (no email confirmation). */
export async function createAccount({ email, password, ...details }: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
      // The database accepts only coach or player here.
      data: { ...toColumns(details), role: details.role },
    },
  });
  if (error) throw error;
  return data.session !== null;
}

/** A temporary account that can look around but not save. */
export async function signInAsGuest() {
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSessionUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/account`,
  });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function updateProfile(userId: string, details: ProfileInput) {
  // .select() makes a write that matched no row show up as an error.
  const { error } = await supabase
    .from("profiles")
    .update(toColumns(details))
    .eq("id", userId)
    .select("id")
    .single();
  if (error) throw error;
  const role = await supabase.rpc("set_my_role", { _role: details.role });
  if (role.error) throw role.error;
}
