import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/Button';
import { location } from '../content/location';
import { servicesById } from '../content/services';
import {
  cancelBooking,
  generateSlotsForDate,
  listBookingsByDate,
  listSlotsByDate,
} from '../lib/bookings';
import type { AdminBookingRow, Slot } from '../lib/bookings';
import { formatDateLong, formatTime, todayISO } from '../lib/dates';

function buildCancelMessage(booking: AdminBookingRow): string {
  const service = servicesById[booking.service_id];
  const slot = booking.slot;
  const when = slot ? `${formatDateLong(slot.date)} a las ${formatTime(slot.start_time)}` : 'tu cita programada';
  const name = booking.client?.full_name?.trim().split(/\s+/)[0] || 'Hola';
  return `Hola ${name}, te saluda ${location.name}. Lamentamos informarte que tuvimos que cancelar tu reserva${service ? ` de ${service.name}` : ''} del ${when}. Si gustas, podemos ayudarte a reagendar en otro horario. Disculpa las molestias.`;
}

function smsHref(phoneE164: string, body: string): string {
  // sms: link; body param funciona en la mayoría de móviles modernos.
  return `sms:${phoneE164}?&body=${encodeURIComponent(body)}`;
}

function waHref(phoneE164: string, body: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

export function AdminPage() {
  const [date, setDate] = useState(todayISO());
  const [bookings, setBookings] = useState<AdminBookingRow[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Generador de slots
  const [genStart, setGenStart] = useState('10:00');
  const [genEnd, setGenEnd] = useState('19:00');
  const [genInterval, setGenInterval] = useState(40);
  const [genBusy, setGenBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [b, s] = await Promise.all([listBookingsByDate(date), listSlotsByDate(date)]);
      setBookings(b);
      setSlots(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la información.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const onFocus = () => { void load(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  const availableCount = useMemo(() => slots.filter((s) => !s.is_booked).length, [slots]);
  const bookedCount = useMemo(() => slots.filter((s) => s.is_booked).length, [slots]);

  async function handleCancel(booking: AdminBookingRow) {
    const name = booking.client?.full_name || booking.client?.phone || 'este cliente';
    const ok = window.confirm(`¿Cancelar la reserva de ${name}? Se liberará el horario.`);
    if (!ok) return;
    setBusyId(booking.id);
    setError(null);
    setNotice(null);
    try {
      await cancelBooking(booking.id, 'Cancelada por la barbería');
      setNotice('Reserva cancelada. Usa los botones de SMS o WhatsApp para avisarle al cliente.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cancelar la reserva.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleGenerateSlots() {
    setGenBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await generateSlotsForDate({
        date,
        start: genStart,
        end: genEnd,
        intervalMin: genInterval,
      });
      setNotice(created > 0 ? `Se crearon ${created} horarios para ${formatDateLong(date)}.` : 'No se crearon horarios nuevos (puede que ya existieran).');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron generar los horarios.');
    } finally {
      setGenBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="app-page">
        <div className="page-wrap" style={{ maxWidth: 980 }}>
          <p className="section__eyebrow">Administración</p>
          <h1 className="page-title">Turnos del día.</h1>
          <p className="page-lead">Revisa reservas, cancela cuando sea necesario y avisa al cliente por SMS o WhatsApp.</p>

          {error && <p className="auth-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
          {notice && <p className="auth-success" style={{ marginBottom: 16 }}>{notice}</p>}

          <div className="admin-bar">
            <div className="field admin-date">
              <label className="field__label" htmlFor="admin-date">Fecha</label>
              <input id="admin-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="admin-stats">
              <div className="stat"><span className="stat__value">{bookings.filter((b) => b.status === 'confirmed').length}</span><span className="stat__label">Confirmadas</span></div>
              <div className="stat"><span className="stat__value">{availableCount}</span><span className="stat__label">Disponibles</span></div>
              <div className="stat"><span className="stat__value">{bookedCount}</span><span className="stat__label">Ocupados</span></div>
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 16 }}>
            <p className="panel__title">Reservas · {formatDateLong(date)}</p>
            {loading ? (
              <p className="muted"><span className="loading-dot" />Cargando…</p>
            ) : bookings.length === 0 ? (
              <div className="empty-state">No hay reservas para esta fecha.</div>
            ) : (
              <div className="admin-list">
                {bookings.map((b) => {
                  const service = servicesById[b.service_id];
                  const slot = b.slot;
                  const clientName = b.client?.full_name || 'Cliente';
                  const clientPhone = b.client?.phone || '';
                  const message = buildCancelMessage(b);
                  return (
                    <article className="admin-booking" key={b.id}>
                      <div className="admin-booking__top">
                        <div>
                          <p className="admin-booking__name">{clientName}</p>
                          <div className="admin-booking__meta">
                            <div>{service?.name ?? b.service_id}{slot ? ` · ${formatTime(slot.start_time)}` : ''}</div>
                            <div>{clientPhone ? <a href={`tel:${clientPhone}`}>{clientPhone}</a> : 'Sin teléfono'}</div>
                            {b.client?.contact_email ? <div>{b.client.contact_email}</div> : null}
                          </div>
                        </div>
                        <span className={`badge ${b.status === 'confirmed' ? 'badge--ok' : b.status === 'cancelled' ? 'badge--danger' : 'badge--muted'}`}>
                          {b.status === 'confirmed' ? 'Confirmada' : b.status === 'cancelled' ? 'Cancelada' : 'Completada'}
                        </span>
                      </div>

                      {b.status === 'cancelled' && b.cancel_reason && (
                        <p className="field__hint">Motivo: {b.cancel_reason}</p>
                      )}

                      <div className="admin-booking__actions">
                        {b.status === 'confirmed' && (
                          <Button variant="danger" className="btn--sm" loading={busyId === b.id} onClick={() => void handleCancel(b)}>
                            Cancelar reserva
                          </Button>
                        )}
                        {clientPhone && (
                          <>
                            <a className="btn btn--ghost btn--sm btn--sms pressable" href={smsHref(clientPhone, message)}>
                              SMS al cliente
                            </a>
                            <a className="btn btn--ghost btn--sm btn--wa pressable" href={waHref(clientPhone, message)} target="_blank" rel="noopener noreferrer">
                              WhatsApp al cliente
                            </a>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <div className="panel">
            <p className="panel__title">Generar disponibilidad</p>
            <p className="field__hint" style={{ marginBottom: 16 }}>
              Crea slots para la fecha seleccionada ({formatDateLong(date)}). Los horarios que ya existan se conservan.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
              <div className="field">
                <label className="field__label" htmlFor="gen-start">Inicio</label>
                <input id="gen-start" className="input" type="time" value={genStart} onChange={(e) => setGenStart(e.target.value)} />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="gen-end">Fin</label>
                <input id="gen-end" className="input" type="time" value={genEnd} onChange={(e) => setGenEnd(e.target.value)} />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="gen-interval">Intervalo (min)</label>
                <input id="gen-interval" className="input" type="number" min={10} step={5} value={genInterval} onChange={(e) => setGenInterval(Number(e.target.value))} />
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <Button variant="ghost" loading={genBusy} onClick={() => void handleGenerateSlots()}>Generar horarios</Button>
            </div>
          </div>

          <div className="warn-note" style={{ marginTop: 16 }}>
            <strong>Nota:</strong> el rol admin se asigna manualmente por SQL/CLI. Para promover un usuario: <code>UPDATE public.profiles SET role='admin' WHERE phone='+52...';</code>
          </div>
        </div>
      </main>
    </>
  );
}
