import Image from "next/image";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { legalEmail, legalLinks } from "@/components/legal-links";
import {
  faqs,
  features,
  homepageWhatsAppUrl,
  instagramHandle,
  navigation,
  photoStories,
  workflows,
} from "./homepage-content";
import { GuestPreview, WeddingPreview } from "./wedding-preview";

export function HeroSection({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <div className="page-container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">
            <span className="status-dot" /> A wedding takes a family
          </p>
          <h1 id="hero-title">
            Your wedding.
            <br />
            <em>One shared plan.</em>
          </h1>
          <p className="hero-description">
            Marry Mint helps couples and families plan an Indian wedding
            together. Organise every event, share the work, and keep track of
            guests and RSVPs.
          </p>
          <div className="hero-actions">
            <Link
              href={signedIn ? "/app" : "/signup"}
              className="button button-primary"
            >
              {signedIn ? "Open workspace" : "Start planning"}{" "}
              <span aria-hidden="true">↗</span>
            </Link>
            <a className="text-link" href="#workflows">
              See how it works <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="hero-benefits">
            <div>
              <strong>Every event</strong>
              <span>From Mehendi to the last dance</span>
            </div>
            <div>
              <strong>Your people</strong>
              <span>A little more together</span>
            </div>
            <div>
              <strong>One plan</strong>
              <span>Room for all the details</span>
            </div>
          </div>
        </div>
        <WeddingPreview />
      </div>
    </section>
  );
}

export function StoriesSection() {
  return (
    <section
      className="section-space stories-section"
      aria-labelledby="stories-title"
    >
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">For the moments that matter</p>
          <h2 id="stories-title">More joy. A little less juggling.</h2>
          <p>
            Behind every beautiful celebration is a family bringing it all
            together. Give your plans a home, and make more room for being
            there.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {photoStories.map((story) => (
            <article className="story-card" key={story.title}>
              <div className="story-image">
                <Image
                  src={story.image}
                  alt={story.alt}
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1280px) 33vw, 400px"
                />
                <span>{story.label}</span>
              </div>
              <div className="story-copy">
                <h3>{story.title}</h3>
                <p>{story.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkflowExamples() {
  return [
    <div className="workflow-example" key="event">
      <div className="example-heading">
        <span className="status-dot" /> New wedding event
      </div>
      <p className="preview-label">Event name</p>
      <div className="example-field">Sangeet & Musical Night</div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="preview-label">Venue</p>
          <div className="example-field">The Grand Hall</div>
        </div>
        <div>
          <p className="preview-label">Date</p>
          <div className="example-field">Dec 13, 2027</div>
        </div>
      </div>
      <p className="example-footer">
        One celebration, all the details <span aria-hidden="true">✓</span>
      </p>
    </div>,
    <div className="workflow-example" key="task">
      <div className="example-heading">
        <span className="status-dot" /> A task for the family
      </div>
      <div className="example-field task-example">
        Confirm sound & stage details with the Sangeet venue
      </div>
      <p className="task-assignee">
        <span className="avatar">R</span>
        <strong>Rohan</strong> · Sibling
      </p>
      <div className="example-footer">
        <span>Due December 10</span>
        <span className="status-pill">In progress</span>
      </div>
    </div>,
    <div className="workflow-example" key="guests">
      <div className="example-heading">
        <span className="status-dot" /> Invited celebrations
      </div>
      <div className="event-selection">
        <span>Mehendi & High Tea</span>
        <span role="img" aria-label="Not selected">
          ○
        </span>
      </div>
      <div className="event-selection selected">
        <span>Sangeet & Cocktail</span>
        <span role="img" aria-label="Selected">
          ✓
        </span>
      </div>
      <div className="event-selection selected">
        <span>Wedding & Reception</span>
        <span role="img" aria-label="Selected">
          ✓
        </span>
      </div>
      <p className="small-copy mt-4">A personal invitation for every guest.</p>
    </div>,
  ];
}

export function WorkflowSection() {
  const examples = WorkflowExamples();
  return (
    <section
      id="workflows"
      className="section-space"
      aria-labelledby="workflows-title"
    >
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">Designed around your family</p>
          <h2 id="workflows-title">
            For the way Indian weddings
            <br className="hidden md:block" /> actually come together.
          </h2>
          <p>
            Three simple ways to keep parents, siblings, and partners in the
            loop.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {workflows.map((workflow, index) => (
            <article className="workflow-card" key={workflow.label}>
              <p className="workflow-label">{workflow.label}</p>
              <h3>{workflow.title}</h3>
              <p>{workflow.description}</p>
              <div className="workflow-example-wrap">{examples[index]}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function GuestSection() {
  return (
    <section
      id="guest-experience"
      className="section-space guest-section"
      aria-labelledby="guest-title"
    >
      <div className="page-container">
        <div className="section-heading text-center mx-auto">
          <p className="eyebrow">An easier invitation</p>
          <h2 id="guest-title">
            Delightful for guests.
            <br />
            Effortless for organisers.
          </h2>
          <p>
            One personal link. Their invited events. A simple RSVP.
            <br className="hidden sm:block" /> Your guests can leave the
            passwords behind.
          </p>
        </div>
        <GuestPreview />
      </div>
    </section>
  );
}

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="section-space"
      aria-labelledby="features-title"
    >
      <div className="page-container">
        <div className="section-heading text-center mx-auto">
          <p className="eyebrow">A place for all the moving pieces</p>
          <h2 id="features-title">
            Less scattered.
            <br />
            More happily together.
          </h2>
          <p>
            Thoughtful tools for the plans, people, and memories that make your
            wedding yours.
          </p>
          <p className="feature-preview-note">
            A look at what we’re building for your wedding.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <span className="feature-symbol" aria-hidden="true">
                {feature.symbol}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <p className="feature-detail">{feature.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section
      id="faq"
      className="section-space faq-section"
      aria-labelledby="faq-title"
    >
      <div className="page-container">
        <div className="section-heading text-center mx-auto">
          <p className="eyebrow">A little clarity</p>
          <h2 id="faq-title">Common questions</h2>
        </div>
        <div className="faq-list">
          {faqs.map((faq, index) => (
            <details key={faq.question} open={index === 0}>
              <summary>
                {faq.question}
                <span aria-hidden="true" className="faq-chevron">
                  ⌄
                </span>
              </summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClosingSection({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section className="closing-section" aria-labelledby="closing-title">
      <div className="page-container">
        <p className="eyebrow">All the love. A little more organised.</p>
        <h2 id="closing-title">
          Bring your wedding
          <br />
          plans together.
        </h2>
        <p>
          For the big celebrations, the little details,
          <br className="hidden sm:block" /> and everyone helping you make them
          happen.
        </p>
        <div className="closing-actions">
          <Link
            href={signedIn ? "/app" : "/signup"}
            className="button button-light"
          >
            {signedIn ? "Open workspace" : "Start planning"}{" "}
            <span aria-hidden="true">↗</span>
          </Link>
          <a href="#guest-experience" className="button button-outline">
            Explore the invitation preview
          </a>
        </div>
      </div>
    </section>
  );
}

export function HomepageFooter() {
  return (
    <footer className="site-footer">
      <div className="page-container">
        <div className="footer-top">
          <Brand />
          <nav aria-label="Footer navigation">
            {navigation.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <nav className="footer-connect" aria-label="Contact and sharing">
          <a href={`mailto:${legalEmail}`}>
            <svg
              className="footer-connect-icon footer-connect-mail"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            <span>
              Contact us
              <small>{legalEmail}</small>
            </span>
          </a>
          <a
            href={`https://www.instagram.com/${instagramHandle}/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              className="footer-connect-icon footer-connect-instagram"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle
                cx="17.4"
                cy="6.7"
                r="1"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <span>
              Instagram
              <small>@{instagramHandle}</small>
            </span>
            <span aria-hidden="true">↗</span>
          </a>
          <a
            href={homepageWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              className="footer-connect-icon footer-connect-whatsapp"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 11.8a9 9 0 0 1-13.3 8L3 21l1.3-4.6A9 9 0 1 1 21 11.8Z" />
              <path
                fill="currentColor"
                stroke="none"
                d="M9.1 7c-.3 0-.7.1-.9.4-.5.5-.7 1.1-.7 1.7 0 2.3 3.1 5.9 5.9 6.8 1.1.4 2.2.3 2.9-.4.4-.4.6-1.1.5-1.5-.1-.2-1.4-.8-2-1.1-.3-.1-.5-.1-.6.1l-.7.8c-.1.1-.2.1-.4 0-1.2-.5-2.4-1.6-2.9-2.6-.1-.2-.1-.3.1-.5l.5-.6c.2-.2.2-.4.1-.6l-.8-1.9c-.1-.4-.4-.6-.7-.6Z"
              />
            </svg>
            <span>Share on WhatsApp</span>
            <span aria-hidden="true">↗</span>
          </a>
        </nav>
        <div className="footer-bottom">
          <p>Made for weddings. Built around family.</p>
          <nav className="footer-legal" aria-label="Legal">
            {Object.values(legalLinks).map(({ href, label }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <p>© {new Date().getFullYear()} Marry Mint</p>
        </div>
      </div>
    </footer>
  );
}
