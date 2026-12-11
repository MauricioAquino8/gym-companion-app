const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main";

export type CatalogExercise = {
  id: string;
  name: string;
  level: string;
  equipment: string | null;
  category: string;
  primaryMuscles: string[];
  images: string[];
};

export type PlanExercise = {
  exercise_id: string;
  name: string;
  image_url: string | null;
  primary_muscles: string[];
  sets: number;
  reps: number;
  rest_sec: number;
  start_weight_kg: number;
};

export type PlanDay = {
  title: string;
  focus_muscles: string[];
  exercises: PlanExercise[];
};

export type Plan = { days: PlanDay[] };

export type Profile = {
  age: number;
  height_cm: number;
  weight_kg: number;
  goal: string;
  experience: string;
  days_per_week: number;
  minutes_per_day: number;
  equipment: string[];
};

export async function getCatalog(): Promise<CatalogExercise[]> {
  const res = await fetch(`${BASE}/dist/exercises.json`, {
    next: { revalidate: 86400 },
  });
  if (!res.ok) throw new Error(`Exercise catalog fetch failed: ${res.status}`);
  return res.json();
}

export function imageUrl(ex: Pick<CatalogExercise, "images">): string | null {
  return ex.images?.[0] ? `${BASE}/exercises/${ex.images[0]}` : null;
}

const LEVELS = ["beginner", "intermediate", "expert"];

/** Filter by equipment/level and take a balanced sample across muscle groups. */
export function pickCandidates(
  catalog: CatalogExercise[],
  profile: Profile,
  limit = 80,
): CatalogExercise[] {
  const allowed = new Set(profile.equipment.map((e) => e.toLowerCase()));
  allowed.add("body only");
  const maxLevel = LEVELS.indexOf(
    profile.experience === "advanced" ? "expert" : profile.experience,
  );
  const cats =
    profile.goal === "lose_fat" ? ["strength", "cardio"] : ["strength"];

  const pool = catalog.filter(
    (e) =>
      cats.includes(e.category) &&
      e.primaryMuscles?.length > 0 &&
      LEVELS.indexOf(e.level) <= (maxLevel < 0 ? 2 : maxLevel) &&
      (e.equipment === null || allowed.has(e.equipment.toLowerCase())),
  );

  const byMuscle = new Map<string, CatalogExercise[]>();
  for (const e of pool) {
    const m = e.primaryMuscles[0];
    byMuscle.set(m, [...(byMuscle.get(m) ?? []), e]);
  }
  const perMuscle = Math.max(3, Math.ceil(limit / Math.max(byMuscle.size, 1)));
  return [...byMuscle.values()].flatMap((list) => list.slice(0, perMuscle));
}
