import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, SESSION_COOKIE } from "@/modules/auth/server/session";
import { AuthShell } from "@/modules/auth/components/auth-shell";
import { SignupForm } from "@/modules/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create your account | Marry Mint",
  description: "Bring your wedding plans together with Marry Mint.",
};

export default async function SignupPage() {
  const user = await getSessionUser(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (user) redirect("/app");
  return (
    <AuthShell contentId="signup-content" skipLabel="Skip to signup">
      <SignupForm />
    </AuthShell>
  );
}
