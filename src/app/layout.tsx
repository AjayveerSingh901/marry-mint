import type { Metadata } from "next";
import { env } from "@/server/config/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: "marry-mint | Every moment, together",
  description:
    "A shared place for your people, your plans, and every wedding celebration in between.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
