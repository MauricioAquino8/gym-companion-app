import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getCatalog,
  imageUrl,
  pickCandidates,
  type Plan,
  type Profile,
} from "@/lib/exercises";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

const schema = {
  name: "weekly_plan",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["days"],
    properties: {
      days: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["title", "focus_muscles", "exercises"],
          properties: {
            title: { type: "string" },
            focus_muscles: { type: "array", items: { type: "string" } },
            exercises: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: [
                  "exercise_id",
                  "name_es",
                  "sets",
                  "reps",
                  "rest_sec",
                  "start_weight_kg",
                ],
                properties: {
                  exercise_id: { type: "string" },
                  name_es: { type: "string" },
                  sets: { type: "integer" },
                  reps: { type: "integer" },
                  rest_sec: { type: "integer" },
                  start_weight_kg: { type: "number" },
                },
              },
            },
          },
        },
      },
    },
  },
};

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });

  const profile = (await req.json()) as Profile;
  if (!profile?.days_per_week || !profile?.minutes_per_day) {
    return NextResponse.json({ error: "Perfil inválido" }, { status: 400 });
  }

  const catalog = await getCatalog();
  const candidates = pickCandidates(catalog, profile);
  const byId = new Map(candidates.map((c) => [c.id, c]));

  const list = candidates
    .map((c) => `${c.id}|${c.name}|${c.primaryMuscles[0]}`)
    .join("\n");

  const userMsg =
    `Profile: age ${profile.age}, ${profile.height_cm}cm, ${profile.weight_kg}kg, ` +
    `goal ${profile.goal}, experience ${profile.experience}.\n` +
    `Create ${profile.days_per_week} workout days, each fitting ${profile.minutes_per_day} minutes ` +
    `(about 3 minutes per set including rest). Use a sensible split (full body for 3 days or fewer). ` +
    `start_weight_kg is a conservative starting weight in kg (0 for bodyweight). ` +
    `Write every title, every focus_muscles entry and name_es (the exercise name) in natural Spanish; ` +
    `keep exercise_id exactly as given. ` +
    `Use ONLY these exercise IDs (id|name|muscle):\n${list}`;

  const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1800,
      messages: [
        {
          role: "system",
          content:
            "You are a certified strength coach. Build safe, effective weekly workout plans.",
        },
        { role: "user", content: userMsg },
      ],
      response_format: { type: "json_schema", json_schema: schema },
    }),
  });

  if (!aiRes.ok) {
    const detail = await aiRes.text();
    return NextResponse.json(
      { error: "No pudimos generar el plan. Intenta de nuevo.", detail },
      { status: 502 },
    );
  }

  const aiJson = await aiRes.json();
  let raw: {
    days: (Omit<Plan["days"][number], "exercises"> & {
      exercises: (Plan["days"][number]["exercises"][number] & { name_es?: string })[];
    })[];
  };
  try {
    raw = JSON.parse(aiJson.choices[0].message.content);
  } catch {
    return NextResponse.json({ error: "Respuesta inválida del modelo. Intenta de nuevo." }, { status: 502 });
  }

  // Drop unknown IDs and attach name/image/muscles from the catalog.
  const plan: Plan = {
    days: raw.days
      .map((d) => ({
        title: d.title,
        focus_muscles: d.focus_muscles,
        exercises: d.exercises.flatMap((e) => {
          const c = byId.get(e.exercise_id);
          if (!c) return [];
          return [
            {
              exercise_id: c.id,
              name: e.name_es?.trim() || c.name,
              image_url: imageUrl(c),
              primary_muscles: c.primaryMuscles,
              sets: e.sets,
              reps: e.reps,
              rest_sec: e.rest_sec,
              start_weight_kg: e.start_weight_kg,
            },
          ];
        }),
      }))
      .filter((d) => d.exercises.length > 0),
  };

  if (plan.days.length === 0) {
    return NextResponse.json({ error: "El plan salió vacío. Intenta de nuevo." }, { status: 502 });
  }

  const { data, error } = await supabase
    .from("plans")
    .insert({ profile, plan })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
