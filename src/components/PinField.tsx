import { useEffect, useRef } from 'react';

type PinFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  hint?: string;
};

export function PinField({
  id,
  label,
  value,
  onChange,
  length = 4,
  disabled = false,
  autoFocus = false,
  autoComplete = 'one-time-code',
  hint,
}: PinFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(timer);
  }, [autoFocus]);

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        className="pin-input"
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={autoComplete}
        maxLength={length}
        value={value}
        disabled={disabled}
        placeholder={'•'.repeat(length)}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, length))}
      />
      {hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}
