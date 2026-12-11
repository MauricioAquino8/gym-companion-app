"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { suggestWeight } from "@/lib/overload";
import type { Plan, PlanDay, PlanExercise } from "@/lib/exercises";
import { muscleEs } from "@/lib/i18n";

type Last = { reps: number | null; weight_kg: number | null };

export default function Workout() {
  const { day } = useParams<{ day: string }>();
  const [planId, setPlanId] = useState<string | null>(null);
  const [data, setData] = useState<PlanDay | null>(null);
  const [missing, setMissing] = useState(false);
  const [lastById, setLastById] = useState<Record<string, Last>>({});
  const [exIdx, setExIdx] = useState(0);
  const [setNum, setSetNum] = useState(1);
  const [reps, setReps] = useState(0);
  const [weight, setWeight] = useState(0);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function prefill(ex: PlanExercise, last: Record<string, Last>) {
    setReps(ex.reps);
    setWeight(
      suggestWeight(last[ex.exercise_id] ?? null, ex.reps, ex.start_weight_kg),
    );
  }

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: rows } = await supabase
        .from("plans")
        .select("id, plan")
        .order("created_at", { ascending: false })
        .limit(1);
      const row = rows?.[0];
      const d = row && (row.plan as Plan).days[Number(day)];
      if (!row || !d) return setMissing(true);
      setPlanId(row.id);

      const { data: logs } = await supabase
        .from("set_logs")
        .select("exercise_id, reps, weight_kg")
        .in(
          "exercise_id",
          d.exercises.map((e) => e.exercise_id),
        )
        .order("created_at", { ascending: false })
        .limit(200);
      const last: Record<string, Last> = {};
      for (const l of logs ?? []) last[l.exercise_id] ??= l;
      setLastById(last);
      prefill(d.exercises[0], last);
      setData(d);
    })();
  }, [day]);

  const ex = data?.exercises[exIdx];

  async function logSet() {
    if (!data || !ex) return;
    setSaving(true);
    setError(null);
    const { error } = await createClient().from("set_logs").insert({
      plan_id: planId,
      exercise_id: ex.exercise_id,
      exercise_name: ex.name,
      set_number: setNum,
      reps,
      weight_kg: weight,
    });
    setSaving(false);
    if (error) return setError(`No pudimos guardar esta serie: ${error.message}`);

    if (setNum < ex.sets) {
      setSetNum(setNum + 1);
    } else if (exIdx < data.exercises.length - 1) {
      prefill(data.exercises[exIdx + 1], {
        ...lastById,
        [ex.exercise_id]: { reps, weight_kg: weight },
      });
      setExIdx(exIdx + 1);
      setSetNum(1);
    } else {
      setDone(true);
    }
  }

  function skip() {
    if (!data) return;
    if (exIdx < data.exercises.length - 1) {
      prefill(data.exercises[exIdx + 1], lastById);
      setExIdx(exIdx + 1);
      setSetNum(1);
    } else {
      setDone(true);
    }
  }

  if (missing) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6 text-center">
        <p>No encontramos ese entrenamiento.</p>
        <Link href="/" className="text-emerald-400">← Volver a mi semana</Link>
      </main>
    );
  }
  if (!data || !ex) {
    return <main className="p-6 text-center text-slate-400">Cargando…</main>;
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 p-6 text-center">
        <div className="text-6xl">💪</div>
        <h1 className="text-3xl font-bold">¡Entrenamiento completo!</h1>
        <p className="text-slate-400">
          Tus pesos quedaron guardados. La próxima vez te sugeriremos más si cumples tus repeticiones.
        </p>
        <Link
          href="/"
          className="rounded-xl bg-emerald-500 py-3.5 font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Volver a mi semana
        </Link>
      </main>
    );
  }

  const total = data.exercises.reduce((n, e) => n + e.sets, 0);
  const before = data.exercises
    .slice(0, exIdx)
    .reduce((n, e) => n + e.sets, 0);
  const progress = Math.round(((before + setNum - 1) / total) * 100);

  const step = (set: (n: number) => void, v: number, d: number) =>
    set(Math.max(0, Math.round((v + d) * 10) / 10));
  const stepBtn =
    "h-12 w-12 rounded-xl border border-white/15 text-xl hover:bg-white/10";
  const numInput =
    "w-24 rounded-xl border border-white/10 bg-white/5 py-2.5 text-center text-xl outline-none focus:border-emerald-400";

  return (
    <main className="mx-auto max-w-md space-y-4 p-5 md:max-w-5xl md:p-8">
      <div className="flex items-center justify-between text-sm">
        <Link href="/" className="text-slate-400 hover:text-slate-200">← Salir</Link>
        <span className="text-slate-400">{data.title}</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-emerald-400 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="text-sm text-slate-400">
        Ejercicio {exIdx + 1} de {data.exercises.length} · Serie {setNum} de {ex.sets}
      </p>

      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-8 md:space-y-0">
      {ex.image_url && (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ex.image_url} alt={ex.name} className="w-full md:max-h-[28rem] md:object-contain" />
        </div>
      )}

        <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">{ex.name}</h1>
        <p className="mt-1 text-sm capitalize text-slate-400">
          {ex.primary_muscles.map(muscleEs).join(", ")} · meta {ex.sets}×{ex.reps} · descanso {ex.rest_sec}s
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between">
          <span className="font-medium">Peso (kg)</span>
          <div className="flex items-center gap-2">
            <button className={stepBtn} onClick={() => step(setWeight, weight, -2.5)}>−</button>
            <input
              type="number"
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className={numInput}
            />
            <button className={stepBtn} onClick={() => step(setWeight, weight, 2.5)}>+</button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-medium">Repeticiones</span>
          <div className="flex items-center gap-2">
            <button className={stepBtn} onClick={() => step(setReps, reps, -1)}>−</button>
            <input
              type="number"
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className={numInput}
            />
            <button className={stepBtn} onClick={() => step(setReps, reps, 1)}>+</button>
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>
      )}

      <button
        onClick={logSet}
        disabled={saving}
        className="w-full rounded-xl bg-emerald-500 py-4 text-lg font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
      >
        {saving ? "Guardando…" : "Registrar serie y seguir"}
      </button>
      <button onClick={skip} className="w-full py-2 text-sm text-slate-400 hover:text-slate-200">
        Saltar este ejercicio
      </button>
        </div>
      </div>
    </main>
  );
}
