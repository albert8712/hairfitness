import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { location } from '../content/location';

export function HeroSection() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0];

  return (
    <section className="hero" id="inicio">
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__bg-mark">{location.shortName.slice(0, 1).toUpperCase()}</div>
      </div>

      <div className="hero__inner">
        <p className="hero__eyebrow">{location.name}</p>

        {user && (
          <p className="hero__greeting">
            Hola, <strong>{firstName || 'bienvenido'}</strong>. Tu próxima cita está a un toque.
          </p>
        )}

        <h1 className="hero__title">
          Corte preciso.
          <br />
          <em>Estilo propio.</em>
        </h1>

        <p className="hero__lead">{location.description}</p>

        <div className="hero__actions">
          <Link className="btn btn--primary pressable" to={user ? '/reservar' : '/entrar?next=/reservar'}>
            Reservar turno
          </Link>
          <a className="btn btn--ghost pressable" href="#servicios">
            Ver servicios
          </a>
        </div>

        <div className="hero__meta" aria-label="Información rápida">
          <span>
            <span className="dot" aria-hidden="true" />
            {location.addressLine}
          </span>
          <span>
            <span className="dot" aria-hidden="true" />
            {location.city}
          </span>
          <span>
            <span className="dot" aria-hidden="true" />
            Atención con cita
          </span>
        </div>
      </div>
    </section>
  );
}
