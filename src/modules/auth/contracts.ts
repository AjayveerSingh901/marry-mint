import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254, "Use 254 characters or fewer.");

export const newPasswordSchema = z
  .string()
  .refine(
    (value) => Array.from(value).length >= 15,
    "Use at least 15 characters. Spaces are welcome.",
  )
  .refine(
    (value) => Array.from(value).length <= 128,
    "Use 128 characters or fewer.",
  );

export const signupSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Please enter your full name.")
    .max(120, "Use 120 characters or fewer."),
  email: emailSchema,
  password: newPasswordSchema,
});

export type SignupInput = z.infer<typeof signupSchema>;

export const signinSchema = z.strictObject({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Please enter your password.")
    .max(1024, "The password is too long."),
});

export const forgotPasswordSchema = z.strictObject({ email: emailSchema });
export const passwordResetTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const resetPasswordSchema = z.strictObject({
  token: passwordResetTokenSchema,
  password: newPasswordSchema,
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
