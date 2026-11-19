import type { TaskFilters, TaskPage } from "../contracts";
import { formatTaskDate, taskIsOverdue } from "../dates";
import { TaskStatusToggle } from "./task-status-toggle";
import styles from "./tasks.module.css";

export function TaskList({
  tasks,
  counts,
  pagination,
  filters,
  timeZone,
}: TaskPage & { filters: TaskFilters; timeZone: string }) {
  const pageLink = (page: number) =>
    `/app/tasks?${new URLSearchParams({ ...(filters.status ? { status: filters.status } : {}), page: String(page), limit: String(filters.limit) })}`;
  return (
    <div className={styles.overview}>
      <header className={styles.heading}>
        <div>
          <div className={styles.eyebrow}>Your wedding checklist</div>
          <h1>Wedding tasks</h1>
          <p>One shared list for every little preparation.</p>
        </div>
        <a className="button button-primary" href="/app/tasks/new">
          + Add task
        </a>
      </header>
      <nav className={styles.filters} aria-label="Task status filters">
        {[
          { label: "All", status: undefined, count: counts.all },
          { label: "To do", status: "TODO", count: counts.todo },
          { label: "Completed", status: "COMPLETED", count: counts.completed },
        ].map((filter) => (
          <a
            key={filter.label}
            href={
              filter.status
                ? `/app/tasks?status=${filter.status}`
                : "/app/tasks"
            }
            aria-current={filters.status === filter.status ? "page" : undefined}
          >
            {filter.label} <span>({filter.count})</span>
          </a>
        ))}
      </nav>
      {tasks.length ? (
        <ul className={styles.list}>
          {tasks.map((task) => (
            <li
              className={styles.card}
              key={task.id}
              data-completed={task.status === "COMPLETED"}
            >
              <TaskStatusToggle task={task} />
              <div className={styles.information}>
                <h2>
                  <a href={`/app/tasks/${task.id}/edit`}>{task.title}</a>
                </h2>
                <div className={styles.metadata}>
                  <span
                    className={`${styles.tag} ${!task.eventId ? styles.general : ""}`}
                  >
                    {task.event?.name ??
                      (task.eventId
                        ? "Unavailable event"
                        : "General wedding task")}
                    {task.event?.archivedAt ? " (archived)" : ""}
                  </span>
                  {task.dueDate && (
                    <span
                      className={
                        taskIsOverdue(task, timeZone)
                          ? styles.overdue
                          : undefined
                      }
                    >
                      {taskIsOverdue(task, timeZone) ? "Overdue · " : "Due "}
                      <time dateTime={task.dueDate}>
                        {formatTaskDate(task.dueDate, timeZone)}
                      </time>
                    </span>
                  )}
                  {task.completedAt && (
                    <span>
                      Completed{" "}
                      <time dateTime={task.completedAt}>
                        {formatTaskDate(task.completedAt, timeZone)}
                      </time>
                    </span>
                  )}
                </div>
              </div>
              <span className={styles.status}>
                {task.status === "COMPLETED" ? "COMPLETED" : "TO DO"}
              </span>
              <a
                className={styles.edit}
                href={`/app/tasks/${task.id}/edit`}
                aria-label={`Edit ${task.title}`}
              >
                Edit
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <h2>
            {counts.all === 0
              ? "Every celebration begins with a little preparation."
              : "No tasks in this view."}
          </h2>
          <p>
            {counts.all === 0
              ? "Add your first task and start planning together."
              : "Choose another filter or add a new wedding task."}
          </p>
          <a
            className="button button-primary"
            href={counts.all === 0 ? "/app/tasks/new" : "/app/tasks"}
          >
            {counts.all === 0 ? "Add your first task" : "View all tasks"}
          </a>
        </section>
      )}
      {pagination.totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Task pages">
          {pagination.page > 1 && (
            <a href={pageLink(pagination.page - 1)}>← Previous</a>
          )}
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {pagination.page < pagination.totalPages && (
            <a href={pageLink(pagination.page + 1)}>Next →</a>
          )}
        </nav>
      )}
    </div>
  );
}
