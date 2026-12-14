/**
 * Cuentas recordadas en ESTE dispositivo (como el selector de perfiles de una
 * app de streaming). Solo guarda datos de presentación: nunca tokens ni PIN.
 * La sesión real la maneja el SDK de InsForge (cookie httpOnly + storage).
 */

const STORAGE_KEY = 'hairfitness.device-accounts.v1';
const MAX_ACCOUNTS = 6;

export type DeviceAccount = {
  userId: string;
  phone: string;
  fullName: string | null;
  avatarUrl: string | null;
  lastUsedAt: string;
};

function isAccount(value: unknown): value is DeviceAccount {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.userId === 'string' &&
    typeof candidate.phone === 'string' &&
    typeof candidate.lastUsedAt === 'string'
  );
}

export function listAccounts(): DeviceAccount[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isAccount)
      .sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt));
  } catch {
    // Modo privado o storage corrupto: la app sigue funcionando sin memoria.
    return [];
  }
}

export function rememberAccount(account: Omit<DeviceAccount, 'lastUsedAt'>): DeviceAccount[] {
  const next: DeviceAccount[] = [
    {
      ...account,
      lastUsedAt: new Date().toISOString(),
    },
    ...listAccounts().filter(
      (saved) => saved.userId !== account.userId && saved.phone !== account.phone,
    ),
  ].slice(0, MAX_ACCOUNTS);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar: sin persistencia local el login sigue funcionando.
  }

  return next;
}

export function forgetAccount(userId: string): DeviceAccount[] {
  const next = listAccounts().filter((saved) => saved.userId !== userId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar.
  }
  return next;
}
