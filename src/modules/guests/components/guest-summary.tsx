import type { GuestSummary } from "../contracts";
import styles from "./guests.module.css";

export function GuestTotals({
  groups,
  capacity,
  confirmed,
  showConfirmed = false,
}: GuestSummary & { showConfirmed?: boolean }) {
  return (
    <dl
      className={
        showConfirmed
          ? `${styles.totals} ${styles.dashboardTotals}`
          : styles.totals
      }
    >
      <div>
        <dt>Guest groups</dt>
        <dd>{groups.toLocaleString("en-IN")}</dd>
      </div>
      <div>
        <dt>Total guest capacity</dt>
        <dd>
          {capacity.toLocaleString("en-IN")}
          <span>Sum of all group party limits</span>
        </dd>
      </div>
      {showConfirmed && (
        <div>
          <dt>Confirmed guests</dt>
          <dd>{confirmed.toLocaleString("en-IN")}</dd>
        </div>
      )}
    </dl>
  );
}
