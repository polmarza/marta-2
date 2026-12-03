import { createFileRoute, Link } from "@tanstack/react-router";
import { Wordmark } from "@/components/ledger/Wordmark";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My money — apunta el dinero del día en segundos" },
      {
        name: "description",
        content:
          "Un libro de cuentas para trabajar por tu cuenta: gastos, ingresos y suscripciones apuntados a mano y el mes resumido solo.",
      },
      { property: "og:title", content: "My money — apunta el dinero del día en segundos" },
      {
        property: "og:description",
        content: "Gastos, ingresos y suscripciones apuntados a mano y el mes resumido solo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function HandUnderline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 18"
      preserveAspectRatio="none"
      className="absolute -bottom-2 left-0 h-3 w-full text-primary"
    >
      <path
        d="M3 12 C 60 5, 120 4, 180 8 S 270 13, 297 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-rule px-5 py-5 sm:px-8">
        <Wordmark />
        <Link to="/auth" className="label-mono text-foreground underline-offset-4 hover:underline">
          Entrar
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-10 border-b border-rule py-16 sm:py-24 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <div>
            <p className="label-mono text-muted-foreground">Libro de cuentas · Folio 1</p>
            <h1 className="mt-6 font-display text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.95] tracking-tight">
              El dinero de cada día,{" "}
              <em className="relative inline-block text-primary">
                apuntado
                <HandUnderline />
              </em>{" "}
              antes de que se te olvide.
            </h1>
            <p className="mt-8 max-w-xl text-xl leading-relaxed text-muted-foreground">
              Para quien trabaja por su cuenta y cobra cuando cobra. Abres, escribes el importe,
              eliges si es gasto, ingreso o suscripción, y sigues con lo tuyo.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Link
                to="/auth"
                className="inline-flex h-12 items-center rounded-sm bg-primary px-7 text-primary-foreground hover:bg-primary/90"
              >
                Crear cuenta
              </Link>
            </div>
          </div>
          <aside className="self-end border-t border-rule pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <p className="label-mono text-muted-foreground">Al margen</p>
            <p className="mt-3 italic leading-relaxed">
              Nada de bancos ni tarjetas. Aquí solo entra lo que tú apuntas.
            </p>
          </aside>
        </section>

        <section className="grid gap-8 border-b border-rule py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">
            El problema <em>no</em> es gastar.
          </h2>
          <div className="space-y-6 text-lg leading-relaxed">
            <p>
              Es la nota del móvil que dice «hosting 9,99» sin fecha, el ticket de la gasolinera
              que nunca pasaste a limpio y el «ya lo sumo el domingo» que no llega.
            </p>
            <p>
              Y luego están las suscripciones: la fuente tipográfica, el almacenamiento, el
              programa de maquetar. Cada una parece poca cosa. Juntas, nadie las ha sumado nunca.
            </p>
          </div>
        </section>

        <section className="grid gap-8 border-b border-rule py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">
            Cómo <em>funciona</em>
          </h2>
          <ol className="space-y-6 text-lg leading-relaxed">
            <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
              <span className="font-display text-2xl italic text-primary num">1.</span>
              <span>
                Te creas una cuenta con tu email. Es tu libro y solo lo ves tú.
              </span>
            </li>
            <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
              <span className="font-display text-2xl italic text-primary num">2.</span>
              <span>
                Cada vez que pagas o cobras algo, lo apuntas: importe, tipo, categoría y, si
                quieres, una nota para acordarte de qué era. Con el pulgar, de pie en la cola.
              </span>
            </li>
            <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
              <span className="font-display text-2xl italic text-primary num">3.</span>
              <span>
                Al abrir el mes ves arriba lo que ha entrado, lo que ha salido, lo que se han
                llevado las suscripciones y cómo queda el balance. Sin sumar nada a mano.
              </span>
            </li>
          </ol>
        </section>

        <section className="py-20 text-center sm:py-28">
          <h2 className="mx-auto max-w-3xl font-display text-4xl leading-tight sm:text-6xl">
            Empieza por el próximo café.
          </h2>
          <Link
            to="/auth"
            className="mt-10 inline-flex h-12 items-center rounded-sm bg-primary px-7 text-primary-foreground hover:bg-primary/90"
          >
            Abrir mi libro
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl items-center justify-between border-t border-rule px-5 py-6 sm:px-8">
        <span className="font-display italic">My money</span>
        <span className="label-mono text-muted-foreground">Apuntado a mano</span>
      </footer>
    </div>
  );
}
