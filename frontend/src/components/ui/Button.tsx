import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'whatsapp';
type Size = 'sm' | 'md' | 'lg';

// Stitch: 4px radius, uppercase label, 120ms state changes, no glow.
const base =
  'inline-flex select-none items-center justify-center gap-2 rounded font-sans font-semibold uppercase tracking-wider transition-colors duration-state ease-state active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50';
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary: 'border border-outline-variant bg-surface-high text-on-surface hover:bg-surface-highest',
  outline: 'border border-outline text-on-surface hover:border-on-surface-variant hover:bg-white/5',
  ghost: 'text-on-surface-variant hover:bg-white/5 hover:text-on-surface',
  danger: 'border border-primary/40 bg-primary-container text-danger-on hover:bg-primary hover:text-white',
  whatsapp: 'bg-success text-white hover:bg-[#15803d]',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-label-md',
  md: 'h-10 px-5 text-label-md',
  lg: 'h-12 px-6 text-label-lg',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  to?: string;
  href?: string;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', loading, icon, iconRight, to, href, fullWidth, className, children, disabled, ...rest },
  ref,
) {
  const cls = cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className);
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
      {!loading && iconRight}
    </>
  );
  if (to)
    return (
      <Link to={to} className={cls} onClick={rest.onClick as never}>
        {content}
      </Link>
    );
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {content}
      </a>
    );
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
});
