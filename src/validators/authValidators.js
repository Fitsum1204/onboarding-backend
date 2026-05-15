import { z } from "../middleware/validateRequest.js";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/,
    "Password must include uppercase, lowercase, number, and symbol"
  );

const emailSchema = z.string().trim().email("Invalid email address").transform((email) => email.toLowerCase());
const totpSchema = z.string().trim().regex(/^\d{6}$/, "Token must be a 6-digit code");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const googleLoginSchema = z
  .object({
    idToken: z.string().trim().min(1).optional(),
    accessToken: z.string().trim().min(1).optional(),
  })
  .refine((data) => data.idToken || data.accessToken, {
    message: "idToken or accessToken is required",
    path: ["idToken"],
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  code: totpSchema,
  newPassword: passwordSchema,
});

export const twoFaTokenSchema = z.object({
  token: totpSchema,
});

export const loginTwoFaSchema = z.object({
  userId: z.string().trim().uuid("Invalid userId"),
  token: totpSchema,
});
