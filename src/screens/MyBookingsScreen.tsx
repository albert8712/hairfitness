import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { useAuth } from '../auth/AuthContext';
import { listMyBookings } from '../lib/bookings';
import type { BookingWithSlot } from '../lib/bookings';
import { servicesById } from '../content/services';
import { formatDateLong, formatTime } from '../lib/dates';

export function MyBookingsScreen() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingWithSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBookings(await listMyBookings());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar tus reservas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // refrescar al volver a la pestaña
  useEffect(() => {
    const onFocus = () => { void load(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  return (
    <>
      <Header />
      <main className="app-page">
        <div className="page-wrap">
          <p className="section__eyebrow">Mi cuenta</p>
          <h1 className="page-title">Mis reservas.</h1>
          <p className="page-lead">
            {user?.fullName ? `${user.fullName.split(/\s+/)[0]}, aquí` : 'Aquí'} puedes ver el estado de tus turnos.
          </p>

          <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
            <Link className="btn btn--primary pressable" to="/reservar">Reservar turno</Link>
            <button type="button" className="btn btn--ghost pressable" onClick={() => void load()}>Actualizar</button>
          </div>

          {error && <p className="auth-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

          {loading ? (
            <p className="muted"><span className="loading-dot" />Cargando reservas…</p>
          ) : bookings.length === 0 ? (
            <div className="empty-state">
              Aún no tienes reservas. Cuando agendes un turno, aparecerá aquí.
            </div>
          ) : (
            <div>
              {bookings.map((b) => {
                const service = servicesById[b.service_id];
                const slot = b.slot;
                return (
                  <article className="booking-card" key={b.id}>
                    <div className="booking-card__top">
                      <div>
                        <h2 className="booking-card__service">{service?.name ?? b.service_id}</h2>
                        <p className="booking-card__when">
                          {slot ? (
                            <>
                              {formatDateLong(slot.date)} · {formatTime(slot.start_time)}
                            </>
                          ) : (
                            'Horario no disponible'
                          )}
                        </p>
                        {service && <p className="booking-card__when">{service.durationMin} min · {service.priceLabel}</p>}
                      </div>
                      <span className={`badge ${b.status === 'confirmed' ? 'badge--ok' : b.status === 'cancelled' ? 'badge--danger' : 'badge--muted'}`}>
                        {b.status === 'confirmed' ? 'Confirmada' : b.status === 'cancelled' ? 'Cancelada' : 'Completada'}
                      </span>
                    </div>
                    {b.status === 'cancelled' && (
                      <p className="auth-error" style={{ marginTop: 8 }}>
                        Esta reserva fue cancelada por la barbería.
                        {b.cancel_reason ? ` Motivo: ${b.cancel_reason}` : ''}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
