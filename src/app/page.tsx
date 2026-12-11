"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Plan, Profile } from "@/lib/exercises";
import { EQUIPMENT, GOALS, LEVELS, PHOTOS } from "@/lib/i18n";

const card = "rounded-2xl border border-white/10 bg-white/5 p-4";

type NumKey = "age" | "height_cm" | "weight_kg" | "days_per_week" | "minutes_per_day";
type Step =
  | { kind: "number"; key: NumKey; title: string; hint: string; unit: string; min: number; max: number }
  | { kind: "choice"; key: "goal" | "experience"; title: string; hint: string; options: [string, string][] }
  | { kind: "multi"; key: "equipment"; title: string; hint: string };

const STEPS: Step[] = [
  { kind: "number", key: "age", title: "¿Cuántos años tienes?", hint: "Nos ayuda a ajustar la intensidad.", unit: "años", min: 14, max: 90 },
  { kind: "number", key: "height_cm", title: "¿Cuánto mides?", hint: "En centímetros.", unit: "cm", min: 120, max: 230 },
  { kind: "number", key: "weight_kg", title: "¿Cuánto pesas?", hint: "En kilogramos.", unit: "kg", min: 30, max: 250 },
  { kind: "choice", key: "goal", title: "¿Cuál es tu objetivo?", hint: "Elige el que más te importe ahora.", options: GOALS },
  { kind: "choice", key: "experience", title: "¿Cuánta experiencia tienes?", hint: "Sé honesto, así el plan te queda bien.", options: LEVELS },
  { kind: "number", key: "days_per_week", title: "¿Cuántos días por semana puedes entrenar?", hint: "Entre 1 y 6 días.", unit: "días", min: 1, max: 6 },
  { kind: "number", key: "minutes_per_day", title: "¿Cuánto tiempo tienes por día?", hint: "Entre 15 y 120 minutos.", unit: "min", min: 15, max: 120 },
  { kind: "multi", key: "equipment", title: "¿Qué equipo tienes?", hint: "Elige todo lo que puedas usar." },
];

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Profile>({
    age: 25,
    height_cm: 175,
    weight_kg: 75,
    goal: "build_muscle",
    experience: "beginner",
    days_per_week: 3,
    minutes_per_day: 45,
    equipment: ["body only", "dumbbell"],
  });

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: rows } = await supabase
        .from("plans")
        .select("plan")
        .order("created_at", { ascending: false })
        .limit(1);
      if (rows?.[0]) setPlan(rows[0].plan as Plan);
      setLoading(false);
    })();
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Algo salió mal. Intenta de nuevo.");
      } else {
        setPlan(json.plan as Plan);
      }
    } catch {
      setError("Error de red. Intenta de nuevo.");
    } finally {
      setGenerating(false);
    }
  }

  const header = (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-lg font-bold">
        <span>🏋️</span> Gym Companion
      </div>
      <button onClick={signOut} className="text-sm text-slate-400 hover:text-slate-200">
        Cerrar sesión
      </button>
    </header>
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-md p-5 md:max-w-5xl md:p-8">
        {header}
        <p className="mt-10 text-center text-slate-400">Cargando…</p>
      </main>
    );
  }

  if (plan) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-5 md:max-w-5xl md:space-y-6 md:p-8">
        {header}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.banner} alt="Entrenamiento con mancuernas" className="h-32 w-full rounded-2xl object-cover md:h-56" />
        <div>
          <h1 className="text-2xl font-bold">Tu semana</h1>
          <p className="text-sm text-slate-400">
            Elige un día para empezar. Los pesos se ajustan según tus series.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plan.days.map((d, i) => (
          <div key={i} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-400">
                  Día {i + 1}
                </p>
                <h2 className="text-lg font-semibold">{d.title}</h2>
                <p className="mt-1 text-sm capitalize text-slate-400">
                  {d.focus_muscles.join(" · ")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {d.exercises.length} ejercicios
                </p>
              </div>
              <Link
                href={`/workout/${i}`}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Empezar
              </Link>
            </div>
          </div>
        ))}
        </div>
        <button
          onClick={() => {
            setStep(0);
            setPlan(null);
          }}
          className="w-full rounded-xl border border-white/15 py-3 text-sm hover:bg-white/5"
        >
          Crear un nuevo plan
        </button>
      </main>
    );
  }

  const cur = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const valid =
    cur.kind === "number"
      ? form[cur.key] >= cur.min && form[cur.key] <= cur.max
      : cur.kind === "multi"
        ? form.equipment.length > 0
        : true;
  const remaining = STEPS.length - step - 1;

  return (
    <main className="mx-auto max-w-md space-y-5 p-5 md:max-w-xl md:space-y-8 md:p-8">
      {header}

      <div>
        <div className="mb-2 flex items-center justify-between text-sm text-slate-400">
          <span>
            Pregunta {step + 1} de {STEPS.length}
          </span>
          <span>
            {remaining === 0
              ? "¡Última pregunta!"
              : `Faltan ${remaining} ${remaining === 1 ? "pregunta" : "preguntas"}`}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className={`${card} min-h-64 space-y-5 md:p-8`}>
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">{cur.title}</h1>
          <p className="mt-1 text-sm text-slate-400">{cur.hint}</p>
        </div>

        {cur.kind === "number" && (
          <div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                min={cur.min}
                max={cur.max}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-3xl font-semibold outline-none focus:border-emerald-400"
                value={form[cur.key] || ""}
                onChange={(e) => setForm({ ...form, [cur.key]: Number(e.target.value) })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && valid) setStep(step + 1);
                }}
              />
              <span className="text-slate-400">{cur.unit}</span>
            </div>
            {!valid && (
              <p className="mt-2 text-sm text-amber-300">
                Ingresa un valor entre {cur.min} y {cur.max}.
              </p>
            )}
          </div>
        )}

        {cur.kind === "choice" && (
          <div className="space-y-2">
            {cur.options.map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setForm({ ...form, [cur.key]: v })}
                className={`w-full rounded-xl border px-4 py-3.5 text-left text-lg transition ${
                  form[cur.key] === v
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                    : "border-white/15 text-slate-300 hover:bg-white/5"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {cur.kind === "multi" && (
          <div>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT.map(([eq, label]) => {
                const on = form.equipment.includes(eq);
                return (
                  <button
                    key={eq}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        equipment: on
                          ? form.equipment.filter((x) => x !== eq)
                          : [...form.equipment, eq],
                      })
                    }
                    className={`rounded-full border px-4 py-2 text-base transition ${
                      on
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                        : "border-white/15 text-slate-400"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {!valid && (
              <p className="mt-3 text-sm text-amber-300">Elige al menos una opción.</p>
            )}
          </div>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>
      )}

      <div className="flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            disabled={generating}
            className="rounded-xl border border-white/15 px-6 py-4 font-medium hover:bg-white/5 disabled:opacity-50"
          >
            Atrás
          </button>
        )}
        <button
          type="button"
          disabled={!valid || generating}
          onClick={() => (isLast ? generate() : setStep(step + 1))}
          className="flex-1 rounded-xl bg-emerald-500 py-4 text-lg font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {isLast
            ? generating
              ? "Creando tu plan… (unos 10 segundos)"
              : "Crear mi plan"
            : "Siguiente"}
        </button>
      </div>
    </main>
  );
}
