/** Nested chip bottom: align with the compact footer bar, never below the floating rest position. */
export function historyChipBottom(
  viewportHeight: number,
  barTop: number,
  barHeight: number,
  chipHeight: number,
  floatBottom: number,
): number {
  const nested = viewportHeight - (barTop + barHeight / 2) - chipHeight / 2;
  return Math.max(floatBottom, nested);
}
