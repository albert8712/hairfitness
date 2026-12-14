import { insforge } from './insforge';
import type { ServiceId } from '../content/services';

export type Slot = {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_booked: boolean;
};

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export type Booking = {
  id: string;
  client_id: string;
  service_id: ServiceId;
  slot_id: string;
  status: BookingStatus;
  cancel_reason: string | null;
  cancelled_at: string | null;
  created_at: string;
};

export type BookingWithSlot = Booking & {
  slot: Pick<Slot, 'date' | 'start_time' | 'end_time'> | null;
};

export type AdminBookingRow = Booking & {
  slot: Pick<Slot, 'date' | 'start_time' | 'end_time'> | null;
  client: { id: string; full_name: string | null; phone: string; contact_email: string | null } | null;
};

function unwrap<T>(result: { data: T | null; error: { message?: string } | null }): T {
  if (result.error) throw new Error(result.error.message || 'Error inesperado.');
  return result.data as T;
}

export async function listAvailableSlots(date: string): Promise<Slot[]> {
  const res = await insforge.database
    .from('availability_slots')
    .select('id, date, start_time, end_time, is_booked')
    .eq('date', date)
    .eq('is_booked', false)
    .order('start_time', { ascending: true });
  return unwrap(res) ?? [];
}

export async function listSlotsByDate(date: string): Promise<Slot[]> {
  const res = await insforge.database
    .from('availability_slots')
    .select('id, date, start_time, end_time, is_booked')
    .eq('date', date)
    .order('start_time', { ascending: true });
  return unwrap(res) ?? [];
}

export async function createBooking(serviceId: ServiceId, slotId: string): Promise<Booking> {
  const res = await insforge.database.rpc('create_booking', {
    p_service_id: serviceId,
    p_slot_id: slotId,
  });
  return unwrap(res) as Booking;
}

export async function listMyBookings(): Promise<BookingWithSlot[]> {
  const res = await insforge.database
    .from('bookings')
    .select('id, client_id, service_id, slot_id, status, cancel_reason, cancelled_at, created_at, slot:availability_slots(date, start_time, end_time)')
    .order('created_at', { ascending: false });
  return (unwrap(res) ?? []) as unknown as BookingWithSlot[];
}

export async function listBookingsByDate(date: string): Promise<AdminBookingRow[]> {
  // Traemos reservas y filtramos por fecha del slot en cliente para simplicidad.
  // (volumen pequeño: barbería local)
  const res = await insforge.database
    .from('bookings')
    .select(
      'id, client_id, service_id, slot_id, status, cancel_reason, cancelled_at, created_at, slot:availability_slots!inner(date, start_time, end_time), client:profiles(id, full_name, phone, contact_email)',
    )
    .eq('slot.date', date)
    .order('created_at', { ascending: false });
  return (unwrap(res) ?? []) as unknown as AdminBookingRow[];
}

export async function cancelBooking(bookingId: string, reason?: string): Promise<Booking> {
  const res = await insforge.database.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_reason: reason ?? null,
  });
  return unwrap(res) as Booking;
}

export async function generateSlotsForDate(params: {
  date: string;
  start: string; // "10:00"
  end: string;   // "20:00"
  intervalMin: number;
}): Promise<number> {
  const { date, start, end, intervalMin } = params;
  const slots: { date: string; start_time: string; end_time: string }[] = [];
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const toHHMM = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  for (let t = toMin(start); t + intervalMin <= toMin(end); t += intervalMin) {
    slots.push({ date, start_time: toHHMM(t), end_time: toHHMM(t + intervalMin) });
  }
  if (slots.length === 0) return 0;
  const res = await insforge.database
    .from('availability_slots')
    .insert(slots)
    .select('id');
  // Si hay conflicto por unique (ya existen), insert fallará completo; manejamos con upsert-like fallback.
  if (res.error) {
    // Intento uno por uno ignorando duplicados para ser tolerante.
    let created = 0;
    for (const slot of slots) {
      const r = await insforge.database.from('availability_slots').insert([slot]).select('id');
      if (!r.error) created += (r.data?.length ?? 0);
    }
    return created;
  }
  return (res.data?.length ?? 0) as number;
}
