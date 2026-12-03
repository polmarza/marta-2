import { useEffect, useState } from "react";

export function TicketPreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  if (!url) return null;
  const isPdf = file.type === "application/pdf";
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Ticket original</figcaption>
      <div className="border border-rule bg-card">
        {isPdf ? (
          <iframe src={url} title="Ticket original" className="h-[40vh] w-full md:h-[70vh]" />
        ) : (
          <img src={url} alt="Ticket original" className="mx-auto max-h-[40vh] w-auto object-contain md:max-h-[70vh]" />
        )}
      </div>
    </figure>
  );
}
