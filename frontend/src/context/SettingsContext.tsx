import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, assetUrl } from '../services/api';
import type { Settings } from '../types';

const DEFAULTS: Settings = {
  companyName: 'IRON PULSE',
  companyEmail: '',
  whatsappNumber: '',
  logo: null,
  currency: 'USD',
  tagline: 'Built in silence. Defined by results.',
  aboutText: '',
  contactPhone: '',
  address: '',
  instagramUrl: '',
};

interface SettingsCtx {
  settings: Settings;
  logoUrl: string;
  loaded: boolean;
  refresh: () => Promise<void>;
}

const Ctx = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { settings } = await api.get<{ settings: Settings }>('/settings/public');
      setSettings(settings);
    } catch {
      /* keep defaults */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logoUrl = assetUrl(settings.logo) ?? '/brand/logo.png';
  return <Ctx.Provider value={{ settings, logoUrl, loaded, refresh }}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
