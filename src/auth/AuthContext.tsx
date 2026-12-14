import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { insforge } from '../lib/insforge';
import {
  forgetAccount,
  listAccounts,
  rememberAccount,
  type DeviceAccount,
} from '../lib/deviceAccounts';
import { describeAuthError } from '../lib/authErrors';
import { isValidE164, phoneToEmail } from '../lib/phone';

export type UserRole = 'client' | 'admin';

export type AppUser = {
  id: string;
  phone: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  contactEmail: string | null;
};

type ProfileRow = {
  id: string;
  phone: string;
  full_name: string | null;
  avatar_url: string | null;
  role?: string | null;
  contact_email?: string | null;
};

type Status = 'loading' | 'ready';

type SignUpInput = {
  phone: string;
  fullName: string;
  pin: string;
};

type SignInInput = {
  phone: string;
  pin: string;
};

type AuthContextValue = {
  status: Status;
  user: AppUser | null;
  accounts: DeviceAccount[];
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
  forgetDeviceAccount: (userId: string) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toAppUser(row: ProfileRow): AppUser {
  return {
    id: row.id,
    phone: row.phone,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    role: row.role === 'admin' ? 'admin' : 'client',
    contactEmail: row.contact_email ?? null,
  };
}

const PROFILE_SELECT = 'id, phone, full_name, avatar_url, role, contact_email';

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await insforge.database
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    // Compatibilidad: si la migración de role/contact_email aún no se aplicó,
    // reintenta con las columnas base.
    const fallback = await insforge.database
      .from('profiles')
      .select('id, phone, full_name, avatar_url')
      .eq('id', userId)
      .maybeSingle();
    if (fallback.error) throw fallback.error;
    return (fallback.data as ProfileRow | null) ?? null;
  }
  return (data as ProfileRow | null) ?? null;
}

async function createProfile(
  userId: string,
  phone: string,
  fullName: string | null,
): Promise<ProfileRow | null> {
  const { data, error } = await insforge.database
    .from('profiles')
    .insert([{ id: userId, phone, full_name: fullName }])
    .select(PROFILE_SELECT);

  if (error) {
    const fallback = await insforge.database
      .from('profiles')
      .insert([{ id: userId, phone, full_name: fullName }])
      .select('id, phone, full_name, avatar_url');
    if (fallback.error) throw fallback.error;
    const rows = fallback.data as ProfileRow[] | null;
    return rows?.[0] ?? null;
  }
  const rows = data as ProfileRow[] | null;
  return rows?.[0] ?? null;
}

/** Obtiene la fila de perfil o la crea si falta (p. ej. tras un registro). */
async function ensureProfile(
  userId: string,
  phone: string | null,
  fullName: string | null,
): Promise<AppUser> {
  const existing = await fetchProfile(userId);
  if (existing) return toAppUser(existing);

  if (!phone || !isValidE164(phone)) {
    throw new Error('No pudimos recuperar el número de teléfono de esta cuenta.');
  }

  try {
    const created = await createProfile(userId, phone, fullName);
    if (created) return toAppUser(created);
  } catch (error) {
    // Puede haber corrido otra pestaña al mismo tiempo: reintenta leer.
    const retry = await fetchProfile(userId);
    if (retry) return toAppUser(retry);
    throw error;
  }

  throw new Error('No pudimos crear tu perfil. Inténtalo de nuevo.');
}

function authProfileField(
  profile: Record<string, unknown> | null | undefined,
  key: string,
): string | null {
  const value = profile?.[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<AppUser | null>(null);
  const [accounts, setAccounts] = useState<DeviceAccount[]>(() => listAccounts());

  const persistAccount = useCallback((appUser: AppUser) => {
    setAccounts(
      rememberAccount({
        userId: appUser.id,
        phone: appUser.phone,
        fullName: appUser.fullName,
        avatarUrl: appUser.avatarUrl,
      }),
    );
  }, []);

  // Reconoce automáticamente la sesión guardada al abrir la app.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const { data } = await insforge.auth.getCurrentUser();
        const authUser = data?.user ?? null;
        if (!authUser) return;

        const phone = authProfileField(authUser.profile, 'phone');
        const name = authProfileField(authUser.profile, 'name');
        const appUser = await ensureProfile(authUser.id, phone, name);

        if (cancelled) return;
        setUser(appUser);
        persistAccount(appUser);
      } catch (error) {
        // Sesión inválida o perfil inaccesible: se vuelve al selector de cuentas.
        console.warn('No se pudo restaurar la sesión:', error);
      } finally {
        if (!cancelled) setStatus('ready');
      }
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [persistAccount]);

  const signUp = useCallback(
    async ({ phone, fullName, pin }: SignUpInput) => {
      const cleanName = fullName.trim();
      const email = phoneToEmail(phone);

      const { data, error } = await insforge.auth.signUp({
        email,
        password: pin,
        name: cleanName || undefined,
      });

      if (error) throw new Error(describeAuthError(error));

      const authUser = data?.user;
      if (!authUser) throw new Error('No pudimos crear tu cuenta. Inténtalo de nuevo.');
      if (!data.accessToken) {
        throw new Error(
          'Tu cuenta quedó pendiente de verificación. Contacta a soporte para activarla.',
        );
      }

      // Guarda el teléfono en el perfil de auth: permite restaurar la sesión
      // aunque la fila de `profiles` aún no exista.
      const { error: profileError } = await insforge.auth.setProfile({
        name: cleanName,
        phone,
      });
      if (profileError) {
        console.warn('No se pudo guardar el teléfono en el perfil de auth:', profileError);
      }

      const appUser = await ensureProfile(authUser.id, phone, cleanName || null);
      setUser(appUser);
      persistAccount(appUser);
    },
    [persistAccount],
  );

  const signIn = useCallback(
    async ({ phone, pin }: SignInInput) => {
      const { data, error } = await insforge.auth.signInWithPassword({
        email: phoneToEmail(phone),
        password: pin,
      });

      if (error) throw new Error(describeAuthError(error));
      if (!data?.user) throw new Error('No pudimos iniciar sesión. Inténtalo de nuevo.');

      const appUser = await ensureProfile(
        data.user.id,
        phone,
        authProfileField(data.user.profile, 'name'),
      );
      setUser(appUser);
      persistAccount(appUser);
    },
    [persistAccount],
  );

  const signOut = useCallback(async () => {
    const { error } = await insforge.auth.signOut();
    if (error) console.warn('Error al cerrar sesión:', error);
    setUser(null);
  }, []);

  const forgetDeviceAccount = useCallback((userId: string) => {
    setAccounts(forgetAccount(userId));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      accounts,
      signUp,
      signIn,
      signOut,
      forgetDeviceAccount,
    }),
    [status, user, accounts, signUp, signIn, signOut, forgetDeviceAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  return context;
}
