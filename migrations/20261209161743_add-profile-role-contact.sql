-- Perfil: rol (cliente/admin) y email de contacto opcional.
-- El rol admin se asigna manualmente por SQL/CLI (nunca desde la app).

alter table public.profiles
  add column if not exists role text not null default 'client',
  add column if not exists contact_email text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('client', 'admin'));
  end if;
end $$;

comment on column public.profiles.role is 'Rol de acceso: client | admin. Admin se asigna manualmente.';
comment on column public.profiles.contact_email is 'Email real opcional de contacto (no se usa para login).';

-- Helper para RLS: evita recursión al consultar profiles desde policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Permitir que admin lea todos los perfiles (para ver nombre/teléfono del cliente en reservas).
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  to authenticated
  using (public.is_admin());
