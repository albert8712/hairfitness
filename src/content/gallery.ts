import type { GalleryTag } from './services';

/**
 * CONTENIDO ESTÁTICO — Galería.
 * EDITAR: reemplaza las imágenes en /public/gallery/ y actualiza este listado.
 * Usa thumbnails (thumb) + imagen completa (src) para carga rápida.
 */
export type GalleryItem = {
  id: string;
  src: string; // imagen completa
  thumbSrc: string; // thumbnail (carga en grid)
  alt: string;
  caption: string;
  tags: GalleryTag[];
  width: number; // dimensiones reales (evita CLS)
  height: number;
};

export const galleryItems: GalleryItem[] = [
  {
    id: 'corte-01',
    src: '/gallery/corte-01.webp',
    thumbSrc: '/gallery/corte-01-thumb.webp',
    alt: 'Corte fade con textura en la parte superior',
    caption: 'Fade medio + textura',
    tags: ['cortes'],
    width: 1200,
    height: 1500,
  },
  {
    id: 'corte-02',
    src: '/gallery/corte-02.webp',
    thumbSrc: '/gallery/corte-02-thumb.webp',
    alt: 'Corte clásico peinado hacia atrás',
    caption: 'Clásico con volumen',
    tags: ['cortes'],
    width: 1200,
    height: 1500,
  },
  {
    id: 'barba-01',
    src: '/gallery/barba-01.webp',
    thumbSrc: '/gallery/barba-01-thumb.webp',
    alt: 'Barba perfilada con líneas definidas',
    caption: 'Perfilado de barba',
    tags: ['barba'],
    width: 1200,
    height: 1500,
  },
  {
    id: 'detalle-01',
    src: '/gallery/detalle-01.webp',
    thumbSrc: '/gallery/detalle-01-thumb.webp',
    alt: 'Detalle de acabado a navaja',
    caption: 'Acabado a navaja',
    tags: ['detalle'],
    width: 1200,
    height: 900,
  },
  {
    id: 'local-01',
    src: '/gallery/local-01.webp',
    thumbSrc: '/gallery/local-01-thumb.webp',
    alt: 'Interior de la barbería',
    caption: 'El espacio',
    tags: ['local'],
    width: 1600,
    height: 1000,
  },
  {
    id: 'corte-03',
    src: '/gallery/corte-03.webp',
    thumbSrc: '/gallery/corte-03-thumb.webp',
    alt: 'Degradado bajo con línea natural',
    caption: 'Low fade',
    tags: ['cortes'],
    width: 1200,
    height: 1500,
  },
];

export const galleryTags: { id: GalleryTag; label: string }[] = [
  { id: 'cortes', label: 'Cortes' },
  { id: 'barba', label: 'Barba' },
  { id: 'detalle', label: 'Detalle' },
  { id: 'local', label: 'El local' },
];
