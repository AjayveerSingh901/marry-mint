export function taskLocalDate(timestamp: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const get = (key: string) => parts.find((part) => part.type === key)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Resolve the wedding's local midnight without depending on the browser/host zone.
export function taskDueInstant(date: string, timeZone: string) {
  if (!date) return null;
  const target = Date.parse(`${date}T00:00:00Z`);
  let instant = target;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  for (let i = 0; i < 4; i++) {
    const parts = formatter.formatToParts(new Date(instant));
    const get = (key: string) => parts.find((part) => part.type === key)?.value;
    const local = Date.parse(
      `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}Z`,
    );
    const difference = target - local;
    if (!difference) return new Date(instant).toISOString();
    instant += difference;
  }
  throw new Error("This local date is unavailable. Choose another date.");
}
export function formatTaskDate(timestamp: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}
export function taskIsOverdue(
  task: { status: string; dueDate: string | null },
  timeZone: string,
  now = new Date(),
) {
  return (
    task.status !== "COMPLETED" &&
    !!task.dueDate &&
    taskLocalDate(task.dueDate, timeZone) <
      taskLocalDate(now.toISOString(), timeZone)
  );
}
