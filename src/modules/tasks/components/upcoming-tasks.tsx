import type { TaskDetails } from "../contracts";
import { formatTaskDate, taskIsOverdue } from "../dates";
import styles from "./tasks.module.css";

export function UpcomingTasks({
  tasks,
  timeZone,
}: {
  tasks: TaskDetails[];
  timeZone: string;
}) {
  return (
    <>
      {tasks.length ? (
        <ul className={styles.upcoming}>
          {tasks.map((task) => (
            <li key={task.id}>
              <a href={`/app/tasks/${task.id}/edit`}>{task.title}</a>
              {task.dueDate && (
                <p>
                  <span
                    className={
                      taskIsOverdue(task, timeZone) ? styles.overdue : undefined
                    }
                  >
                    {taskIsOverdue(task, timeZone) ? "Overdue · " : "Due "}
                    {formatTaskDate(task.dueDate, timeZone)}
                  </span>
                  {task.event
                    ? ` · ${task.event.name}${task.event.archivedAt ? " (archived)" : ""}`
                    : ""}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.hint}>
          No upcoming deadlines. Add a due date to a task to see it here.
        </p>
      )}
      <div className={styles.dashboardActions}>
        <a href="/app/tasks">View all tasks →</a>
        <a href="/app/tasks/new">+ Add task</a>
      </div>
    </>
  );
}
