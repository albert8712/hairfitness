import { location } from '../content/location';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="footer-brand">{location.name}</p>
          <p>
            {location.addressLine}, {location.city}
          </p>
          <p style={{ marginTop: 6 }}>© {year} {location.name}. Todos los derechos reservados.</p>
        </div>
        <div className="footer-social" aria-label="Redes sociales">
          {location.social.instagram && (
            <a href={location.social.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
          {location.social.facebook && (
            <a href={location.social.facebook} target="_blank" rel="noopener noreferrer">
              Facebook
            </a>
          )}
          {location.social.tiktok && (
            <a href={location.social.tiktok} target="_blank" rel="noopener noreferrer">
              TikTok
            </a>
          )}
          <a href={`tel:${location.phoneE164}`}>Llamar</a>
        </div>
      </div>
    </footer>
  );
}
