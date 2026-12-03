import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ledger/Wordmark";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — My money" },
      { name: "description", content: "Entra en tu libro de cuentas o crea uno con tu email." },
      { property: "og:title", content: "Entrar — My money" },
      { property: "og:description", content: "Entra en tu libro de cuentas o crea uno con tu email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function spanishError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "El email o la contraseña no coinciden.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "Ya hay una cuenta con este email. Prueba a entrar.";
  if (m.includes("password") && (m.includes("6") || m.includes("short")))
    return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("weak") || m.includes("pwned"))
    return "Esa contraseña es demasiado fácil de adivinar. Elige otra.";
  if (m.includes("email") && m.includes("invalid")) return "Revisa el email: no parece válido.";
  if (m.includes("not confirmed")) return "Tienes que confirmar el email antes de entrar.";
  if (m.includes("rate") || m.includes("too many"))
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
  if (m.includes("fetch") || m.includes("network"))
    return "No hay conexión. Comprueba internet y vuelve a probar.";
  return "No se ha podido completar. Vuelve a intentarlo.";
}

const inputClass =
  "h-12 w-full rounded-sm border border-input bg-transparent px-3 text-lg outline-hidden focus-visible:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"entrar" | "registro">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Revisa el email: no parece válido.");
    if (password.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    setBusy(true);
    const { error: err } =
      mode === "entrar"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: `${window.location.origin}/libro` },
          });
    setBusy(false);
    if (err) return setError(spanishError(err.message));
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setError("Te hemos enviado un email para confirmar la cuenta.");
      return;
    }
    navigate({ to: "/libro", replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto max-w-6xl border-b border-rule px-5 py-5 sm:px-8">
        <Wordmark />
      </header>
      <main className="mx-auto max-w-md px-5 py-14">
        <h1 className="font-display text-5xl leading-tight">
          {mode === "entrar" ? (
            <>Abre tu <em>libro</em></>
          ) : (
            <>Empieza un <em>libro</em> nuevo</>
          )}
        </h1>
        <div className="mt-8 flex gap-6 border-b border-rule" role="tablist">
          {(["entrar", "registro"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`label-mono -mb-px border-b-2 pb-3 ${mode === m ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              {m === "entrar" ? "Entrar" : "Crear cuenta"}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="mt-8 space-y-6" noValidate>
          <div>
            <label htmlFor="email" className="label-mono text-muted-foreground">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`mt-2 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="password" className="label-mono text-muted-foreground">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`mt-2 ${inputClass}`}
            />
            {mode === "registro" && (
              <p className="mt-2 text-sm text-muted-foreground">Mínimo 6 caracteres.</p>
            )}
          </div>
          {error && (
            <p role="alert" className="border-l-2 border-destructive pl-3 text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-12 w-full text-base">
            {busy ? "Un momento…" : mode === "entrar" ? "Entrar" : "Crear cuenta"}
          </Button>
        </form>
      </main>
    </div>
  );
}
