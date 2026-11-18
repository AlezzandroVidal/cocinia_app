-- Imágenes de la carta: lectura pública; escritura del admin en la carpeta <restaurant_id>/

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "menu images admin insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'menu-images'
    and (storage.foldername(name))[1] = public.current_restaurant_id()::text
    and public.current_role_name() = 'admin'
  );

create policy "menu images admin update" on storage.objects for update to authenticated
  using (
    bucket_id = 'menu-images'
    and (storage.foldername(name))[1] = public.current_restaurant_id()::text
    and public.current_role_name() = 'admin'
  );

create policy "menu images admin delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'menu-images'
    and (storage.foldername(name))[1] = public.current_restaurant_id()::text
    and public.current_role_name() = 'admin'
  );
