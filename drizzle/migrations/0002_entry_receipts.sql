ALTER TABLE public.entries ADD COLUMN receipt_path text;

CREATE POLICY "Users upload own tickets" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'tickets' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users read own tickets" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'tickets' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users delete own tickets" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'tickets' AND (storage.foldername(name))[1] = (select auth.uid())::text);