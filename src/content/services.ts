/**
 * CONTENIDO ESTÁTICO — Servicios.
 * EDITAR: cambia nombres, precios, duraciones, descripciones e imágenes.
 * Las imágenes se sirven desde /public/services/.
 */
export type ServiceId =
  | 'corte-clasico'
  | 'fade'
  | 'barba'
  | 'corte-barba'
  | 'cejas';

export type GalleryTag = 'cortes' | 'barba' | 'detalle' | 'local';

export type Service = {
  id: ServiceId; // referencia estable (se guarda en bookings.service_id)
  name: string;
  shortDescription: string;
  priceLabel: string; // solo display
  durationMin: number;
  imageSrc: string; // ruta en /public
  imageAlt: string;
  galleryTag: GalleryTag; // conecta "Ver en galería" con el filtro
};

export const services: Service[] = [
  {
    id: 'corte-clasico',
    name: 'Corte clásico',
    shortDescription: 'Corte limpio y a tu medida, con acabado a navaja y peinado.',
    priceLabel: '$180 CUP',
    durationMin: 30,
    imageSrc: '/services/corte-clasico.webp',
    imageAlt: 'Corte clásico con acabado prolijo',
    galleryTag: 'cortes',
  },
  {
    id: 'fade',
    name: 'Fade / Degradado',
    shortDescription: 'Degradado bajo, medio o alto con transición precisa.',
    priceLabel: '$220 CUP',
    durationMin: 40,
    imageSrc: '/services/fade.webp',
    imageAlt: 'Corte fade con degradado suave',
    galleryTag: 'cortes',
  },
  {
    id: 'barba',
    name: 'Arreglo de barba',
    shortDescription: 'Perfilado, rebaje y acabado con toalla caliente.',
    priceLabel: '$150 CUP',
    durationMin: 25,
    imageSrc: '/services/barba.webp',
    imageAlt: 'Arreglo de barba con perfilado',
    galleryTag: 'barba',
  },
  {
    id: 'corte-barba',
    name: 'Corte + barba',
    shortDescription: 'El combo completo: corte y barba con acabado premium.',
    priceLabel: '$320 CUP',
    durationMin: 60,
    imageSrc: '/services/corte-barba.webp',
    imageAlt: 'Combo de corte y arreglo de barba',
    galleryTag: 'cortes',
  },
  {
    id: 'cejas',
    name: 'Perfilado de cejas',
    shortDescription: 'Limpieza y perfilado natural para enmarcar la mirada.',
    priceLabel: '$80 CUP',
    durationMin: 15,
    imageSrc: '/services/cejas.webp',
    imageAlt: 'Perfilado de cejas',
    galleryTag: 'detalle',
  },
];

export const servicesById = Object.fromEntries(
  services.map((service) => [service.id, service]),
) as Record<ServiceId, Service>;
