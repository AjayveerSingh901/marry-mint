import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, SESSION_COOKIE } from "@/modules/auth/server/session";
import { AuthShell } from "@/modules/auth/components/auth-shell";
import { SigninForm } from "@/modules/auth/components/signin-form";

export const metadata: Metadata = {
  title: "Sign in | Marry Mint",
  description: "Sign in to continue planning your celebrations together.",
};

export default async function LoginPage() {
  const user = await getSessionUser(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (user) redirect("/app");
  return (
    <AuthShell contentId="login-content" skipLabel="Skip to sign in">
      <SigninForm />
    </AuthShell>
  );
}
