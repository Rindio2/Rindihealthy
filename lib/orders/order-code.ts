export function createOrderCode(now = new Date(), randomValue = Math.random()) {
  const date = now.toISOString().slice(2, 10).replaceAll("-", "");
  const suffix = Math.floor(randomValue * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `GS${date}-${suffix}`;
}
