/** Allocate a page across two already-sorted groups without loading the full catalogue. */
export function availabilityPage(available: number, skip: number, limit: number) {
  const availableTake = Math.min(limit, Math.max(0, available - skip));
  return { availableTake, unavailableSkip: Math.max(0, skip - available), unavailableTake: limit - availableTake };
}
