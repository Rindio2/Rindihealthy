const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh";

function getVietnamDateParts(now: number | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VIETNAM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

export function getVietnamDateAfterDays(days: number, now: number | Date = Date.now()) {
  const { year, month, day } = getVietnamDateParts(now);
  const target = new Date(Date.UTC(year, month - 1, day + days));
  return [
    target.getUTCFullYear(),
    String(target.getUTCMonth() + 1).padStart(2, "0"),
    String(target.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export function ensureFutureDeliveryDate(value: string | undefined, leadDays = 2) {
  const minimum = getVietnamDateAfterDays(leadDays);
  return value && value >= minimum ? value : minimum;
}
