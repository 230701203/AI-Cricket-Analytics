/** The signed-in user's profile and role. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { AppRole } from "@/services/cricket";

export const qk = { profile: ["profile"] as const };

export const profileQuery = queryOptions({
  queryKey: qk.profile,
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return null;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    return {
      id: user.id,
      email: user.email ?? "",
      full_name:
        profile?.full_name || user.email?.split("@")[0] || (user.is_anonymous ? "Guest" : "User"),
      organization: profile?.organization ?? "",
      isGuest: user.is_anonymous === true,
      details: {
        dateOfBirth: profile?.date_of_birth ?? "",
        city: profile?.city ?? "",
        experienceYears: profile?.experience_years?.toString() ?? "",
        level: profile?.level ?? "",
        playingRole: profile?.playing_role ?? "",
        battingStyle: profile?.batting_style ?? "",
        bowlingStyle: profile?.bowling_style ?? "",
        ageGroup: profile?.age_group ?? "",
      },
      role: (roles?.[0]?.role ?? "player") as AppRole,
    };
  },
  staleTime: 60_000,
});
