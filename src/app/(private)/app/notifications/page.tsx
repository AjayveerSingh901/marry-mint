import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { getNotificationsView } from "@/modules/notifications/server/notifications.service";
import { formatTaskDate, taskLocalDate } from "@/modules/tasks/dates";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import styles from "./notifications.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Notifications | Marry Mint" };

export default async function NotificationsPage() {
  const { user, wedding, tasks, pendingGuestPhotos } =
    await getNotificationsView(
      (await cookies()).get(SESSION_COOKIE)?.value,
    ).catch(eventPageError);
  const allCaughtUp = tasks.length === 0 && !pendingGuestPhotos;

  return (
    <WorkspaceShell
      wedding={wedding}
      userName={user.name}
      activeSection="notifications"
    >
      <div className={styles.page}>
        <header>
          <h1>Needs attention</h1>
          <p>Items that need action from the wedding team.</p>
        </header>

        {allCaughtUp ? (
          <section
            className={`${styles.card} ${styles.empty}`}
            aria-labelledby="caught-up"
          >
            <span className={styles.emptyIcon}>
              <WorkspaceIcon name="tasks" />
            </span>
            <h2 id="caught-up">You’re all caught up</h2>
            <p>
              {pendingGuestPhotos === null
                ? "There are no overdue tasks."
                : "There are no overdue tasks or guest photos awaiting review."}
            </p>
            <div className={styles.actions}>
              <a className="button button-primary" href="/app/tasks">
                View all tasks
              </a>
              <a className={`button ${styles.secondary}`} href="/app">
                Go to Wedding Dashboard
              </a>
            </div>
          </section>
        ) : (
          <>
            {pendingGuestPhotos !== null && pendingGuestPhotos > 0 && (
              <section
                className={`${styles.card} ${styles.photoCard}`}
                aria-labelledby="photo-review"
              >
                <span className={styles.photoIcon}>
                  <WorkspaceIcon name="gallery" />
                </span>
                <div>
                  <h2 id="photo-review">
                    {pendingGuestPhotos} guest{" "}
                    {pendingGuestPhotos === 1 ? "photo" : "photos"} awaiting
                    review
                  </h2>
                  <p>
                    Review guest uploads before they appear in the shared
                    gallery.
                  </p>
                </div>
                <a
                  className="button button-primary"
                  href="/app/gallery?moderation=PENDING"
                >
                  Review photos <WorkspaceIcon name="arrow" />
                </a>
              </section>
            )}
            {tasks.length > 0 && (
              <section className={styles.card} aria-labelledby="overdue-tasks">
                <div className={styles.sectionHeading}>
                  <h2 id="overdue-tasks">Overdue tasks</h2>
                  <span className={styles.overdue}>{tasks.length} overdue</span>
                </div>
                <p>Incomplete tasks, oldest due date first.</p>
                <ul className={styles.tasks}>
                  {tasks.map((task) => (
                    <li key={task.id}>
                      <div className={styles.taskName}>
                        <span className={styles.taskIcon}>
                          <WorkspaceIcon name="tasks" />
                        </span>
                        <div>
                          <h3>{task.title}</h3>
                          {task.event && <p>{task.event.name}</p>}
                        </div>
                      </div>
                      {task.dueDate && (
                        <span className={`${styles.overdue} ${styles.due}`}>
                          Due{" "}
                          <time
                            dateTime={taskLocalDate(
                              task.dueDate,
                              wedding.timeZone,
                            )}
                          >
                            {formatTaskDate(task.dueDate, wedding.timeZone)}
                          </time>
                        </span>
                      )}
                      <a
                        className={`button ${styles.secondary}`}
                        href={`/app/tasks/${task.id}/edit`}
                        aria-label={`Open task: ${task.title}`}
                      >
                        Open task <WorkspaceIcon name="arrow" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
