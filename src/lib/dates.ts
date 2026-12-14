export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateLong(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatTime(hhmmss: string): string {
  // "10:00:00" -> "10:00"
  return hhmmss.slice(0, 5);
}

export function formatDateTime(isoDate: string, hhmmss: string): string {
  return `${formatDateLong(isoDate)} · ${formatTime(hhmmss)}`;
}
