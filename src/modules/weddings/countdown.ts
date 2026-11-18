export function getWeddingDaysRemaining(
  weddingDate: string,
  timeZone: string,
  now = new Date(),
) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) =>
    parts.find((value) => value.type === type)?.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  // Compare calendar days, so daylight-saving changes cannot add or remove a day.
  return Math.round(
    (Date.parse(`${weddingDate}T00:00:00Z`) -
      Date.parse(`${today}T00:00:00Z`)) /
      86_400_000,
  );
}
