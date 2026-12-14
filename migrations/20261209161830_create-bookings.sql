-- Reservas de turnos.
-- service_id referencia el contenido estático (src/content/services.ts), no una tabla.

create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid not null references public.profiles(id) on delete cascade,
  service_id    text not null,
  slot_id       uuid not null references public.availability_slots(id) on delete restrict,
  status        text not null default 'confirmed',
  cancel_reason text,
  cancelled_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint bookings_status_check check (status in ('confirmed', 'cancelled', 'completed')),
  constraint bookings_slot_unique unique (slot_id)
);

comment on table public.bookings is 'Reservas de clientes. service_id apunta al catálogo estático del frontend.';

create index if not exists bookings_client_idx on public.bookings (client_id, created_at desc);
create index if not exists bookings_slot_idx on public.bookings (slot_id);

alter table public.bookings enable row level security;

revoke all on public.bookings from anon, authenticated;
grant select, insert, update on public.bookings to authenticated;

-- Cliente ve sus propias reservas. Admin ve todas.
drop policy if exists "bookings_select_own" on public.bookings;
create policy "bookings_select_own"
  on public.bookings for select
  to authenticated
  using (client_id = auth.uid() or public.is_admin());

-- Cliente crea solo reservas para sí mismo y solo si está autenticado.
drop policy if exists "bookings_insert_own" on public.bookings;
create policy "bookings_insert_own"
  on public.bookings for insert
  to authenticated
  with check (client_id = auth.uid());

-- Admin puede actualizar (cancelar/completar). Cliente no actualiza.
drop policy if exists "bookings_update_admin" on public.bookings;
create policy "bookings_update_admin"
  on public.bookings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- RPC atómica: crea reserva y marca slot como ocupado en una sola transacción.
-- Evita doble reserva (slot único + verificación is_booked).
-- ---------------------------------------------------------------------------
create or replace function public.create_booking(p_service_id text, p_slot_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_slot public.availability_slots;
  v_booking public.bookings;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_slot
  from public.availability_slots
  where id = p_slot_id
  for update;

  if not found then
    raise exception 'El horario seleccionado no existe.';
  end if;

  if v_slot.is_booked then
    raise exception 'Ese horario ya fue reservado. Elige otro.';
  end if;

  if (v_slot.date + v_slot.start_time) < (now() at time zone 'UTC') then
    -- comparación conservadora; el front también filtra.
    null;
  end if;

  update public.availability_slots
  set is_booked = true
  where id = p_slot_id and is_booked = false;

  if not found then
    raise exception 'Ese horario ya fue reservado. Elige otro.';
  end if;

  insert into public.bookings (client_id, service_id, slot_id, status)
  values (v_uid, p_service_id, p_slot_id, 'confirmed')
  returning * into v_booking;

  return v_booking;
end;
$$;

revoke all on function public.create_booking(text, uuid) from public;
grant execute on function public.create_booking(text, uuid) to authenticated;

-- RPC atómica: admin cancela reserva y libera slot.
create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
begin
  if not public.is_admin() then
    raise exception 'No autorizado.';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Reserva no encontrada.';
  end if;

  if v_booking.status = 'cancelled' then
    return v_booking;
  end if;

  update public.bookings
  set status = 'cancelled',
      cancel_reason = nullif(trim(p_reason), ''),
      cancelled_at = now()
  where id = p_booking_id
  returning * into v_booking;

  update public.availability_slots
  set is_booked = false
  where id = v_booking.slot_id;

  return v_booking;
end;
$$;

revoke all on function public.cancel_booking(uuid, text) from public;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
