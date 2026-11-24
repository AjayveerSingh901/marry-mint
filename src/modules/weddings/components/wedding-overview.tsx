import type { WeddingDetails } from "../contracts";
import { getWeddingDaysRemaining } from "../countdown";
import { DeleteWeddingButton } from "./delete-wedding-button";
import { WorkspaceIcon } from "./workspace-icon";
import styles from "./workspace.module.css";
import type { EventDetails } from "@/modules/events/contracts";
import { UpcomingEvents } from "@/modules/events/components/upcoming-events";
import type { TaskDetails } from "@/modules/tasks/contracts";
import { UpcomingTasks } from "@/modules/tasks/components/upcoming-tasks";
import { GuestTotals } from "@/modules/guests/components/guest-summary";
import type { GuestSummary } from "@/modules/guests/contracts";
import { ExpenseTotals } from "@/modules/expenses/components/expense-summary";
import type { ExpenseSummary } from "@/modules/expenses/contracts";

export function WeddingOverview({
  wedding,
  userName,
  upcomingEvents = [],
  upcomingTasks = [],
  guestSummary = { groups: 0, capacity: 0, confirmed: 0 },
  expenseSummary,
}: {
  wedding: WeddingDetails;
  userName?: string;
  upcomingEvents?: EventDetails[];
  upcomingTasks?: TaskDetails[];
  guestSummary?: GuestSummary;
  expenseSummary?: ExpenseSummary;
}) {
  const date = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${wedding.weddingDate}T00:00:00Z`));
  const time = wedding.weddingTime
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC",
      }).format(new Date(`2000-01-01T${wedding.weddingTime}:00Z`))
    : "To be decided";
  const days = getWeddingDaysRemaining(wedding.weddingDate, wedding.timeZone);
  const couple = `${wedding.brideName} & ${wedding.groomName}`;

  return (
    <>
      <section
        className={styles.introduction}
        aria-labelledby="dashboard-title"
      >
        <div>
          <h1 id="dashboard-title">
            Wedding <em>dashboard</em>
          </h1>
          <p>
            Welcome back{userName ? `, ${userName}` : ""}. Here is your wedding
            overview.
          </p>
        </div>
        <span className={styles.membership}>
          {wedding.role === "ADMIN" ? "Admin" : "Manager"}
        </span>
      </section>

      <div className={styles.summaryGrid}>
        <section className={styles.summaryCard} aria-labelledby="couple-label">
          <div className={styles.cardLabel}>
            <h2 id="couple-label">The couple</h2>
            <WorkspaceIcon name="heart" />
          </div>
          <p className={styles.summaryValue}>{couple}</p>
        </section>
        <section className={styles.summaryCard} aria-labelledby="date-label">
          <div className={styles.cardLabel}>
            <h2 id="date-label">Wedding date & time</h2>
            <WorkspaceIcon name="events" />
          </div>
          <p className={styles.dateValue}>
            <time dateTime={wedding.weddingDate}>{date}</time>
          </p>
          <p className={styles.timeValue}>
            {wedding.weddingTime ? (
              <time dateTime={wedding.weddingTime}>{time}</time>
            ) : (
              time
            )}
          </p>
        </section>
        <section
          className={styles.summaryCard}
          aria-labelledby="location-label"
        >
          <div className={styles.cardLabel}>
            <h2 id="location-label">Wedding location</h2>
            <WorkspaceIcon name="location" />
          </div>
          <p className={styles.summaryValue}>
            {wedding.location.formattedAddress}
          </p>
        </section>
        <section
          className={`${styles.summaryCard} ${styles.countdownCard}`}
          aria-labelledby="countdown-label"
        >
          <div className={styles.cardLabel}>
            <h2 id="countdown-label">Wedding countdown</h2>
            <WorkspaceIcon name="hourglass" />
          </div>
          {days === 0 ? (
            <p className={styles.countdownValue}>Today’s the day!</p>
          ) : (
            <p className={styles.countdownValue}>
              {Math.abs(days)}{" "}
              <span>
                {Math.abs(days) === 1 ? "day" : "days"}{" "}
                {days > 0 ? "to go" : "since your wedding"}
              </span>
            </p>
          )}
        </section>
      </div>

      <div className={styles.contentGrid}>
        <section
          className={styles.panel}
          aria-labelledby="wedding-details-title"
        >
          <div className={styles.panelHeading}>
            <WorkspaceIcon name="heart" />
            <h2 id="wedding-details-title">Wedding details</h2>
          </div>
          <dl className={styles.details}>
            <div className={styles.partner}>
              <dt>Bride</dt>
              <dd>{wedding.brideName}</dd>
            </div>
            <div className={styles.partner}>
              <dt>Groom</dt>
              <dd>{wedding.groomName}</dd>
            </div>
            {wedding.title && (
              <div>
                <dt>Wedding title</dt>
                <dd className={styles.weddingTitle}>{wedding.title}</dd>
              </div>
            )}
            {wedding.description && (
              <div>
                <dt>About your celebration</dt>
                <dd>{wedding.description}</dd>
              </div>
            )}
          </dl>
          {wedding.role === "ADMIN" && (
            <div className={styles.detailActions}>
              <a className="button button-primary" href="/app/wedding/edit">
                Edit wedding
              </a>
              {wedding.isCreator && (
                <DeleteWeddingButton weddingId={wedding.id} />
              )}
            </div>
          )}
        </section>
        <section className={styles.panel} aria-labelledby="upcoming-title">
          <div className={styles.panelHeading}>
            <WorkspaceIcon name="celebration" />
            <h2 id="upcoming-title">Upcoming celebrations</h2>
          </div>
          <UpcomingEvents events={upcomingEvents} />
          <div className={styles.panelFooter}>
            <a href="/app/events">
              Go to Events section <WorkspaceIcon name="arrow" />
            </a>
          </div>
        </section>
      </div>
      {expenseSummary && <ExpenseTotals summary={expenseSummary} dashboard />}
      <nav className={styles.quickLinks} aria-label="Planning sections">
        <a href="/app/tasks">
          <WorkspaceIcon name="tasks" />
          <span>Tasks</span>
          <WorkspaceIcon name="arrow" />
        </a>
        <a href="/app/events">
          <WorkspaceIcon name="events" />
          <span>Events</span>
          <WorkspaceIcon name="arrow" />
        </a>
        <a href="/app/guests">
          <WorkspaceIcon name="guests" />
          <span>Guests</span>
          <WorkspaceIcon name="arrow" />
        </a>
      </nav>
      <div className={styles.planningGrid}>
        <section
          className={`${styles.panel} ${styles.planningPanel}`}
          aria-labelledby="upcoming-tasks-title"
        >
          <div className={styles.panelHeading}>
            <WorkspaceIcon name="tasks" />
            <h2 id="upcoming-tasks-title">Upcoming tasks</h2>
          </div>
          <UpcomingTasks tasks={upcomingTasks} timeZone={wedding.timeZone} />
          <div className={styles.panelFooter}>
            <a href="/app/tasks">
              View all tasks <WorkspaceIcon name="arrow" />
            </a>
            <a href="/app/tasks/new">Add task</a>
          </div>
        </section>
        <section
          className={`${styles.panel} ${styles.planningPanel}`}
          aria-labelledby="guest-summary-title"
        >
          <div className={styles.panelHeading}>
            <WorkspaceIcon name="guests" />
            <h2 id="guest-summary-title">Guests</h2>
          </div>
          <GuestTotals {...guestSummary} showConfirmed />
          <div className={styles.panelFooter}>
            <a href="/app/guests">
              View guest list <WorkspaceIcon name="arrow" />
            </a>
            <a href="/app/guests/new">Add guest</a>
            <a href="/app/invitations-rsvp">Invitations &amp; RSVP</a>
          </div>
        </section>
      </div>
    </>
  );
}
