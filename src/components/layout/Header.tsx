import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { location } from '../../content/location';

export function Header() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [routeLocation.pathname, routeLocation.hash]);

  const goToBooking = () => {
    navigate(user ? '/reservar' : '/entrar?next=/reservar');
  };

  const navItems = [
    { label: 'Servicios', href: '/#servicios' },
    { label: 'Galería', href: '/#galeria' },
    { label: 'Ubicación', href: '/#ubicacion' },
  ];

  return (
    <header className={`site-header ${scrolled || menuOpen ? 'is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link className="brand pressable" to="/" aria-label={`Inicio - ${location.name}`}>
          <span className="brand__mark" aria-hidden="true">
            {location.shortName.slice(0, 1).toUpperCase()}
          </span>
          <span className="brand__name">
            <span className="brand__name-full">{location.name.split(' ')[0]} </span>
            <span className="brand__name-accent">{location.name.split(' ').slice(1).join(' ') || location.shortName}</span>
          </span>
        </Link>

        <nav className="header-nav" aria-label="Principal">
          {navItems.map((item) => (
            <a key={item.href} className="nav-link" href={item.href}>
              {item.label}
            </a>
          ))}
          {user && (
            <NavLink className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} to="/mis-reservas">
              Mis reservas
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} to="/admin">
              Admin
            </NavLink>
          )}
        </nav>

        <div className="header-actions">
          {!user ? (
            <Link className="icon-link" to="/entrar">
              Entrar
            </Link>
          ) : null}
          <button type="button" className="btn btn--primary btn--sm pressable header-cta" onPointerDown={(e) => e.preventDefault()} onClick={goToBooking}>
            Reservar
          </button>
          <button
            type="button"
            className="icon-link header-menu-btn"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? 'Cerrar' : 'Menú'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-nav" aria-label="Menú móvil">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
          <Link to={user ? '/reservar' : '/entrar?next=/reservar'}>Reservar turno</Link>
          {user ? <Link to="/mis-reservas">Mis reservas</Link> : <Link to="/entrar">Entrar</Link>}
          {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        </nav>
      )}
    </header>
  );
}
