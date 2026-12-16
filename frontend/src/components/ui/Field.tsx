import { forwardRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/format';

interface Wrap {
  label?: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
}

function FieldWrap({ label, error, hint, className, id, children }: Wrap & { id?: string; children: ReactNode }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
        </label>
      )}
      {children}
      {error ? <p className="mt-1.5 text-xs text-danger-on">{error}</p> : hint ? <div className="mt-1.5 text-xs text-on-surface-variant">{hint}</div> : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & Wrap;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, className, id, name, type, ...rest }, ref) {
  const [show, setShow] = useState(false);
  const fid = id ?? name;
  const isPw = type === 'password';
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <div className="relative">
        <input
          ref={ref}
          id={fid}
          name={name}
          type={isPw && show ? 'text' : type}
          aria-invalid={Boolean(error)}
          className={cn('input', error && 'input-error', isPw && 'pr-11')}
          {...rest}
        />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-on-surface-variant hover:text-bone"
            aria-label={show ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </FieldWrap>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Wrap>(function Textarea(
  { label, error, hint, className, id, name, ...rest },
  ref,
) {
  const fid = id ?? name;
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <textarea ref={ref} id={fid} name={name} className={cn('input min-h-[110px] resize-y', error && 'input-error')} {...rest} />
    </FieldWrap>
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Wrap>(function Select(
  { label, error, hint, className, id, name, children, ...rest },
  ref,
) {
  const fid = id ?? name;
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <select ref={ref} id={fid} name={name} className={cn('input appearance-none', error && 'input-error')} {...rest}>
        {children}
      </select>
    </FieldWrap>
  );
});

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-4">
      <span>
        <span className="block text-sm font-medium text-bone">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-on-surface-variant">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-pulse' : 'bg-ink-500')}
      >
        <span className={cn('absolute top-1 h-4 w-4 rounded-full bg-white transition-all', checked ? 'left-6' : 'left-1')} />
      </button>
    </label>
  );
}
