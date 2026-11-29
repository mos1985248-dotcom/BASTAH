-- Run only in the intended Supabase project before enabling guest bank transfer.
-- Private, no public read policy: the authenticated order-owner/admin route mediates access.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('bastah-order-proofs', 'bastah-order-proofs', false, 4194304, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;
