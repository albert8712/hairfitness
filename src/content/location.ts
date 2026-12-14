/**
 * CONTENIDO ESTÁTICO — Ubicación y contacto.
 * EDITAR: reemplaza con los datos reales de la barbería.
 */
export type DayHours = {
  days: string; // "Lun – Vie"
  open: string; // "10:00"
  close: string; // "20:00"
  closed?: boolean;
};

export type LocationContent = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  addressLine: string;
  city: string;
  phoneDisplay: string;
  phoneE164: string; // para tel:
  whatsappE164: string; // wa.me (sin +)
  email: string;
  hours: DayHours[];
  mapEmbedUrl: string;
  mapLinkUrl: string;
  coordinates: { lat: number; lng: number };
  social: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
  };
};

export const location: LocationContent = {
  // EDITAR: datos de ejemplo
  name: 'Barbería Norte', // EDITAR
  shortName: 'Norte', // EDITAR
  tagline: 'Corte preciso. Estilo propio.', // EDITAR
  description:
    'Una barbería de barrio con atención de detalle. Cortes, barba y buen servicio en un espacio pensado para que te desconectes un rato.', // EDITAR
  addressLine: 'Av. Ejemplo 123, Col. Centro', // EDITAR
  city: 'Marianao, La Habana', // EDITAR
  phoneDisplay: '+53 58256384', // EDITAR
  phoneE164: '+5358256384', // EDITAR
  whatsappE164: '5358256384', // EDITAR (sin +)
  email: 'contacto@barberianorte.com', // EDITAR
  hours: [
    { days: 'Lun – Vie', open: '10:00', close: '20:00' },
    { days: 'Sábado', open: '10:00', close: '16:00' },
    { days: 'Domingo', open: '', close: '', closed: true },
  ],
  // EDITAR: reemplaza por el embed real de Google Maps de tu ubicación
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3762.661!2d-99.1332!3d19.4326!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTnCsDI1JzU3LjQiTiA5OcKwMDcnNTkuNSJX!5e0!3m2!1ses!2smx!4v1700000000000',
  mapLinkUrl: 'https://maps.google.com/?q=19.4326,-99.1332', // EDITAR
  coordinates: { lat: 19.4326, lng: -99.1332 }, // EDITAR
  social: {
    instagram: 'https://instagram.com/barberianorte', // EDITAR
    facebook: 'https://facebook.com/barberianorte', // EDITAR
  },
};
