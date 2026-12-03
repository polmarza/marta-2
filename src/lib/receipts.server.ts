import { streamResponse } from "@lovable.dev/ai-gateway";
import { CATEGORIES } from "@/lib/entries";
import { sanitizeReading, type ReceiptMime } from "@/lib/receipts";

const PROMPT = `Eres un lector de tickets y facturas españoles. Mira el archivo y devuelve:
- is_receipt: true solo si es un ticket, recibo o factura de compra.
- concept: concepto corto (máx. 6 palabras), p. ej. el comercio o lo comprado.
- date: fecha de la compra en formato YYYY-MM-DD.
- total: importe total final con IVA incluido, en euros, como número.
- category: una de ${CATEGORIES.map((c) => `"${c.value}" (${c.label})`).join(", ")}.
Si un dato no se lee con claridad, devuelve null en ese campo. No inventes ni deduzcas datos que no aparezcan.`;

export async function readReceipt(dataUrl: string, mime: ReceiptMime, filename: string) {
  const fileContent =
    mime === "application/pdf"
      ? ({ type: "input_file", file_data: dataUrl, filename } as const)
      : ({ type: "input_image", image_url: dataUrl, detail: "high" } as const);
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    input: [{ role: "user", content: [{ type: "input_text", text: PROMPT }, fileContent] }],
    text: {
      format: {
        type: "json_schema",
        name: "receipt",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["is_receipt", "concept", "date", "total", "category"],
          properties: {
            is_receipt: { type: "boolean" },
            concept: { type: ["string", "null"] },
            date: { type: ["string", "null"] },
            total: { type: ["number", "null"] },
            category: { type: ["string", "null"], enum: [...CATEGORIES.map((c) => c.value), null] },
          },
        },
      },
    },
  });
  let text = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") text += ev.delta;
  }
  return sanitizeReading(JSON.parse(text));
}
