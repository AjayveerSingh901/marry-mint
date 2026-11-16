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

export default function Home() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <HomepageHeader />
      <main id="main-content">
        <HeroSection />
        <StoriesSection />
        <WorkflowSection />
        <GuestSection />
        <FeaturesSection />
        <FaqSection />
        <ClosingSection />
      </main>
      <HomepageFooter />
    </>
  );
}
