import styles from "./signup.module.css";

const ceremonies = [
  {
    label: "01 • Sangeet",
    icon: "♪",
    title: "Nocturne Symphony",
    description: "Choreography, lighting cues & guest seating arcs",
  },
  {
    label: "02 • Mehendi",
    icon: "♧",
    title: "Marigold Courtyard",
    description: "Botanical scenting, bespoke lounge pavilions",
  },
  {
    label: "03 • Pheras",
    icon: "♡",
    title: "Sacred Mandap",
    description: "Vedic cadence & floral canopy timeline",
  },
];

export function SignupEditorial() {
  return (
    <aside
      className={styles.editorial}
      aria-label="Wedding planning inspiration"
    >
      <div>
        <div className={styles.editorialHeading}>
          <div className={styles.suiteBrand}>
            <span className={styles.flower} aria-hidden="true">
              ✿
            </span>
            <div>
              <h2>The Ceremonial Suite</h2>
              <p>Curated Milestone Canvas</p>
            </div>
          </div>
          <span className={styles.concierge}>
            <span aria-hidden="true">◇</span>Private Concierge
          </span>
        </div>
        <div className={styles.quotation}>
          <span className={styles.quoteMark} aria-hidden="true">
            “
          </span>
          <blockquote>
            Every celebration begins with tranquility — every ritual, guest, and
            aesthetic nuance brought into quiet harmony.
          </blockquote>
          <p>— Marry Mint Curatorial Guild • Udaipur &amp; London</p>
        </div>
        <div className={styles.ceremonies}>
          {ceremonies.map((ceremony) => (
            <article key={ceremony.title}>
              <div className={styles.ceremonyLabel}>
                <span>{ceremony.label}</span>
                <span aria-hidden="true">{ceremony.icon}</span>
              </div>
              <h3>{ceremony.title}</h3>
              <p>{ceremony.description}</p>
            </article>
          ))}
        </div>
      </div>
      <div className={styles.editorialFooter}>
        <span>
          <span className="status-dot" />
          Complimentary Co-Planner Invitation
        </span>
        <span>Editorial Planning Suite 2026</span>
      </div>
    </aside>
  );
}
