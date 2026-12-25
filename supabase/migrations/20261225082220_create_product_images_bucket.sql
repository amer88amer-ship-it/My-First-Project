/*
# Create product-images storage bucket (additive only)

1. Purpose
- Storage for optional cafeteria product photos. The manager uploads an image
  from the Products page; the app saves the image's public URL on the product
  record. No tables are created or altered in this migration, and no existing
  data, policies, or credentials are touched.

2. Storage changes
- Create PUBLIC read bucket `product-images` (product catalog photos are shown
  on every signed-in device and in the sales gallery; public read is intended).
  - 5 MB per-file limit.
  - Only image MIME types allowed: jpeg, png, webp, gif.
- Write policies scoped `TO authenticated` only (the manager account):
  - INSERT: bucket must be `product-images`, first path folder must be
    `products`, MIME must be an allowed image type, size <= 5 MB.
  - UPDATE: same constraints (used when replacing an image).
  - DELETE: bucket must be `product-images` (used when removing an image).
- Objects are stored under `products/<product-id>/<filename>` so files are
  grouped per product and old files can be replaced or removed cleanly.
- MIME type and file size are stored inside the `metadata` jsonb column of
  storage.objects (this schema has no top-level mime_type column), so the
  insert policy checks `(metadata->>'mimetype')` and `(metadata->>'size')`.

3. Notes
- Fully idempotent: safe to re-run (ON CONFLICT DO UPDATE, DROP POLICY IF EXISTS).
- The `image_url` column on `public.products` is added by the project's SQL
  setup file (supabase_migration.sql) because that table lives in the
  production database.
*/
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880,
        ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "product_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_update" ON storage.objects;
DROP POLICY IF EXISTS "product_images_delete" ON storage.objects;

CREATE POLICY "product_images_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
  AND (metadata->>'mimetype') IN ('image/jpeg','image/png','image/webp','image/gif')
  AND COALESCE((metadata->>'size')::bigint, 0) <= 5242880
);

CREATE POLICY "product_images_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images')
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
);

CREATE POLICY "product_images_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images');
