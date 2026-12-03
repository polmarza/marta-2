import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { TicketPreview } from "@/components/ledger/TicketPreview";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Wordmark } from "@/components/ledger/Wordmark";
import { EntryForm, type EntryPrefill } from "@/components/ledger/EntryForm";
import { readReceiptFn } from "@/lib/receipts.functions";
import { RECEIPT_MAX_BYTES, isReceiptMime, missingFields } from "@/lib/receipts";
import {
  ENTRY_TYPES,
  categoryLabel,
  currentMonth,
  eur,
  formatDate,
  isEntryType,
  monthLabel,
  monthRange,
  shiftMonth,
  summarize,
  typeLabel,
  type Entry,
  type EntryType,
} from "@/lib/entries";

type LibroSearch = { mes?: string; tipo?: EntryType };

export const Route = createFileRoute("/_authenticated/libro")({
  validateSearch: (s: Record<string, unknown>): LibroSearch => {
    const out: LibroSearch = {};
    const mes = s["mes"];
    if (typeof mes === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) out.mes = mes;
    const tipo = s["tipo"];
    if (typeof tipo === "string" && isEntryType(tipo)) out.tipo = tipo;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Mi libro — My money" },
      { name: "description", content: "Tus apuntes del mes y su resumen." },
      { property: "og:title", content: "Mi libro — My money" },
      { property: "og:description", content: "Tus apuntes del mes y su resumen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Libro,
});

function Libro() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/libro" });
  const qc = useQueryClient();
  const mes = search.mes ?? currentMonth();
  const tipo = search.tipo;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | undefined>(undefined);
  const [toDelete, setToDelete] = useState<Entry | undefined>(undefined);
  const [ticket, setTicket] = useState<
    | { file: File; status: "reading" }
    | { file: File; status: "ready"; prefill: EntryPrefill; notice: string | null }
    | { file: File; status: "failed"; notice: string }
    | undefined
  >(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const readReceipt = useServerFn(readReceiptFn);
  const readId = useRef(0);

  async function onPickFile(file: File | undefined) {
    if (!file) return;
    if (!isReceiptMime(file.type)) {
      toast.error("Ese archivo no vale: sube una foto JPG o PNG, o un PDF.");
      return;
    }
    if (file.size > RECEIPT_MAX_BYTES) {
      toast.error("El archivo pasa de 10 MB. Prueba con una foto más ligera.");
      return;
    }
    const id = ++readId.current;
    setEditing(undefined);
    setTicket({ file, status: "reading" });
    setFormOpen(true);
    const failed = (notice: string) => {
      if (readId.current === id) setTicket({ file, status: "failed", notice });
    };
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = () => reject(fr.error);
        fr.readAsDataURL(file);
      });
      const res = await readReceipt({ data: { dataUrl, mime: file.type, filename: file.name } });
      if (readId.current !== id) return;
      if (!res.ok) return failed("No he podido leer el archivo. Rellena el apunte a mano.");
      const rd = res.reading;
      if (!rd.isReceipt) return failed("Esto no parece un ticket ni una factura. Rellena el apunte a mano.");
      const missing = missingFields(rd);
      setTicket({
        file,
        status: "ready",
        prefill: { amount: rd.total, date: rd.date, category: rd.category, note: rd.concept },
        notice: missing.length
          ? `No he podido leer bien: ${missing.join(", ")}. Lo he dejado vacío para que lo completes.`
          : null,
      });
    } catch {
      failed("No he podido leer el archivo. Rellena el apunte a mano.");
    }
  }

  async function openTicket(path: string) {
    const w = window.open("", "_blank");
    const { data, error } = await supabase.storage.from("tickets").createSignedUrl(path, 60);
    if (error || !data) {
      w?.close();
      toast.error("No se ha podido abrir el ticket.");
      return;
    }
    if (w) w.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
  }

  function closeForm(open: boolean) {
    setFormOpen(open);
    if (!open) {
      readId.current++;
      setTicket(undefined);
    }
  }

  const query = useQuery({
    queryKey: ["entries", mes],
    queryFn: async () => {
      const { start, end } = monthRange(mes);
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .gte("entry_date", start)
        .lt("entry_date", end)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const remove = useMutation({
    mutationFn: async (e: Entry) => {
      const { error } = await supabase.from("entries").delete().eq("id", e.id);
      if (error) throw error;
      if (e.receipt_path) await supabase.storage.from("tickets").remove([e.receipt_path]);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["entries"] });
      toast.success("Apunte borrado");
      setToDelete(undefined);
    },
    onError: () => toast.error("No se ha podido borrar. Vuelve a probar."),
  });

  function goMonth(delta: number) {
    navigate({ search: (prev) => ({ ...prev, mes: shiftMonth(mes, delta) }) });
  }
  function setTipo(t: EntryType | undefined) {
    navigate({
      search: (prev) => {
        const next: LibroSearch = {};
        if (prev.mes) next.mes = prev.mes;
        if (t) next.tipo = t;
        return next;
      },
    });
  }
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  function openNew() {
    setEditing(undefined);
    setTicket(undefined);
    setFormOpen(true);
  }

  const all = query.data ?? [];
  const rows = tipo ? all.filter((e) => e.type === tipo) : all;
  const totals = summarize(all);

  return (
    <div className="min-h-screen pb-28 sm:pb-12">
      <header className="mx-auto flex max-w-5xl items-center justify-between border-b border-rule px-5 py-4 sm:px-8">
        <Wordmark to="/libro" />
        <button type="button" onClick={signOut} className="label-mono text-muted-foreground hover:text-foreground">
          Salir
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-8">
          <Button variant="outline" size="icon" onClick={() => goMonth(-1)} aria-label="Mes anterior">
            <ChevronLeft strokeWidth={1.25} />
          </Button>
          <h1 className="text-center font-display text-4xl capitalize sm:text-5xl">
            <em>{monthLabel(mes)}</em>
          </h1>
          <Button variant="outline" size="icon" onClick={() => goMonth(1)} aria-label="Mes siguiente">
            <ChevronRight strokeWidth={1.25} />
          </Button>
        </div>

        <section aria-label="Resumen del mes" className="grid grid-cols-2 border-y border-rule lg:grid-cols-4">
          {[
            { label: "Ingresos", value: totals.ingresos },
            { label: "Gastos", value: totals.gastos },
            { label: "Suscripciones", value: totals.suscripciones },
            { label: "Balance", value: totals.balance, strong: true },
          ].map((f, i) => (
            <div
              key={f.label}
              className={`px-3 py-5 sm:px-5 ${i % 2 === 1 ? "border-l border-border" : ""} ${i >= 2 ? "border-t border-border lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
            >
              <p className="label-mono text-muted-foreground">{f.label}</p>
              <p className={`num mt-2 text-right font-display text-2xl sm:text-3xl ${f.strong ? "text-primary" : ""}`}>
                {query.isPending ? "—" : eur(f.value)}
              </p>
            </div>
          ))}
        </section>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <h2 className="font-display text-3xl">El libro</h2>
          <div className="hidden gap-3 sm:flex">
            <Button variant="outline" onClick={() => fileInput.current?.click()}>Subir ticket</Button>
            <Button onClick={openNew}>Nuevo apunte</Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            className="sr-only"
            tabIndex={-1}
            aria-label="Subir ticket"
            onChange={(ev) => {
              void onPickFile(ev.target.files?.[0]);
              ev.target.value = "";
            }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Filtrar por tipo">
          {[{ value: undefined, label: "Todos" }, ...ENTRY_TYPES].map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={tipo === t.value}
              onClick={() => setTipo(t.value)}
              className={`label-mono border-b py-1 ${tipo === t.value ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4 border-t border-rule">
          {query.isPending ? (
            <p className="py-10 text-center italic text-muted-foreground">Abriendo el libro…</p>
          ) : query.isError ? (
            <div className="py-10 text-center">
              <p>No se han podido cargar los apuntes.</p>
              <Button variant="outline" className="mt-4" onClick={() => query.refetch()}>
                Reintentar
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center italic text-muted-foreground">
              {all.length === 0
                ? "Este mes todavía no tiene apuntes. El primero puede ser el café de esta mañana."
                : `No hay apuntes de tipo «${typeLabel(tipo ?? "")}» este mes.`}
            </p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-rule text-left">
                  <th className="label-mono py-3 pr-2 sm:pr-3 font-normal text-muted-foreground">Fecha</th>
                  <th className="label-mono py-3 pr-2 sm:pr-3 font-normal text-muted-foreground">Concepto</th>
                  <th className="label-mono hidden py-3 pr-2 sm:pr-3 font-normal text-muted-foreground md:table-cell">Tipo</th>
                  <th className="label-mono py-3 pr-2 sm:pr-3 text-right font-normal text-muted-foreground">Importe</th>
                  <th className="py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className="border-b border-border align-top">
                    <td className="num whitespace-nowrap py-3 pr-2 sm:pr-3 font-mono text-sm">{formatDate(e.entry_date)}</td>
                    <td className="min-w-0 py-3 pr-2 sm:pr-3">
                      <span className="block">{categoryLabel(e.category)}</span>
                      {e.note && <span className="block break-words text-sm italic text-muted-foreground">{e.note}</span>}
                      {e.receipt_path && (
                        <button
                          type="button"
                          onClick={() => e.receipt_path && void openTicket(e.receipt_path)}
                          className="label-mono mt-1 block text-primary underline underline-offset-4"
                        >
                          Ver ticket
                        </button>
                      )}
                      <span className="label-mono mt-1 block text-muted-foreground md:hidden">{typeLabel(e.type)}</span>
                    </td>
                    <td className="hidden py-3 pr-2 sm:pr-3 md:table-cell">{typeLabel(e.type)}</td>
                    <td className={`num whitespace-nowrap py-3 pr-2 sm:pr-3 text-right font-display text-lg ${e.type === "ingreso" ? "text-primary" : ""}`}>
                      {e.type === "ingreso" ? "+" : "−"}
                      {eur(Number(e.amount))}
                    </td>
                    <td className="whitespace-nowrap py-2 text-right">
                      <button
                        type="button"
                        aria-label="Editar apunte"
                        onClick={() => {
                          setEditing(e);
                          setFormOpen(true);
                        }}
                        className="inline-flex h-10 w-8 items-center justify-center sm:w-10 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.25} />
                      </button>
                      <button
                        type="button"
                        aria-label="Borrar apunte"
                        onClick={() => setToDelete(e)}
                        className="inline-flex h-10 w-8 items-center justify-center sm:w-10 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.25} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-background p-4 sm:hidden">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <Button variant="outline" onClick={() => fileInput.current?.click()} className="h-14 text-base">
            Subir ticket
          </Button>
          <Button onClick={openNew} className="h-14 w-full text-lg">Nuevo apunte</Button>
        </div>
      </div>

      <Sheet open={formOpen} onOpenChange={closeForm}>
        <SheetContent side="bottom" className={`mx-auto max-h-[92vh] ${ticket && !editing ? "max-w-5xl" : "max-w-lg"} overflow-y-auto rounded-none border-t border-rule bg-background shadow-none`}>
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="font-display text-3xl font-normal">
              {editing ? <>Editar <em>apunte</em></> : <>Nuevo <em>apunte</em></>}
            </SheetTitle>
            <SheetDescription>
              {editing
                ? "Cambia lo que haga falta y guarda."
                : ticket
                  ? "Revisa lo leído del ticket y pulsa «Guardar apunte»."
                  : "Importe, tipo y categoría. La nota es opcional."}
            </SheetDescription>
          </SheetHeader>
          {formOpen && ticket?.status === "reading" && (
            <p role="status" className="py-10 text-center italic text-muted-foreground">Leyendo el ticket…</p>
          )}
          {formOpen && ticket && ticket.status !== "reading" && ticket.notice && (
            <p role="alert" className="mb-4 border-l-2 border-primary pl-3 text-sm">{ticket.notice}</p>
          )}
          {formOpen && ticket?.status !== "reading" && (
            <div className={ticket && !editing ? "grid gap-6 md:grid-cols-2" : ""}>
            {ticket && !editing && <TicketPreview file={ticket.file} />}
            <div>
            <EntryForm
              key={editing?.id ?? (ticket ? `ticket-${ticket.status}` : "nuevo")}
              {...(editing ? { entry: editing } : {})}
              {...(ticket ? { file: ticket.file } : {})}
              {...(ticket?.status === "ready" ? { prefill: ticket.prefill } : {})}
              onDone={() => closeForm(false)}
            />
            </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(undefined)}>
        <AlertDialogContent className="rounded-sm shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl font-normal">¿Borrar este apunte?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `${typeLabel(toDelete.type)} de ${eur(Number(toDelete.amount))} del ${formatDate(toDelete.entry_date)}. No se puede deshacer.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(ev) => {
                ev.preventDefault();
                if (toDelete) remove.mutate(toDelete);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "Borrando…" : "Borrar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
