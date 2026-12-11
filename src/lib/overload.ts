type LastLog = { reps: number | null; weight_kg: number | null } | null;

/**
 * Progressive overload: reuse the last logged weight, and add 2.5 kg
 * when the target reps were hit. With no history, use the plan's hint.
 */
export function suggestWeight(
  last: LastLog,
  targetReps: number,
  hintKg: number,
): number {
  if (!last || last.weight_kg == null) return hintKg;
  const hit = (last.reps ?? 0) >= targetReps;
  return hit && last.weight_kg > 0 ? last.weight_kg + 2.5 : last.weight_kg;
}
