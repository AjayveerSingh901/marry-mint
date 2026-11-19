"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskDetails } from "../contracts";
import styles from "./tasks.module.css";

export function TaskStatusToggle({
  task,
}: {
  task: Pick<TaskDetails, "id" | "title" | "status" | "version">;
}) {
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  useEffect(() => setReady(true), []);
  async function toggle() {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: task.status === "COMPLETED" ? "TODO" : "COMPLETED",
          expectedVersion: task.version,
        }),
      });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setMessage(
        response.status === 409
          ? "This task changed. Reload before trying again."
          : response.status === 401
            ? "Your session expired. Sign in again."
            : "Unable to update. Reload the list and try again.",
      );
    } catch {
      setMessage(
        "Check your connection, then reload to confirm this task’s status.",
      );
    }
    pending.current = false;
    setSaving(false);
  }
  return (
    <div className={styles.toggleWrap}>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={task.status === "COMPLETED"}
          disabled={!ready || saving}
          onChange={toggle}
          aria-label={
            task.status === "COMPLETED"
              ? `Reopen ${task.title}`
              : `Complete ${task.title}`
          }
        />
      </label>
      <p role="status" className={styles.error}>
        {message}
      </p>
    </div>
  );
}
