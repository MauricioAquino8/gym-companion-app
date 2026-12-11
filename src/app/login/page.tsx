"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function done() {
    router.replace("/");
    router.refresh();
  }

  async function guest() {
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInAnonymously();
    setBusy(false);
    if (error) {
      setError(
        error.message.toLowerCase().includes("anonymous")
          ? "Guest sign-in is turned off. Enable “Allow anonymous sign-ins” in Supabase → Authentication → Sign In / Providers."
          : error.message,
      );
      return;
    }
    done();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const auth = createClient().auth;
    if (mode === "signup") {
      const { data, error } = await auth.signUp({ email, password });
      setBusy(false);
      if (error) return setError(error.message);
      if (!data.session) {
        return setNotice("Check your email to confirm your account, then sign in.");
      }
      return done();
    }
    const { error } = await auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setError(error.message);
    done();
  }

  const input =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 outline-none focus:border-emerald-400";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-5xl">🏋️</div>
        <h1 className="mt-3 text-3xl font-bold">Gym Companion</h1>
        <p className="mt-1 text-slate-400">
          Your weekly plan, built for your goals.
        </p>
      </div>

      <button
        onClick={guest}
        disabled={busy}
        className="rounded-xl bg-emerald-500 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
      >
        Continue as guest
      </button>

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <div className="h-px flex-1 bg-white/10" />
        or use email
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          required
          placeholder="Email"
          className={input}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Password (6+ characters)"
          className={input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          disabled={busy}
          className="w-full rounded-xl border border-white/15 py-3 font-medium transition hover:bg-white/5 disabled:opacity-50"
        >
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      {error && (
        <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>
      )}
      {notice && (
        <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {notice}
        </p>
      )}

      <button
        type="button"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="text-sm text-slate-400 hover:text-slate-200"
      >
        {mode === "signin"
          ? "No account? Create one"
          : "Already have an account? Sign in"}
      </button>
    </main>
  );
}
