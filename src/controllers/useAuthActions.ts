import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import {
  createAccount,
  signInAsGuest,
  signInWithPassword,
  signOutUser,
} from "@/models/authRepository";
import { signInSchema, signUpSchema, type SignUpInput } from "@/models/authSchemas";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export function useAuthActions() {
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signIn(email: string, password: string): Promise<boolean> {
    const input = signInSchema.safeParse({ email, password });
    if (!input.success) {
      toast.error(input.error.issues[0]?.message);
      return false;
    }
    setLoading(true);
    try {
      await signInWithPassword(input.data);
      toast.success("Welcome back");
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function signUp(values: SignUpInput): Promise<boolean> {
    const input = signUpSchema.safeParse(values);
    if (!input.success) {
      toast.error(input.error.issues[0]?.message);
      return false;
    }
    setLoading(true);
    try {
      const signedIn = await createAccount(input.data);
      toast.success(signedIn ? "Account created" : "Check your email to confirm your account");
      return signedIn;
    } catch (e) {
      toast.error(message(e));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function enterAsGuest(): Promise<boolean> {
    setLoading(true);
    try {
      queryClient.clear();
      await signInAsGuest();
      return true;
    } catch (e) {
      toast.error(
        /anonymous/i.test(message(e)) ? "Guest access is not switched on yet." : message(e),
      );
      return false;
    } finally {
      setLoading(false);
    }
  }

  /** `next` is where on the sign-in page to land, for example "signup". */
  async function signOut(next?: "signup") {
    try {
      await queryClient.cancelQueries();
      await signOutUser();
      queryClient.clear();
      // Kept outside the URL: the sign-in guard's own redirect can replace the address.
      if (next) sessionStorage.setItem("auth-tab", next);
      await navigate({ to: "/auth", replace: true });
    } catch (e) {
      toast.error(message(e));
    }
  }

  return { loading, signIn, signUp, enterAsGuest, signOut };
}
