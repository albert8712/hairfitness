import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/Button';
import { PhoneField } from '../components/PhoneField';
import { PinField } from '../components/PinField';
import { Avatar } from '../components/Avatar';
import { location } from '../content/location';
import type { DeviceAccount } from '../lib/deviceAccounts';
import {
  DEFAULT_PIN_LENGTH,
  defaultCountry,
  formatPhone,
  isValidE164,
  splitPhone,
  toE164,
} from '../lib/phone';

type Step = 'welcome' | 'picker' | 'signin' | 'signup';

export function AuthFlowScreen() {
  const { status, user, accounts, signIn, signUp, forgetDeviceAccount } = useAuth();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const next = search.get('next') || '/';

  const [step, setStep] = useState<Step>('welcome');
  const [selected, setSelected] = useState<DeviceAccount | null>(null);

  useEffect(() => {
    if (status === 'ready' && !user) {
      setStep(accounts.length > 0 ? 'picker' : 'welcome');
    }
  }, [status, user, accounts.length]);

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, navigate, next]);

  if (status === 'loading') {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <p className="muted"><span className="loading-dot" />Cargando…</p>
        </div>
      </main>
    );
  }

  if (user) return null;

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link className="auth-back pressable" to="/">← Volver al inicio</Link>
        <div className="auth-card__brand">
          <div className="brand" style={{ marginBottom: 24 }}>
            <span className="brand__mark" aria-hidden="true">{location.shortName.slice(0, 1).toUpperCase()}</span>
            <span className="brand__name">{location.name}</span>
          </div>

          {step === 'welcome' && (
            <>
              <p className="auth-card__eyebrow">Tu cuenta</p>
              <h1 className="auth-card__title">Reserva en segundos.</h1>
              <p className="auth-card__lead">
                Entra con tu número y un PIN de 4 dígitos. Sin contraseñas largas.
              </p>
            </>
          )}
          {step === 'picker' && (
            <>
              <p className="auth-card__eyebrow">Bienvenido</p>
              <h1 className="auth-card__title">Elige tu cuenta.</h1>
              <p className="auth-card__lead">Selecciona una cuenta guardada en este dispositivo o usa otro número.</p>
            </>
          )}
          {step === 'signin' && (
            <>
              <p className="auth-card__eyebrow">Entrar</p>
              <h1 className="auth-card__title">{selected ? `Hola, ${selected.fullName?.split(/\s+/)[0] || 'de nuevo'}.` : 'Bienvenido de vuelta.'}</h1>
              <p className="auth-card__lead">
                {selected ? `Ingresa tu PIN para ${formatPhone(selected.phone)}.` : 'Ingresa tu número y tu PIN para continuar.'}
              </p>
            </>
          )}
          {step === 'signup' && (
            <>
              <p className="auth-card__eyebrow">Crear cuenta</p>
              <h1 className="auth-card__title">Tu primera vez aquí.</h1>
              <p className="auth-card__lead">Solo necesitamos tu número, tu nombre y un PIN de 4 dígitos.</p>
            </>
          )}
        </div>

        {step === 'welcome' && (
          <div className="auth-actions">
            <Button full onClick={() => setStep('signup')}>Crear cuenta</Button>
            <Button full variant="ghost" onClick={() => setStep('signin')}>Ya tengo cuenta</Button>
          </div>
        )}

        {step === 'picker' && (
          <>
            <div className="account-list">
              {accounts.map((account) => (
                <button
                  key={account.userId}
                  type="button"
                  className="account-item pressable"
                  onClick={() => { setSelected(account); setStep('signin'); }}
                >
                  <Avatar name={account.fullName} phone={account.phone} avatarUrl={account.avatarUrl} size={40} />
                  <span className="account-item__body">
                    <span className="account-item__name">{account.fullName || 'Cliente'}</span>
                    <span className="account-item__phone">{formatPhone(account.phone)}</span>
                  </span>
                  <span className="account-item__chev" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
            <div className="auth-actions">
              <Button full variant="ghost" onClick={() => { setSelected(null); setStep('signin'); }}>Usar otro número</Button>
              <Button full variant="subtle" onClick={() => { setSelected(null); setStep('signup'); }}>Crear cuenta nueva</Button>
            </div>
            <p className="auth-note">
              {accounts.length > 0 && (
                <button type="button" onClick={() => { if (selected) forgetDeviceAccount(selected.userId); }}>
                  {/* se muestra opción de olvidar en signin */}
                </button>
              )}
            </p>
          </>
        )}

        {step === 'signin' && (
          <SignInForm
            initialAccount={selected}
            onSubmit={signIn}
            onBack={() => setStep(accounts.length > 0 ? 'picker' : 'welcome')}
            onGoSignup={() => { setSelected(null); setStep('signup'); }}
            onForget={selected ? () => { forgetDeviceAccount(selected.userId); setSelected(null); setStep(accounts.length > 0 ? 'picker' : 'welcome'); } : undefined}
          />
        )}

        {step === 'signup' && (
          <SignUpForm
            onSubmit={signUp}
            onBack={() => setStep(accounts.length > 0 ? 'picker' : 'welcome')}
            onGoSignin={() => setStep(accounts.length > 0 ? 'picker' : 'signin')}
          />
        )}
      </div>
    </main>
  );
}

function SignInForm({
  initialAccount,
  onSubmit,
  onBack,
  onGoSignup,
  onForget,
}: {
  initialAccount: DeviceAccount | null;
  onSubmit: (v: { phone: string; pin: string }) => Promise<void>;
  onBack: () => void;
  onGoSignup: () => void;
  onForget?: () => void;
}) {
  const parsed = splitPhone(initialAccount?.phone ?? '');
  const [country, setCountry] = useState(parsed.country ?? defaultCountry);
  const [national, setNational] = useState(parsed.national || '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const phone = initialAccount?.phone ?? toE164(country.dial, national);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValidE164(phone)) { setError('Ingresa un número de teléfono válido.'); return; }
    if (pin.length !== DEFAULT_PIN_LENGTH) { setError('El PIN debe tener 4 dígitos.'); return; }
    setBusy(true);
    try {
      await onSubmit({ phone, pin });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-stack" onSubmit={handleSubmit}>
      {!initialAccount ? (
        <PhoneField country={country} national={national} disabled={busy} onCountryChange={setCountry} onNationalChange={setNational} />
      ) : (
        <div className="field">
          <span className="field__label">Número</span>
          <p className="location-value" style={{ fontSize: 15 }}>{formatPhone(initialAccount.phone)}</p>
        </div>
      )}
      <PinField id="login-pin" label="PIN de 4 dígitos" value={pin} onChange={setPin} disabled={busy} autoFocus={!!initialAccount} />
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button type="submit" full loading={busy}>Entrar</Button>
        <Button type="button" full variant="ghost" onClick={onBack} disabled={busy}>Atrás</Button>
      </div>
      <p className="auth-note">
        {onForget && <button type="button" onClick={onForget}>Olvidar esta cuenta en este dispositivo</button>}
        {onForget && <><br /></>}
        ¿No tienes cuenta? <button type="button" onClick={onGoSignup}>Crear una</button>
      </p>
    </form>
  );
}

function SignUpForm({
  onSubmit,
  onBack,
  onGoSignin,
}: {
  onSubmit: (v: { phone: string; fullName: string; pin: string }) => Promise<void>;
  onBack: () => void;
  onGoSignin: () => void;
}) {
  const [country, setCountry] = useState(defaultCountry);
  const [national, setNational] = useState('');
  const [fullName, setFullName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const phone = toE164(country.dial, national);
    if (!fullName.trim()) { setError('Escribe tu nombre.'); return; }
    if (!isValidE164(phone)) { setError('Ingresa un número de teléfono válido.'); return; }
    if (pin.length !== DEFAULT_PIN_LENGTH) { setError('El PIN debe tener 4 dígitos.'); return; }
    setBusy(true);
    try {
      await onSubmit({ phone, fullName: fullName.trim(), pin });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-stack" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field__label" htmlFor="signup-name">Nombre</label>
        <input id="signup-name" className="input" type="text" autoComplete="name" placeholder="Tu nombre" maxLength={60} value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={busy} />
      </div>
      <PhoneField country={country} national={national} disabled={busy} onCountryChange={setCountry} onNationalChange={setNational} />
      <PinField id="signup-pin" label="Crea un PIN de 4 dígitos" value={pin} onChange={setPin} disabled={busy} hint="Lo usarás para entrar la próxima vez." />
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button type="submit" full loading={busy}>Crear cuenta</Button>
        <Button type="button" full variant="ghost" onClick={onBack} disabled={busy}>Atrás</Button>
      </div>
      <p className="auth-note">
        ¿Ya tienes cuenta? <button type="button" onClick={onGoSignin}>Entrar</button>
      </p>
    </form>
  );
}
