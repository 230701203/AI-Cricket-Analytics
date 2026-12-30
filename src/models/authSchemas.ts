import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters for the password"),
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  organization: z.string().trim().max(120),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export const newPasswordSchema = z.string().min(8, "Use at least 8 characters for the password");

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  organization: z.string().trim().max(120),
});

export type ProfileInput = z.infer<typeof profileSchema>;
