import crypto from "node:crypto";

export function createOrderCode(now = new Date(), randomValue?: number) {
  const date = now.toISOString().slice(2, 10).replaceAll("-", "");
  const randomInteger =
    randomValue === undefined
      ? crypto.randomInt(0, 36 ** 8)
      : Math.floor(Math.max(0, Math.min(0.999999999999, randomValue)) * 36 ** 8);
  const suffix = randomInteger
    .toString(36)
    .toUpperCase()
    .padStart(8, "0");
  return `GS${date}-${suffix}`;
}
