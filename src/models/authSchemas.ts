import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

const text = z.string().trim().max(40);

/** What we ask about a person, beyond their name. */
const detailsShape = {
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  organization: z.string().trim().max(120),
  role: z.enum(["coach", "player"], { message: "Choose coach or player" }),
  dateOfBirth: z
    .string()
    .min(1, "Enter your date of birth")
    .refine(
      (d) => d > "1900-01-01" && d <= new Date().toISOString().slice(0, 10),
      "Check your date of birth",
    ),
  city: z.string().trim().min(2, "Enter your city").max(80),
  experienceYears: z
    .string()
    .regex(/^([0-6]?\d|70)?$/, "Years of experience should be between 0 and 70"),
  level: text.min(1, "Choose your level"),
  playingRole: text,
  battingStyle: text,
  bowlingStyle: text,
  ageGroup: text,
};

const playerNeedsRole = {
  check: (v: { role: string; playingRole: string }) => v.role !== "player" || v.playingRole !== "",
  error: { message: "Choose your playing role", path: ["playingRole"] },
};

export const profileSchema = z
  .object(detailsShape)
  .refine(playerNeedsRole.check, playerNeedsRole.error);

export const signUpSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Use at least 8 characters for the password"),
    ...detailsShape,
  })
  .refine(playerNeedsRole.check, playerNeedsRole.error);

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;

export const newPasswordSchema = z.string().min(8, "Use at least 8 characters for the password");

export type ProfileInput = z.infer<typeof profileSchema>;

/** The form's starting values; `role` is empty until chosen. */
export type Details = Omit<ProfileInput, "role"> & { role: "" | ProfileInput["role"] };

export const EMPTY_DETAILS: Details = {
  fullName: "",
  organization: "",
  role: "",
  dateOfBirth: "",
  city: "",
  experienceYears: "",
  level: "",
  playingRole: "",
  battingStyle: "",
  bowlingStyle: "",
  ageGroup: "",
};
