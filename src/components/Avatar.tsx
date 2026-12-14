type AvatarProps = {
  name: string | null;
  phone: string;
  avatarUrl?: string | null;
  size?: number;
};

export function initialsFrom(name: string | null, phone: string): string {
  const clean = name?.trim();
  if (clean) {
    const parts = clean.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
  }
  return phone.replace(/\D/g, '').slice(-2);
}

export function Avatar({ name, phone, avatarUrl, size = 48 }: AvatarProps) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };

  return (
    <span className="avatar" style={style} aria-hidden="true">
      {avatarUrl ? <img src={avatarUrl} alt="" /> : initialsFrom(name, phone)}
    </span>
  );
}
