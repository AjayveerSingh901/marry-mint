import { z } from "zod";

export const signupSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Please enter your full name.")
    .max(120, "Use 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Use 254 characters or fewer."),
  password: z
    .string()
    .refine(
      (value) => Array.from(value).length >= 15,
      "Use at least 15 characters. Spaces are welcome.",
    )
    .refine(
      (value) => Array.from(value).length <= 128,
      "Use 128 characters or fewer.",
    ),
});

export type SignupInput = z.infer<typeof signupSchema>;

export const signinSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Use 254 characters or fewer."),
  password: z
    .string()
    .min(1, "Please enter your password.")
    .max(1024, "The password is too long."),
});

export const authErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    details: z
      .object({
        name: z.string().optional(),
        email: z.string().optional(),
        password: z.string().optional(),
      })
      .optional(),
  }),
});
