import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  CATEGORIES,
  eur,
  formatDate,
  ENTRY_TYPES,
  NOTE_MAX,
  parseAmount,
  todayISO,
  type Entry,
  type EntryType,
} from "@/lib/entries";

const fieldClass =
  "h-12 w-full rounded-sm border border-input bg-transparent px-3 text-lg outline-hidden focus-visible:border-primary";

export type EntryPrefill = { amount?: number | null; date?: string | null; category?: string | null; note?: string | null };

type Values = {
  amount: number;
  entry_date: string;
  type: EntryType;
  category: string;
  note: string | null;
};

export function EntryForm({
  entry,
  prefill,
  file,
  onDone,
}: {
  entry?: Entry;
  prefill?: EntryPrefill;
  file?: File;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState(
    entry ? String(entry.amount).replace(".", ",") : prefill?.amount ? prefill.amount.toFixed(2).replace(".", ",") : "",
  );
  const [date, setDate] = useState(entry?.entry_date ?? (prefill ? (prefill.date ?? "") : todayISO()));
  const [type, setType] = useState<EntryType>((entry?.type as EntryType | undefined) ?? "gasto");
  const [category, setCategory] = useState(entry?.category ?? prefill?.category ?? "");
  const [note, setNote] = useState(entry?.note ?? prefill?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicate, setDuplicate] = useState<Values | null>(null);

  const save = useMutation({
    mutationFn: async (values: Values) => {
      if (entry) {
        const { error } = await supabase.from("entries").update(values).eq("id", entry.id);
        if (error) throw error;
        return;
      }
      let receipt_path: string | null = null;
      if (file) {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) throw new Error("no session");
        const ext = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
        receipt_path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("tickets").upload(receipt_path, file, { contentType: file.type });
        if (up.error) throw up.error;
      }
      const { error } = await supabase.from("entries").insert({ ...values, receipt_path });
      if (error) {
        if (receipt_path) await supabase.storage.from("tickets").remove([receipt_path]);
        throw error;
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["entries"] });
      toast.success(entry ? "Apunte actualizado" : "Apunte guardado");
      onDone();
    },
    onError: () => toast.error("No se ha podido guardar. Revisa la conexión y vuelve a probar."),
  });

  async function submitChecked(values: Values) {
    if (file && !entry) {
      const { data, error } = await supabase
        .from("entries")
        .select("id")
        .eq("entry_date", values.entry_date)
        .eq("amount", values.amount)
        .limit(1);
      if (!error && data.length > 0) {
        setDuplicate(values);
        return;
      }
    }
    save.mutate(values);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    const n = parseAmount(amount);
    if (n === null) next["amount"] = "Escribe un importe mayor que 0, con dos decimales como mucho.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) next["date"] = "Elige una fecha.";
    if (!category) next["category"] = "Elige una categoría.";
    if (note.length > NOTE_MAX) next["note"] = `La nota no puede pasar de ${NOTE_MAX} caracteres.`;
    setErrors(next);
    if (Object.keys(next).length || n === null) return;
    void submitChecked({
      amount: n,
      entry_date: date,
      type,
      category,
      note: note.trim() ? note.trim() : null,
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <fieldset>
        <legend className="label-mono text-muted-foreground">Tipo</legend>
        <div className="mt-2 grid grid-cols-3 border border-input">
          {ENTRY_TYPES.map((t, i) => (
            <label
              key={t.value}
              className={`flex h-12 cursor-pointer items-center justify-center text-base has-focus-visible:outline-2 has-focus-visible:outline-ring ${i > 0 ? "border-l border-input" : ""} ${type === t.value ? "bg-foreground text-background" : ""}`}
            >
              <input
                type="radio"
                name="type"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="amount" className="label-mono text-muted-foreground">Importe (€)</label>
        <input
          id="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-invalid={!!errors["amount"]}
          className={`mt-2 ${fieldClass} num text-right font-display text-3xl`}
        />
        {errors["amount"] && <p className="mt-1 text-sm text-destructive">{errors["amount"]}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="date" className="label-mono text-muted-foreground">Fecha</label>
          <input
            id="date"
            type="date"
            lang="es-ES"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`mt-2 ${fieldClass} text-base`}
          />
          {errors["date"] && <p className="mt-1 text-sm text-destructive">{errors["date"]}</p>}
        </div>
        <div>
          <label htmlFor="category" className="label-mono text-muted-foreground">Categoría</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-invalid={!!errors["category"]}
            className={`mt-2 ${fieldClass} text-base`}
          >
            <option value="" disabled>Elige…</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          {errors["category"] && (
            <p className="mt-1 text-sm text-destructive">{errors["category"]}</p>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="note" className="label-mono text-muted-foreground">Nota (opcional)</label>
          <span className={`label-mono num ${note.length > NOTE_MAX ? "text-destructive" : "text-muted-foreground"}`}>
            {note.length}/{NOTE_MAX}
          </span>
        </div>
        <textarea
          id="note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-2 w-full rounded-sm border border-input bg-transparent px-3 py-2 text-base outline-hidden focus-visible:border-primary"
        />
        {errors["note"] && <p className="mt-1 text-sm text-destructive">{errors["note"]}</p>}
      </div>

      {duplicate && (
        <div role="alert" className="border border-rule p-4">
          <p>
            Ya tienes un apunte del {formatDate(duplicate.entry_date)} por {eur(duplicate.amount)}. ¿Puede ser el mismo ticket?
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" onClick={() => setDuplicate(null)}>
              Revisar
            </Button>
            <Button
              type="button"
              disabled={save.isPending}
              onClick={() => {
                save.mutate(duplicate);
                setDuplicate(null);
              }}
            >
              Guardar igualmente
            </Button>
          </div>
        </div>
      )}

      <Button type="submit" disabled={save.isPending || !!duplicate} className="h-14 w-full text-lg">
        {save.isPending ? "Guardando…" : entry ? "Guardar cambios" : "Guardar apunte"}
      </Button>
    </form>
  );
}
