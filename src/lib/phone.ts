export type Country = {
  iso: string;
  dial: string;
  name: string;
};

/** Países disponibles en el selector del formulario. Añadir más es trivial. */
export const COUNTRIES: Country[] = [
  { iso: 'CU', dial: '53', name: 'Cuba' },
  { iso: 'MX', dial: '52', name: 'México' },
  { iso: 'CO', dial: '57', name: 'Colombia' },
  { iso: 'AR', dial: '54', name: 'Argentina' },
  { iso: 'CL', dial: '56', name: 'Chile' },
  { iso: 'PE', dial: '51', name: 'Perú' },
  { iso: 'ES', dial: '34', name: 'España' },
  { iso: 'US', dial: '1', name: 'Estados Unidos' },
  { iso: 'EC', dial: '593', name: 'Ecuador' },
  { iso: 'GT', dial: '502', name: 'Guatemala' },
  { iso: 'CR', dial: '506', name: 'Costa Rica' },
  { iso: 'BO', dial: '591', name: 'Bolivia' },
  { iso: 'PY', dial: '595', name: 'Paraguay' },
  { iso: 'UY', dial: '598', name: 'Uruguay' },
  { iso: 'VE', dial: '58', name: 'Venezuela' },
  { iso: 'DO', dial: '1809', name: 'República Dominicana' },
];

const DEFAULT_DIAL = String(import.meta.env.VITE_DEFAULT_COUNTRY_CODE ?? '53').replace(/\D/g, '');

export const defaultCountry: Country =
  COUNTRIES.find((country) => country.dial === DEFAULT_DIAL) ?? COUNTRIES[0];

export const DEFAULT_PIN_LENGTH = 4;

export function sanitizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Convierte código de país + número nacional en E.164 (`+5215512345678`). */
export function toE164(dial: string, national: string): string {
  const digits = sanitizeDigits(national).replace(/^0+/, '');
  return `+${sanitizeDigits(dial)}${digits}`;
}

export const E164_PATTERN = /^\+[1-9]\d{6,14}$/;

export function isValidE164(phone: string): boolean {
  return E164_PATTERN.test(phone);
}

/**
 * InsForge no tiene auth por teléfono, así que cada número se mapea a un email
 * sintético determinista. El dominio `.local` nunca envía correo: solo sirve
 * como identificador interno y no se muestra al usuario.
 */
export function phoneToEmail(phone: string): string {
  return `${sanitizeDigits(phone)}@phone.hairfitness.local`;
}

/** Separa un E.164 en país conocido + dígitos nacionales. */
export function splitPhone(phone: string): { country: Country | null; national: string } {
  const digits = sanitizeDigits(phone);
  const match = [...COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((country) => digits.startsWith(country.dial));

  if (!match) return { country: null, national: digits };
  return { country: match, national: digits.slice(match.dial.length) };
}

function groupNational(national: string): string {
  if (national.length <= 4) return national;
  const tail = national.slice(-4);
  const head = national.slice(0, -4);
  return `${head.replace(/(\d{3})(?=\d)/g, '$1 ')} ${tail}`.trim();
}

/** Formato legible para mostrar: `+52 551 234 5678`. */
export function formatPhone(phone: string): string {
  if (!isValidE164(phone)) return phone;
  const { country, national } = splitPhone(phone);
  return `+${country?.dial ?? ''} ${groupNational(national)}`.trim();
}

/** Máscara típica de PIN: `••••••`. */
export function maskPin(pin: string): string {
  return '•'.repeat(pin.length);
}
