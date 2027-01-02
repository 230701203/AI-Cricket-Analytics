import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ZodError } from "zod";

import { sendPasswordReset, updatePassword, updateProfile } from "@/models/authRepository";
import { newPasswordSchema, profileSchema, type ProfileInput } from "@/models/authSchemas";
import { profileQuery, qk } from "@/models/data";

const onError = (e: Error) => toast.error(e.message);

export function useAccount() {
  const queryClient = useQueryClient();
  const profile = useQuery(profileQuery);

  const saveProfile = useMutation({
    mutationFn: async (values: ProfileInput) => {
      if (!profile.data) throw new Error("You are not signed in");
      await updateProfile(profile.data.id, profileSchema.parse(values));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.profile });
      toast.success("Profile saved");
    },
    onError: (e) =>
      toast.error(
        e instanceof ZodError
          ? (e.issues[0]?.message ?? "Check your details")
          : "Could not save. Try again.",
      ),
  });

  const changePassword = useMutation({
    mutationFn: async (password: string) => {
      const parsed = newPasswordSchema.safeParse(password);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
      await updatePassword(parsed.data);
    },
    onSuccess: () => toast.success("Password changed"),
    onError,
  });

  return { profile, saveProfile, changePassword };
}

export function usePasswordReset() {
  return useMutation({
    mutationFn: async (email: string) => {
      if (!email.includes("@")) throw new Error("Enter your email address first");
      await sendPasswordReset(email.trim());
    },
    onSuccess: () => toast.success("If that account exists, a reset link is on its way"),
    onError,
  });
}
