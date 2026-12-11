const MUSCLES: Record<string, string> = {
  abdominals: "abdominales",
  abductors: "abductores",
  adductors: "aductores",
  biceps: "bíceps",
  calves: "pantorrillas",
  chest: "pecho",
  forearms: "antebrazos",
  glutes: "glúteos",
  hamstrings: "isquiotibiales",
  lats: "dorsales",
  "lower back": "espalda baja",
  "middle back": "espalda media",
  neck: "cuello",
  quadriceps: "cuádriceps",
  shoulders: "hombros",
  traps: "trapecios",
  triceps: "tríceps",
};

export const muscleEs = (m: string) => MUSCLES[m.toLowerCase()] ?? m;

// Values stay in English because they match the exercise catalog.
export const EQUIPMENT: [string, string][] = [
  ["body only", "Peso corporal"],
  ["dumbbell", "Mancuernas"],
  ["barbell", "Barra"],
  ["cable", "Poleas"],
  ["machine", "Máquinas"],
  ["kettlebells", "Pesas rusas"],
  ["bands", "Bandas"],
];

export const GOALS: [string, string][] = [
  ["build_muscle", "Ganar músculo"],
  ["lose_fat", "Perder grasa"],
  ["strength", "Ganar fuerza"],
  ["general_fitness", "Estar en forma"],
];

export const LEVELS: [string, string][] = [
  ["beginner", "Principiante"],
  ["intermediate", "Intermedio"],
  ["advanced", "Avanzado"],
];

// Free photos from Unsplash (https://unsplash.com/license).
const u = (id: string, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export const PHOTOS = {
  hero: u("photo-1534438327276-14e5300c3a48", 1000),
  plan: u("photo-1571019613454-1cb2f99b2d8b", 600),
  overload: u("photo-1517836357463-d25dfeac3438", 600),
  guide: u("photo-1581009146145-b5ef050c2e1e", 600),
  banner: u("photo-1583454110551-21f2fa2afe61", 900),
};
