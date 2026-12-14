import { useEffect, useMemo, useRef, useState } from 'react';
import { galleryItems, galleryTags } from '../content/gallery';
import type { GalleryTag } from '../content/services';

type Props = {
  activeTag: GalleryTag | 'todo';
  onTagChange: (tag: GalleryTag | 'todo') => void;
};

export function GallerySection({ activeTag, onTagChange }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const touchStartY = useRef<number | null>(null);

  const filtered = useMemo(() => {
    if (activeTag === 'todo') return galleryItems;
    return galleryItems.filter((item) => item.tags.includes(activeTag));
  }, [activeTag]);

  const openIndex = openId ? filtered.findIndex((item) => item.id === openId) : -1;
  const openItem = openIndex >= 0 ? filtered[openIndex] : null;

  useEffect(() => {
    if (!openItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null);
      if (e.key === 'ArrowRight') {
        const next = filtered[(openIndex + 1) % filtered.length];
        if (next) setOpenId(next.id);
      }
      if (e.key === 'ArrowLeft') {
        const prev = filtered[(openIndex - 1 + filtered.length) % filtered.length];
        if (prev) setOpenId(prev.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openItem, filtered, openIndex]);

  useEffect(() => {
    if (!openItem) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [openItem]);

  const close = () => setOpenId(null);
  const showPrev = () => {
    if (!filtered.length) return;
    const prev = filtered[(openIndex - 1 + filtered.length) % filtered.length];
    setOpenId(prev.id);
  };
  const showNext = () => {
    if (!filtered.length) return;
    const next = filtered[(openIndex + 1) % filtered.length];
    setOpenId(next.id);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartY.current;
    const end = e.changedTouches[0]?.clientY;
    touchStartY.current = null;
    if (start == null || end == null) return;
    // Swipe down para cerrar (gesto natural en móvil)
    if (end - start > 70) close();
  };

  return (
    <section className="section section--tight" id="galeria" aria-labelledby="galeria-title">
      <div className="container">
        <div className="section__head">
          <p className="section__eyebrow">Galería</p>
          <h2 className="section__title" id="galeria-title">
            El trabajo
            <br />
            habla.
          </h2>
          <p className="section__lead">
            Cortes, barba y detalles hechos con calma. Toca una foto para verla de cerca.
          </p>
        </div>

        <div className="gallery-filters" aria-label="Filtros de galería">
          <button
            type="button"
            className={`filter-btn pressable ${activeTag === 'todo' ? 'is-active' : ''}`}
            onClick={() => onTagChange('todo')}
          >
            Todo
          </button>
          {galleryTags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={`filter-btn pressable ${activeTag === tag.id ? 'is-active' : ''}`}
              onClick={() => onTagChange(tag.id)}
            >
              {tag.label}
            </button>
          ))}
        </div>

        <div className="gallery-grid">
          {filtered.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={`gallery-item pressable ${index === 0 ? 'gallery-item--wide' : ''}`}
              onClick={() => setOpenId(item.id)}
              aria-label={`Abrir foto: ${item.caption}`}
            >
              <img
                src={item.thumbSrc}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                width={item.width}
                height={item.height}
              />
              <span className="gallery-item__caption">{item.caption}</span>
            </button>
          ))}
        </div>
      </div>

      {openItem && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={openItem.caption}>
          <button type="button" className="modal__backdrop" aria-label="Cerrar" onClick={close} />
          <div className="modal__panel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <button type="button" className="modal__close pressable" onClick={close} aria-label="Cerrar">
              ×
            </button>
            <figure className="modal__figure">
              <img
                className="modal__img"
                src={openItem.src}
                alt={openItem.alt}
                width={openItem.width}
                height={openItem.height}
                decoding="async"
              />
              <figcaption className="modal__caption">
                {openItem.caption} <span className="muted">· {openIndex + 1}/{filtered.length}</span>
              </figcaption>
            </figure>
            <div className="modal__nav">
              <button type="button" className="btn btn--ghost btn--sm pressable" onClick={showPrev}>
                Anterior
              </button>
              <button type="button" className="btn btn--ghost btn--sm pressable" onClick={showNext}>
                Siguiente
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
