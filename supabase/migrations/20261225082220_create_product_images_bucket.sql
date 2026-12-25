
-- Product image support (admin only)
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS image_url text;

-- Create product images bucket
INSERT INTO storage.buckets
(id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Remove old policies
DROP POLICY IF EXISTS "product_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_update" ON storage.objects;
DROP POLICY IF EXISTS "product_images_delete" ON storage.objects;

-- ADMIN ONLY: Upload
CREATE POLICY "product_images_insert"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
  AND (metadata->>'mimetype') IN
    ('image/jpeg','image/png','image/webp','image/gif')
  AND COALESCE((metadata->>'size')::bigint, 0) <= 5242880
  AND (SELECT public.is_admin())
);

-- ADMIN ONLY: Update
CREATE POLICY "product_images_update"
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
  AND (SELECT public.is_admin())
)
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
  AND (metadata->>'mimetype') IN
    ('image/jpeg','image/png','image/webp','image/gif')
  AND COALESCE((metadata->>'size')::bigint, 0) <= 5242880
  AND (SELECT public.is_admin())
);

-- ADMIN ONLY: Delete
CREATE POLICY "product_images_delete"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'products'
  AND (SELECT public.is_admin())
);
