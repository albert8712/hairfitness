-- Slots de disponibilidad para reservas.
-- Un slot representa un bloque horario reservable. is_booked se marca al reservar.

create table if not exists public.availability_slots (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  start_time  time not null,
  end_time    time not null,
  is_booked   boolean not null default false,
  created_at  timestamptz not null default now(),
  constraint availability_slots_time_check check (end_time > start_time),
  constraint availability_slots_unique unique (date, start_time)
);

comment on table public.availability_slots is 'Bloques horarios disponibles para reservar.';

create index if not exists availability_slots_date_idx
  on public.availability_slots (date, start_time);

alter table public.availability_slots enable row level security;

-- Lectura para usuarios autenticados (para ver disponibilidad).
revoke all on public.availability_slots from anon, authenticated;
grant select on public.availability_slots to authenticated;
grant insert, update, delete on public.availability_slots to authenticated;

drop policy if exists "slots_select_authenticated" on public.availability_slots;
create policy "slots_select_authenticated"
  on public.availability_slots for select
  to authenticated
  using (true);

-- Solo admin gestiona slots (generar disponibilidad / liberar por cancelación).
drop policy if exists "slots_insert_admin" on public.availability_slots;
create policy "slots_insert_admin"
  on public.availability_slots for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "slots_update_admin" on public.availability_slots;
create policy "slots_update_admin"
  on public.availability_slots for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "slots_delete_admin" on public.availability_slots;
create policy "slots_delete_admin"
  on public.availability_slots for delete
  to authenticated
  using (public.is_admin());

-- El cliente necesita poder marcar un slot como reservado al crear su booking.
-- Lo hacemos via función RPC atómica (ver migración de bookings) para evitar carreras.
