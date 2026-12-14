type ErrorLike = {
  message?: unknown;
  error?: unknown;
  statusCode?: unknown;
};

function asErrorLike(error: unknown): ErrorLike | null {
  if (!error || typeof error !== 'object') return null;
  return error as ErrorLike;
}

/**
 * Traduce los errores del SDK de InsForge a mensajes claros en español.
 * Se apoya en el código (`error`) y en el texto como respaldo.
 */
export function describeAuthError(error: unknown): string {
  const info = asErrorLike(error);
  if (!info) return 'Algo salió mal. Inténtalo de nuevo.';

  const code = typeof info.error === 'string' ? info.error.toUpperCase() : '';
  const message = typeof info.message === 'string' ? info.message : '';

  if (
    code.includes('INVALID_CREDENTIALS') ||
    /invalid.*(credential|login|password)/i.test(message)
  ) {
    return 'Teléfono o PIN incorrectos. Verifica tus datos e inténtalo de nuevo.';
  }

  if (
    code.includes('ALREADY_EXISTS') ||
    code.includes('USER_EXISTS') ||
    code.includes('EMAIL_EXISTS') ||
    /already (exists|registered)/i.test(message)
  ) {
    return 'Este número ya tiene una cuenta. Inicia sesión.';
  }

  if (
    code.includes('WEAK_PASSWORD') ||
    code.includes('PASSWORD_TOO_SHORT') ||
    /password.*(short|weak|least)/i.test(message)
  ) {
    return 'Tu PIN debe tener al menos 4 dígitos.';
  }

  if (code.includes('RATE') || /too many|rate limit/i.test(message)) {
    return 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.';
  }

  if (code.includes('USER_NOT_FOUND') || /user not found/i.test(message)) {
    return 'No encontramos una cuenta con este número.';
  }

  if (/network|fetch|connection|offline/i.test(message)) {
    return 'Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  }

  return message || 'Algo salió mal. Inténtalo de nuevo.';
}
