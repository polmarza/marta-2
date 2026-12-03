import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RECEIPT_TYPES, type ReceiptReading } from "@/lib/receipts";

const input = z.object({
  dataUrl: z.string().startsWith("data:").max(14_500_000),
  mime: z.enum(RECEIPT_TYPES),
  filename: z.string().max(200),
});

export const readReceiptFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; reading: ReceiptReading } | { ok: false }> => {
    const { readReceipt } = await import("@/lib/receipts.server");
    try {
      return { ok: true, reading: await readReceipt(data.dataUrl, data.mime, data.filename) };
    } catch (err) {
      console.error("readReceipt failed", err);
      return { ok: false };
    }
  });
