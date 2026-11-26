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
        <div className={styles.welcome}>
          <div className={styles.welcomeHeading}>
            <p>
              {userName ? `Welcome back, ${userName}` : "Wedding dashboard"}
            </p>
            <span className={styles.membership}>
              {wedding.role === "ADMIN" ? "Admin" : "Manager"}
            </span>
          </div>
          <h1 id="dashboard-title">
            {wedding.brideName} <em>&amp;</em> {wedding.groomName}
          </h1>
          <dl className={styles.weddingFacts}>
            <div>
              <dt>
                <WorkspaceIcon name="events" /> Wedding date &amp; time
              </dt>
              <dd>
                <time dateTime={wedding.weddingDate}>{date}</time>
                <span>
                  {wedding.weddingTime ? (
                    <time dateTime={wedding.weddingTime}>{time}</time>
                  ) : (
                    time
                  )}
                </span>
              </dd>
            </div>
            <div>
              <dt>
                <WorkspaceIcon name="location" /> Venue
              </dt>
              <dd>{wedding.location.formattedAddress}</dd>
            </div>
          </dl>
        </div>
        <div className={styles.countdownCard}>
          <span className={styles.countdownIcon}>
            <WorkspaceIcon name="hourglass" />
          </span>
          <h2>Wedding countdown</h2>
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
        </div>
      </section>

      <div className={styles.contentGrid}>
        <section
          className={`${styles.panel} ${styles.celebrationsPanel}`}
          aria-labelledby="upcoming-title"
        >
          <div className={styles.panelHeading}>
            <WorkspaceIcon name="celebration" />
            <h2 id="upcoming-title">Upcoming celebrations</h2>
            <a className={styles.eventsLink} href="/app/events">
              View all events <WorkspaceIcon name="arrow" />
            </a>
          </div>
          <UpcomingEvents events={upcomingEvents} />
        </section>
        <section
          className={`${styles.panel} ${styles.detailsPanel}`}
          aria-labelledby="wedding-details-title"
        >
          <div className={styles.panelHeading}>
            <span className={styles.detailsEmblem}>
              <WorkspaceIcon name="heart" />
            </span>
            <h2 id="wedding-details-title">Wedding details</h2>
          </div>
          <div className={styles.detailsDecoration} aria-hidden="true">
            <span className="brand-rings" />
          </div>
          <div className={styles.weddingStory}>
            {wedding.title && wedding.title.trim() !== couple && (
              <p className={styles.weddingTitle}>{wedding.title}</p>
            )}
            <p
              className={
                wedding.description ? styles.storyText : styles.storyEmpty
              }
            >
              {wedding.description || "No celebration description added yet."}
            </p>
          </div>
          {wedding.role === "ADMIN" && (
            <div className={styles.detailActions}>
              <a className={styles.weddingAction} href="/app/wedding/edit">
                <span className={styles.weddingActionIcon}>
                  <WorkspaceIcon name="edit" />
                </span>
                <span>Edit wedding</span>
              </a>
              {wedding.isCreator && (
                <div className={styles.deleteAction}>
                  <DeleteWeddingButton weddingId={wedding.id} />
                </div>
              )}
            </div>
          )}
        </section>
      </div>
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
            <h2 id="guest-summary-title">Guest overview</h2>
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
        {expenseSummary && <ExpenseTotals summary={expenseSummary} dashboard />}
      </div>
    </>
  );
}
