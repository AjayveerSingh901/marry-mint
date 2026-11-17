import { HomepageHeader } from "./_components/homepage-header";
import {
  ClosingSection,
  FaqSection,
  FeaturesSection,
  GuestSection,
  HeroSection,
  HomepageFooter,
  StoriesSection,
  WorkflowSection,
} from "./_components/homepage-sections";

export default async function Home() {
  const user = await getSessionUser(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  const signedIn = Boolean(user);
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <HomepageHeader signedIn={signedIn} />
      <main id="main-content">
        <HeroSection signedIn={signedIn} />
        <StoriesSection />
        <WorkflowSection />
        <GuestSection />
        <FeaturesSection />
        <FaqSection />
        <ClosingSection signedIn={signedIn} />
      </main>
      <HomepageFooter />
    </>
  );
}
import { cookies } from "next/headers";
import { getSessionUser, SESSION_COOKIE } from "@/modules/auth/server/session";
