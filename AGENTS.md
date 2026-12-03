<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Backend
- entries.user_id references auth.users(id) ON DELETE CASCADE: explicit user request (overrides default no-FK rule).
- entries has no anon grants and no anon policies: data is private per user.
- No profiles table: user asked for auth.users only.

## Frontend
- Entries are read/written from the browser with the Supabase client; RLS enforces per-user access, so no server functions for CRUD.
- Signed-in app lives under src/routes/_authenticated (ssr:false gate); the ledger is /libro with month and type in the URL (?mes=YYYY-MM&tipo=).
- Money math lives in src/lib/entries.ts (summing in cents) and is covered by src/test/entries.test.ts.
- Design tokens (paper, ink, green accent, fonts, 2px radius, no shadows) live in src/styles.css; shadcn ui files were restyled to match.
- Receipts: private bucket `tickets`, path `<user_id>/<uuid>.<ext>`, stored in entries.receipt_path; storage policies scope by first folder = auth.uid(). File uploads only on save so cancelling leaves nothing.
- Receipt reading runs in src/lib/receipts.functions.ts (auth middleware, AI gateway, strict json_schema); src/lib/receipts.ts sanitizes output so unreadable fields stay empty (tested).
