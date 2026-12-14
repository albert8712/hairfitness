import { services } from '../content/services';
import type { GalleryTag } from '../content/services';

type Props = {
  onViewGallery: (tag: GalleryTag) => void;
};

export function ServicesSection({ onViewGallery }: Props) {
  return (
    <section className="section" id="servicios" aria-labelledby="servicios-title">
      <div className="container">
        <div className="section__head">
          <p className="section__eyebrow">Servicios</p>
          <h2 className="section__title" id="servicios-title">
            Lo esencial,
            <br />
            bien hecho.
          </h2>
          <p className="section__lead">
            Cada servicio incluye atención personalizada. Elige el tuyo y reserva en el horario que mejor te quede.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service) => (
            <article className="service-card" key={service.id}>
              <div className="service-card__media">
                <img
                  src={service.imageSrc}
                  alt={service.imageAlt}
                  loading="lazy"
                  decoding="async"
                  width={1200}
                  height={900}
                />
              </div>
              <div className="service-card__body">
                <div className="service-card__top">
                  <h3 className="service-card__name">{service.name}</h3>
                  <p className="service-card__price">{service.priceLabel}</p>
                </div>
                <p className="service-card__desc">{service.shortDescription}</p>
                <div className="service-card__footer">
                  <span className="service-card__duration">{service.durationMin} min</span>
                  <button
                    type="button"
                    className="link-btn pressable"
                    onClick={() => onViewGallery(service.galleryTag)}
                  >
                    Ver en galería <span className="link-btn__arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
