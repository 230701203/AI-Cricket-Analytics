import { redirect } from "@tanstack/react-router";
import { getSessionUser } from "@/models/authRepository";

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw redirect({ to: "/auth" });
  return { user };
}

export async function redirectIfSignedIn() {
  if (await getSessionUser()) throw redirect({ to: "/dashboard" });
}
