import type { Metadata } from "next";
import { RecoveryShell } from "@/modules/auth/components/recovery-shell";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password | Marry Mint",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <RecoveryShell>
      <ResetPasswordForm />
    </RecoveryShell>
  );
}
