import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/modules/auth/components/forgot-password-form";
import { RecoveryShell } from "@/modules/auth/components/recovery-shell";

export const metadata: Metadata = {
  title: "Forgot password | Marry Mint",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <RecoveryShell>
      <ForgotPasswordForm />
    </RecoveryShell>
  );
}
