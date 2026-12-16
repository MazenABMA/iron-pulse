import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { cn } from '../../utils/format';

export function Logo({ className, to = '/', subtitle, size = 'md' }: { className?: string; to?: string; subtitle?: string; size?: 'md' | 'lg' }) {
  const { settings, logoUrl } = useSettings();
  return (
    <Link to={to} className={cn('group flex items-center gap-3', className)} aria-label={`${settings.companyName} home`}>
      <img src={logoUrl} alt="" className={cn('rounded-sm border border-outline-variant bg-background object-contain p-0.5 transition-colors duration-state group-hover:border-outline', size === 'lg' ? 'h-12 w-12' : 'h-9 w-9')} />
      <span className="leading-none">
        <span className="block font-headline text-headline-sm uppercase tracking-wider text-on-surface">{settings.companyName}</span>
        {subtitle && <span className="mono mt-1 block text-[11px] uppercase text-accent">{subtitle}</span>}
      </span>
    </Link>
  );
}
