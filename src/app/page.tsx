"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Plan, Profile } from "@/lib/exercises";

const EQUIPMENT = [
  "body only",
  "dumbbell",
  "barbell",
  "cable",
  "machine",
  "kettlebells",
  "bands",
];

const GOALS = [
  ["build_muscle", "Build muscle"],
  ["lose_fat", "Lose fat"],
  ["strength", "Get stronger"],
  ["general_fitness", "General fitness"],
];

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [generating, setGenerating] = useState(false);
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
      const { data } = await supabase.auth.getSession();
      if (!data.session) await supabase.auth.signInAnonymously();
      const { data: rows } = await supabase
        .from("plans")
        .select("plan")
        .order("created_at", { ascending: false })
        .limit(1);
      if (rows?.[0]) setPlan(rows[0].plan as Plan);
      setLoading(false);
    })();
  }, []);

  async function generate() {
    setGenerating(true);
    setError(null);
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Something went wrong");
    } else {
      setPlan(json.plan as Plan);
    }
    setGenerating(false);
  }

  const num = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: Number(e.target.value) });

  if (loading) return <main className="p-6">Loading…</main>;

  if (plan) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-2xl font-bold">Your week</h1>
        {plan.days.map((d, i) => (
          <div key={i} className="rounded-xl border p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Day {i + 1}: {d.title}
              </h2>
              <Link
                href={`/workout/${i}`}
                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
              >
                Start
              </Link>
            </div>
            <p className="mt-1 text-sm text-gray-600">
              {d.focus_muscles.join(", ")} · {d.exercises.length} exercises
            </p>
          </div>
        ))}
        <button
          onClick={() => setPlan(null)}
          className="w-full rounded-lg border py-2 text-sm"
        >
          Create a new plan
        </button>
      </main>
    );
  }

  const field = "w-full rounded-lg border p-2";
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">Gym Companion</h1>
      <p className="text-gray-600">Tell us about you and we&apos;ll build your week.</p>

      <div className="grid grid-cols-3 gap-2">
        <label className="text-sm">Age
          <input type="number" className={field} value={form.age} onChange={num("age")} />
        </label>
        <label className="text-sm">Height (cm)
          <input type="number" className={field} value={form.height_cm} onChange={num("height_cm")} />
        </label>
        <label className="text-sm">Weight (kg)
          <input type="number" className={field} value={form.weight_kg} onChange={num("weight_kg")} />
        </label>
      </div>

      <label className="block text-sm">Goal
        <select className={field} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
          {GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>

      <label className="block text-sm">Experience
        <select className={field} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm">Days / week
          <input type="number" min={1} max={6} className={field} value={form.days_per_week} onChange={num("days_per_week")} />
        </label>
        <label className="text-sm">Minutes / day
          <input type="number" min={15} max={120} className={field} value={form.minutes_per_day} onChange={num("minutes_per_day")} />
        </label>
      </div>

      <fieldset>
        <legend className="text-sm">Equipment</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {EQUIPMENT.map((eq) => {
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
                className={`rounded-full border px-3 py-1 text-sm ${on ? "bg-black text-white" : ""}`}
              >
                {eq}
              </button>
            );
          })}
        </div>
      </fieldset>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={generate}
        disabled={generating}
        className="w-full rounded-lg bg-black py-3 font-medium text-white disabled:opacity-50"
      >
        {generating ? "Building your plan…" : "Create my plan"}
      </button>
    </main>
  );
}
