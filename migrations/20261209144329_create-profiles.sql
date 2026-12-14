-- ============================================================================
-- hairfitness · perfiles de usuario con identidad por teléfono
-- ============================================================================
-- InsForge no ofrece auth nativa por teléfono, así que la app usa el número
-- E.164 como identificador y lo mapea a un email sintético interno
-- (<digitos>@phone.hairfitness.local). Esta tabla guarda los datos visibles
-- del usuario y es la fuente de verdad del número.
--
-- Acceso: cada usuario autenticado solo puede leer/crear/editar su propia fila.

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  phone       text not null,
  full_name   text,
  avatar_url  text,
  locale      text not null default 'es',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_phone_e164 check (phone ~ '^\+[1-9][0-9]{6,14}$')
);

comment on table public.profiles is
  'Perfil público de cada usuario. El teléfono (E.164) es el identificador de acceso.';

create unique index if not exists profiles_phone_key on public.profiles (phone);

alter table public.profiles enable row level security;

-- El rol anon no necesita acceso. Los usuarios autenticados solo operan su fila.
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Mantiene updated_at al día en cada edición de perfil.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row
  execute function public.touch_updated_at();
