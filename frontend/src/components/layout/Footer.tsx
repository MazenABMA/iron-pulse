import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { waLink } from '../../utils/format';
import { Logo } from './Logo';

export function Footer() {
  const { settings } = useSettings();
  const wa = waLink(settings.whatsappNumber, `Hello ${settings.companyName}!`);
  return (
    <footer className="border-t border-outline-variant bg-surface">
      <div className="container-x grid gap-10 py-12 md:grid-cols-12">
        <div className="md:col-span-6">
          <Logo />
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-on-surface-variant">
            Industrial performance apparel &amp; training equipment. Orders are submitted via PDF receipt &amp; WhatsApp confirmation — no online card payment required.
          </p>
        </div>
        <div className="md:col-span-3">
          <p className="mb-3 text-label-md uppercase tracking-wider text-on-surface">Navigation</p>
          <ul className="space-y-2 text-xs text-on-surface-variant">
            <li><Link className="hover:text-on-surface" to="/">Home</Link></li>
            <li><Link className="hover:text-on-surface" to="/products">Products catalog</Link></li>
            <li><Link className="hover:text-on-surface" to="/cart">Order review</Link></li>
            <li><Link className="hover:text-on-surface" to="/account">Customer account</Link></li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="mb-3 text-label-md uppercase tracking-wider text-on-surface">Direct contact</p>
          <ul className="space-y-2 text-xs text-on-surface-variant">
            {settings.companyEmail && <li><a className="mono text-on-surface hover:text-accent" href={`mailto:${settings.companyEmail}`}>{settings.companyEmail}</a></li>}
            {wa && <li><a className="mono text-on-surface hover:text-accent" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp +{settings.whatsappNumber}</a></li>}
            {settings.contactPhone && <li className="mono text-on-surface">{settings.contactPhone}</li>}
            {settings.address && <li>{settings.address}</li>}
            {settings.instagramUrl && <li><a className="hover:text-on-surface" href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-outline-variant">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-[11px] text-steel-600 sm:flex-row">
          <span>© {new Date().getFullYear()} {settings.companyName}. All rights reserved.</span>
          <span className="uppercase tracking-wider">Built in silence. Defined by <span className="text-accent">results.</span></span>
        </div>
      </div>
    </footer>
  );
}
