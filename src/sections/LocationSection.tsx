import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { location } from '../content/location';

export function LocationSection() {
  const { user } = useAuth();
  const waText = encodeURIComponent(
    `Hola ${location.name}, me gustaría agendar un turno. ¿Tienen disponibilidad?`,
  );

  return (
    <section className="section" id="ubicacion" aria-labelledby="ubicacion-title">
      <div className="container">
        <div className="section__head">
          <p className="section__eyebrow">Ubicación y contacto</p>
          <h2 className="section__title" id="ubicacion-title">
            Pasa por aquí.
          </h2>
          <p className="section__lead">
            Buena conversación, buen corte. Escríbenos o reserva tu turno en línea.
          </p>
        </div>

        <div className="location-grid">
          <div className="location-card">
            <div className="location-block">
              <span className="location-label">Dirección</span>
              <p className="location-value">
                {location.addressLine}
                <br />
                {location.city}
              </p>
            </div>

            <div className="location-block">
              <span className="location-label">Horario</span>
              <div className="hours-list">
                {location.hours.map((h) => (
                  <div className="hours-row" key={h.days}>
                    <span>{h.days}</span>
                    <strong>{h.closed ? 'Cerrado' : `${h.open} – ${h.close}`}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="location-block">
              <span className="location-label">Contacto</span>
              <p className="location-value">
                <a href={`tel:${location.phoneE164}`}>{location.phoneDisplay}</a>
                <br />
                <a href={`mailto:${location.email}`}>{location.email}</a>
              </p>
            </div>

            <div className="location-actions">
              <a
                className="btn btn--primary pressable"
                href={`https://wa.me/${location.whatsappE164}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <Link className="btn btn--ghost pressable" to={user ? '/reservar' : '/entrar?next=/reservar'}>
                Reservar turno
              </Link>
            </div>
          </div>

          <div className="map-wrap">
            <iframe
              title={`Mapa de ${location.name}`}
              src={location.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
