-- La API de Storage necesita SELECT para borrar, reemplazar o listar objetos
create policy "menu images admin select" on storage.objects for select to authenticated
  using (
    bucket_id = 'menu-images'
    and (storage.foldername(name))[1] = public.current_restaurant_id()::text
    and public.current_role_name() = 'admin'
  );
