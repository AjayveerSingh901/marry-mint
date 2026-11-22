import { z } from "zod";
export const roles = ["ADMIN", "MANAGER"] as const;
export const roleLabels = { ADMIN: "Admin", MANAGER: "Manager" };
export const memberRoleInput = z.strictObject({ role: z.enum(roles) });
export const memberToken = z.string().regex(/^[a-zA-Z0-9_-]{43}$/);
export const teamId = z
  .string()
  .regex(/^[a-f0-9]{24}$/i)
  .toLowerCase();
export const inviteInput = z.strictObject({
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email("Enter a valid email address.")),
  role: z.enum(roles),
  expectedWeddingId: teamId,
});
export type TeamRole = (typeof roles)[number];
export type InviteState =
  | "READY"
  | "EXPIRED"
  | "REVOKED"
  | "USED"
  | "UNAVAILABLE"
  | "EMAIL_MISMATCH"
  | "OTHER_WEDDING"
  | "MEMBER";
export const invitationPath = (token: string) => `/join/${token}`;
export function invitationAuthPath(page: "/login" | "/signup", token: string) {
  return `${page}#member-invite=${token}`;
}
export function readInviteFragment(fragment: string) {
  const token = fragment.match(/^#member-invite=([a-zA-Z0-9_-]{43})$/)?.[1];
  return token ?? null;
}
