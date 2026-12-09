DROP POLICY "School photos are publicly visible" ON storage.objects;

CREATE POLICY "Visitors can download published school photos" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'school-photos'
    AND EXISTS (
      SELECT 1 FROM public.gallery_photos
      WHERE gallery_photos.storage_path = storage.objects.name
        AND gallery_photos.is_published = true
    )
  );

CREATE POLICY "Staff can view all school photo files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'school-photos' AND public.has_role(auth.uid(), 'admin'));