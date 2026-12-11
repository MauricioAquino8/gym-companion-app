"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { suggestWeight } from "@/lib/overload";
import type { Plan, PlanDay } from "@/lib/exercises";

type Last = { reps: number | null; weight_kg: number | null };

export default function Workout() {
  const { day } = useParams<{ day: string }>();
  const [planId, setPlanId] = useState<string | null>(null);
  const [data, setData] = useState<PlanDay | null>(null);
  const [lastById, setLastById] = useState<Record<string, Last>>({});
  const [exIdx, setExIdx] = useState(0);
  const [setNum, setSetNum] = useState(1);
  const [reps, setReps] = useState(0);
  const [weight, setWeight] = useState(0);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: rows } = await supabase
        .from("plans")
        .select("id, plan")
        .order("created_at", { ascending: false })
        .limit(1);
      const row = rows?.[0];
      if (!row) return;
      const d = (row.plan as Plan).days[Number(day)];
      if (!d) return;
      setPlanId(row.id);

      const ids = d.exercises.map((e) => e.exercise_id);
      const { data: logs } = await supabase
        .from("set_logs")
        .select("exercise_id, reps, weight_kg")
        .in("exercise_id", ids)
        .order("created_at", { ascending: false })
        .limit(200);
      const last: Record<string, Last> = {};
      for (const l of logs ?? []) last[l.exercise_id] ??= l;
      setLastById(last);
      setData(d);
    })();
  }, [day]);

  const ex = data?.exercises[exIdx];

  // Prefill reps/weight whenever the current exercise changes.
  useEffect(() => {
    if (!ex) return;
    setReps(ex.reps);
    setWeight(
      suggestWeight(lastById[ex.exercise_id] ?? null, ex.reps, ex.start_weight_kg),
    );
  }, [ex, lastById]);

  async function logSet() {
    if (!data || !ex) return;
    setSaving(true);
    const supabase = createClient();
    await supabase.from("set_logs").insert({
      plan_id: planId,
      exercise_id: ex.exercise_id,
      exercise_name: ex.name,
      set_number: setNum,
      reps,
      weight_kg: weight,
    });
    setSaving(false);

    if (setNum < ex.sets) {
      setSetNum(setNum + 1);
    } else if (exIdx < data.exercises.length - 1) {
      setExIdx(exIdx + 1);
      setSetNum(1);
    } else {
      setDone(true);
    }
  }

  if (!data || !ex) return <main className="p-6">Loading…</main>;

  if (done) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6 text-center">
        <h1 className="text-3xl font-bold">Workout complete 💪</h1>
        <p className="text-gray-600">Your weights are saved for next time.</p>
        <Link href="/" className="block rounded-lg bg-black py-3 text-white">
          Back to my week
        </Link>
      </main>
    );
  }

  const step = (set: (n: number) => void, v: number, d: number) =>
    set(Math.max(0, Math.round((v + d) * 10) / 10));
  const btn = "h-12 w-12 rounded-lg border text-xl";

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <p className="text-sm text-gray-600">
        {data.title} · Exercise {exIdx + 1}/{data.exercises.length} · Set {setNum}/{ex.sets}
      </p>
      {ex.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ex.image_url} alt={ex.name} className="w-full rounded-xl border" />
      )}
      <h1 className="text-2xl font-bold">{ex.name}</h1>
      <p className="text-sm text-gray-600">
        {ex.primary_muscles.join(", ")} · target {ex.sets}×{ex.reps} · rest {ex.rest_sec}s
      </p>

      <div className="flex items-center justify-between">
        <span className="font-medium">Weight (kg)</span>
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => step(setWeight, weight, -2.5)}>−</button>
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
            className="w-20 rounded-lg border p-2 text-center text-lg"
          />
          <button className={btn} onClick={() => step(setWeight, weight, 2.5)}>+</button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="font-medium">Reps</span>
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => step(setReps, reps, -1)}>−</button>
          <input
            type="number"
            value={reps}
            onChange={(e) => setReps(Number(e.target.value))}
            className="w-20 rounded-lg border p-2 text-center text-lg"
          />
          <button className={btn} onClick={() => step(setReps, reps, 1)}>+</button>
        </div>
      </div>

      <button
        onClick={logSet}
        disabled={saving}
        className="w-full rounded-lg bg-black py-4 text-lg font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Log set & next"}
      </button>
    </main>
  );
}
