"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PHOTOS } from "@/lib/i18n";

function translate(message: string) {
  const m = message.toLowerCase();
  if (m.includes("anonymous"))
    return "El acceso como invitado está desactivado. Activa “Allow anonymous sign-ins” en Supabase → Authentication → Sign In / Providers.";
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered")) return "Ese correo ya tiene una cuenta. Inicia sesión.";
  if (m.includes("email not confirmed")) return "Confirma tu correo antes de iniciar sesión.";
  if (m.includes("password")) return "La contraseña debe tener al menos 6 caracteres.";
  return message;
}

const FEATURES = [
  { img: PHOTOS.plan, title: "Plan semanal", text: "Rutinas según tu tiempo y tu equipo." },
  { img: PHOTOS.overload, title: "Sube de peso", text: "Sugerimos más carga cuando cumples tus repeticiones." },
  { img: PHOTOS.guide, title: "Guía visual", text: "Cada ejercicio con su imagen de referencia." },
];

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
    if (error) return setError(translate(error.message));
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
      if (error) return setError(translate(error.message));
      if (!data.session) {
        return setNotice("Revisa tu correo para confirmar tu cuenta y luego inicia sesión.");
      }
      return done();
    }
    const { error } = await auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setError(translate(error.message));
    done();
  }

  const input =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 outline-none focus:border-emerald-400";

  return (
    <main className="mx-auto max-w-md gap-8 space-y-6 p-5 md:grid md:min-h-screen md:max-w-5xl md:grid-cols-2 md:items-center md:space-y-0 md:p-10">
      <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.hero} alt="Gimnasio con mancuernas" className="h-56 w-full object-cover md:h-80" />
        <div className="absolute inset-0 flex flex-col justify-end bg-black/55 p-5">
          <h1 className="text-3xl font-bold">Gym Companion</h1>
          <p className="text-slate-200">Tu plan de gimnasio, hecho para tus objetivos.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.img} alt={f.title} className="h-20 w-full object-cover md:h-28" />
            <div className="p-2">
              <p className="text-xs font-semibold">{f.title}</p>
              <p className="mt-0.5 text-[11px] leading-tight text-slate-400">{f.text}</p>
            </div>
          </div>
        ))}
      </div>

      </div>

      <div className="space-y-6">
      <button
        onClick={guest}
        disabled={busy}
        className="w-full rounded-xl bg-emerald-500 py-3.5 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
      >
        Continuar como invitado
      </button>

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <div className="h-px flex-1 bg-white/10" />
        o usa tu correo
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          required
          placeholder="Correo electrónico"
          className={input}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Contraseña (mínimo 6 caracteres)"
          className={input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          disabled={busy}
          className="w-full rounded-xl border border-white/15 py-3 font-medium transition hover:bg-white/5 disabled:opacity-50"
        >
          {mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>

      {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}

      <button
        type="button"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="w-full text-sm text-slate-400 hover:text-slate-200"
      >
        {mode === "signin" ? "¿No tienes cuenta? Crea una" : "¿Ya tienes cuenta? Inicia sesión"}
      </button>

      <p className="text-center text-[11px] text-slate-600">Fotos: Unsplash</p>
      </div>
    </main>
  );
}
