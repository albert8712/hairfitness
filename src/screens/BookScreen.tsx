import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Button } from '../components/Button';
import { useAuth } from '../auth/AuthContext';
import { services, servicesById } from '../content/services';
import type { ServiceId } from '../content/services';
import { createBooking, listAvailableSlots } from '../lib/bookings';
import type { Slot } from '../lib/bookings';
import { formatDateLong, formatTime, todayISO } from '../lib/dates';

type Step = 'service' | 'datetime' | 'confirm' | 'done';

export function BookScreen() {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('service');
  const [serviceId, setServiceId] = useState<ServiceId | null>(null);
  const [date, setDate] = useState(todayISO());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);

  const service = serviceId ? servicesById[serviceId] : null;
  const selectedSlot = slots.find((s) => s.id === slotId) ?? null;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setSlotsLoading(true);
      setError(null);
      try {
        const data = await listAvailableSlots(date);
        if (!cancelled) {
          setSlots(data);
          // si el slot seleccionado ya no está, limpiar
          setSlotId((current) => (data.some((s) => s.id === current) ? current : null));
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'No se pudo cargar la disponibilidad.');
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [date]);

  const canContinueService = !!serviceId;
  const canContinueDateTime = !!serviceId && !!slotId;

  async function handleConfirm() {
    if (!serviceId || !slotId) return;
    setBusy(true);
    setError(null);
    try {
      const booking = await createBooking(serviceId, slotId);
      setDoneId(booking.id);
      setStep('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear la reserva.');
      // refrescar slots por si alguien más lo tomó
      try { setSlots(await listAvailableSlots(date)); } catch { /* ignore */ }
    } finally {
      setBusy(false);
    }
  }

  const firstName = user?.fullName?.trim().split(/\s+/)[0];

  return (
    <>
      <Header />
      <main className="app-page">
        <div className="page-wrap">
          <p className="section__eyebrow">Reserva</p>
          <h1 className="page-title">Agenda tu turno.</h1>
          <p className="page-lead">
            {firstName ? `${firstName}, elige` : 'Elige'} el servicio y el horario que mejor te quede.
          </p>

          {error && <p className="auth-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

          {step === 'service' && (
            <div className="panel">
              <p className="panel__title">1. Servicio</p>
              <div className="choice-grid">
                {services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`choice pressable ${serviceId === s.id ? 'is-selected' : ''}`}
                    onClick={() => setServiceId(s.id)}
                  >
                    <span className="choice__radio" aria-hidden="true" />
                    <span className="choice__body">
                      <span className="choice__name">{s.name}</span>
                      <span className="choice__meta">{s.durationMin} min · {s.shortDescription}</span>
                    </span>
                    <span className="choice__price">{s.priceLabel}</span>
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Button onClick={() => setStep('datetime')} disabled={!canContinueService}>Continuar</Button>
                <Link className="btn btn--ghost pressable" to="/">Volver</Link>
              </div>
            </div>
          )}

          {step === 'datetime' && (
            <div className="panel">
              <p className="panel__title">2. Fecha y hora</p>
              <div className="field" style={{ marginBottom: 20, maxWidth: 280 }}>
                <label className="field__label" htmlFor="booking-date">Fecha</label>
                <input
                  id="booking-date"
                  className="input"
                  type="date"
                  min={todayISO()}
                  value={date}
                  onChange={(e) => { setDate(e.target.value); setSlotId(null); }}
                />
              </div>

              <p className="field__label" style={{ marginBottom: 10 }}>Horarios disponibles</p>
              {slotsLoading ? (
                <p className="muted"><span className="loading-dot" />Cargando horarios…</p>
              ) : slots.length === 0 ? (
                <div className="empty-state">
                  No hay horarios disponibles para esta fecha. Prueba con otro día.
                </div>
              ) : (
                <div className="slots-grid">
                  {slots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      className={`slot-btn pressable ${slotId === slot.id ? 'is-selected' : ''}`}
                      onClick={() => setSlotId(slot.id)}
                    >
                      {formatTime(slot.start_time)}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Button onClick={() => setStep('confirm')} disabled={!canContinueDateTime}>Continuar</Button>
                <Button variant="ghost" onClick={() => setStep('service')}>Atrás</Button>
              </div>
            </div>
          )}

          {step === 'confirm' && service && selectedSlot && (
            <div className="panel">
              <p className="panel__title">3. Confirmar</p>
              <div style={{ marginBottom: 20 }}>
                <div className="summary-row"><span>Servicio</span><strong>{service.name}</strong></div>
                <div className="summary-row"><span>Duración</span><strong>{service.durationMin} min</strong></div>
                <div className="summary-row"><span>Precio</span><strong>{service.priceLabel}</strong></div>
                <div className="summary-row"><span>Fecha</span><strong>{formatDateLong(selectedSlot.date)}</strong></div>
                <div className="summary-row"><span>Hora</span><strong>{formatTime(selectedSlot.start_time)}</strong></div>
                <div className="summary-row"><span>Nombre</span><strong>{user?.fullName || 'Cliente'}</strong></div>
              </div>
              <p className="field__hint" style={{ marginBottom: 18 }}>
                Al confirmar, tu turno queda reservado. Si necesitas cancelarlo, contacta a la barbería.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Button onClick={handleConfirm} loading={busy}>Confirmar reserva</Button>
                <Button variant="ghost" onClick={() => setStep('datetime')} disabled={busy}>Atrás</Button>
              </div>
            </div>
          )}

          {step === 'done' && service && selectedSlot && (
            <div className="panel">
              <p className="panel__title">Reserva confirmada</p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 32, lineHeight: 1.1, marginBottom: 12 }}>Te esperamos.</h2>
              <p className="page-lead" style={{ marginBottom: 20 }}>
                Tu turno para <strong style={{ color: 'var(--ink)' }}>{service.name}</strong> quedó agendado para el{' '}
                <strong style={{ color: 'var(--ink)' }}>{formatDateLong(selectedSlot.date)}</strong> a las{' '}
                <strong style={{ color: 'var(--ink)' }}>{formatTime(selectedSlot.start_time)}</strong>.
              </p>
              <div className="auth-success" style={{ marginBottom: 20 }}>
                Reserva #{doneId?.slice(0, 8).toUpperCase()} confirmada.
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="btn btn--primary pressable" to="/mis-reservas">Ver mis reservas</Link>
                <Link className="btn btn--ghost pressable" to="/">Ir al inicio</Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
