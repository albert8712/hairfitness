import type { Country } from '../lib/phone';
import { COUNTRIES, toE164 } from '../lib/phone';

type PhoneFieldProps = {
  country: Country;
  national: string;
  disabled?: boolean;
  onCountryChange: (country: Country) => void;
  onNationalChange: (value: string) => void;
};

export function PhoneField({
  country,
  national,
  disabled,
  onCountryChange,
  onNationalChange,
}: PhoneFieldProps) {
  const preview = national ? toE164(country.dial, national) : '';

  return (
    <div className="field">
      <label className="field__label" htmlFor="phone-national">
        Número de teléfono
      </label>
      <div className="field__row">
        <select
          className="input input--dial"
          aria-label="Código de país"
          value={country.dial}
          disabled={disabled}
          onChange={(event) => {
            const next = COUNTRIES.find((item) => item.dial === event.target.value);
            if (next) onCountryChange(next);
          }}
        >
          {COUNTRIES.map((item) => (
            <option key={item.iso} value={item.dial}>
              {item.iso} +{item.dial}
            </option>
          ))}
        </select>
        <input
          id="phone-national"
          className="input input--grow"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="55 1234 5678"
          maxLength={15}
          value={national}
          disabled={disabled}
          onChange={(event) => onNationalChange(event.target.value.replace(/\D/g, ''))}
        />
      </div>
      <span className="field__hint">
        {preview ? `Se usará ${preview}` : `${country.name} · sin el código de país`}
      </span>
    </div>
  );
}
