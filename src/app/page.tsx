"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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

const card = "rounded-2xl border border-white/10 bg-white/5 p-4";
const field =
  "mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 outline-none focus:border-emerald-400";

export default function Home() {
  const router = useRouter();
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
        setError(json.error ?? "Something went wrong. Please try again.");
      } else {
        setPlan(json.plan as Plan);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  const num = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: Number(e.target.value) });

  const header = (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-lg font-bold">
        <span>🏋️</span> Gym Companion
      </div>
      <button onClick={signOut} className="text-sm text-slate-400 hover:text-slate-200">
        Sign out
      </button>
    </header>
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-md p-5">
        {header}
        <p className="mt-10 text-center text-slate-400">Loading…</p>
      </main>
    );
  }

  if (plan) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-5">
        {header}
        <div>
          <h1 className="text-2xl font-bold">Your week</h1>
          <p className="text-sm text-slate-400">
            Pick a day to start. Weights adjust as you log your sets.
          </p>
        </div>
        {plan.days.map((d, i) => (
          <div key={i} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-400">
                  Day {i + 1}
                </p>
                <h2 className="text-lg font-semibold">{d.title}</h2>
                <p className="mt-1 text-sm capitalize text-slate-400">
                  {d.focus_muscles.join(" · ")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {d.exercises.length} exercises
                </p>
              </div>
              <Link
                href={`/workout/${i}`}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Start
              </Link>
            </div>
          </div>
        ))}
        <button
          onClick={() => setPlan(null)}
          className="w-full rounded-xl border border-white/15 py-3 text-sm hover:bg-white/5"
        >
          Create a new plan
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md space-y-5 p-5">
      {header}
      <div>
        <h1 className="text-2xl font-bold">Let&apos;s build your plan</h1>
        <p className="text-sm text-slate-400">
          Tell us about you and we&apos;ll create your week.
        </p>
      </div>

      <div className={`${card} space-y-4`}>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-sm text-slate-300">Age
            <input type="number" className={field} value={form.age} onChange={num("age")} />
          </label>
          <label className="text-sm text-slate-300">Height (cm)
            <input type="number" className={field} value={form.height_cm} onChange={num("height_cm")} />
          </label>
          <label className="text-sm text-slate-300">Weight (kg)
            <input type="number" className={field} value={form.weight_kg} onChange={num("weight_kg")} />
          </label>
        </div>

        <label className="block text-sm text-slate-300">Goal
          <select className={field} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
            {GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>

        <label className="block text-sm text-slate-300">Experience
          <select className={field} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm text-slate-300">Days / week
            <input type="number" min={1} max={6} className={field} value={form.days_per_week} onChange={num("days_per_week")} />
          </label>
          <label className="text-sm text-slate-300">Minutes / day
            <input type="number" min={15} max={120} className={field} value={form.minutes_per_day} onChange={num("minutes_per_day")} />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm text-slate-300">Equipment you have</legend>
          <div className="mt-2 flex flex-wrap gap-2">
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
                  className={`rounded-full border px-3 py-1.5 text-sm capitalize transition ${
                    on
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                      : "border-white/15 text-slate-400"
                  }`}
                >
                  {eq}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {error && (
        <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>
      )}
      <button
        onClick={generate}
        disabled={generating}
        className="w-full rounded-xl bg-emerald-500 py-4 text-lg font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
      >
        {generating ? "Building your plan… (about 10 seconds)" : "Create my plan"}
      </button>
    </main>
  );
}
