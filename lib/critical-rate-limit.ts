// High-cost operations must not proceed when quota enforcement is unavailable.
export type LimitDecision = { allowed: boolean; remaining: number; resetAt: number; unavailable?: boolean };
type Limiter = { limit(key: string): Promise<{ success: boolean; remaining: number; reset: number; reason?: string }> };

export async function enforceCriticalLimit(limiter: Limiter | null, key: string, production: boolean): Promise<LimitDecision> {
  const unavailable = { allowed: false, remaining: 0, resetAt: 0, unavailable: true };
  if (!limiter) return production ? unavailable : { allowed: true, remaining: 999999, resetAt: 0 };
  try {
    const result = await limiter.limit(key);
    if (result.reason === "timeout") return unavailable;
    return { allowed: result.success, remaining: result.remaining, resetAt: result.reset };
  } catch {
    return unavailable;
  }
}
