-- Arregla el error "Database error creating new user" al crear usuarios.
-- El perfil se crea con nombres totalmente calificados y, si por algún motivo
-- falla, NO bloquea la creación del usuario (queda un aviso en los logs).

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
exception when others then
  raise warning 'handle_new_user (%): %', sqlstate, sqlerrm;
  return new;
end;
$$;

alter function public.handle_new_user() owner to postgres;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Crea los perfiles que falten de usuarios ya existentes.
insert into public.profiles (id, email, full_name)
select u.id, u.email, coalesce(u.raw_user_meta_data ->> 'full_name', '')
from auth.users u
on conflict (id) do nothing;
