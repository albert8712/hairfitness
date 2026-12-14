import { createClient } from '@insforge/sdk';

const baseUrl = import.meta.env.VITE_INSFORGE_BASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY as string | undefined;

if (!baseUrl || !anonKey) {
  throw new Error(
    'Faltan VITE_INSFORGE_BASE_URL o VITE_INSFORGE_ANON_KEY. Copia .env.example a .env.local y completa los valores.',
  );
}

/** Cliente único de InsForge para toda la app (auth + base de datos). */
export const insforge = createClient({ baseUrl, anonKey });
