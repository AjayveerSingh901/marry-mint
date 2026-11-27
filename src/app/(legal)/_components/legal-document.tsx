import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { legalLinks } from "@/components/legal-links";
import styles from "./legal-document.module.css";

export type LegalSection = {
  id: string;
  title: string;
  content: ReactNode;
};

export function LegalDocument({
  document,
  description,
  sections,
}: {
  document: keyof typeof legalLinks;
  description: string;
  sections: LegalSection[];
}) {
  const related = legalLinks[document === "terms" ? "privacy" : "terms"];

  return (
    <div className={styles.page}>
      <a className="skip-link" href="#legal-content">
        Skip to document
      </a>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Brand />
          <a className={styles.back} href="/">
            <span aria-hidden="true">← </span>Back to home
          </a>
        </div>
      </header>
      <main id="legal-content" className={styles.container} tabIndex={-1}>
        <header className={styles.intro}>
          <h1>{legalLinks[document].label}</h1>
          <p>{description}</p>
          <p className={styles.updated}>
            Last updated <time dateTime="2026-11-27">27 November 2026</time>
          </p>
        </header>
        <div className={styles.columns}>
          <nav className={styles.contents} aria-label="Table of contents">
            <p>Table of contents</p>
            <ul>
              {sections.map(({ id, title }) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <article className={styles.article}>
            {sections.map(({ id, title, content }) => (
              <section key={id} id={id} aria-labelledby={`${id}-heading`}>
                <h2 id={`${id}-heading`}>{title}</h2>
                {content}
              </section>
            ))}
          </article>
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.bar}>
          <p>© {new Date().getFullYear()} Marry Mint</p>
          <a href={related.href}>{related.label}</a>
        </div>
      </footer>
    </div>
  );
}
