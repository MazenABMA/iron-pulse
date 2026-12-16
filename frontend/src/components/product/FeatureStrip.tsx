import { Droplets, FileText, MoveDiagonal, ShieldCheck, Wind } from 'lucide-react';

export const FEATURES = [
  { icon: Wind, title: 'Breathable compression', text: 'Moisture-wicking micro-mesh zones keep core temperature regulated.' },
  { icon: MoveDiagonal, title: '4-way stretch fit', text: 'Engineered anatomical paneling moves cleanly through every lift.' },
  { icon: ShieldCheck, title: 'Industrial durability', text: 'Reinforced flatlock stitching resists barbell knurling abrasion.' },
  { icon: FileText, title: 'Direct order request', text: 'Generate a verified PDF receipt and confirm directly via WhatsApp.' },
  { icon: Droplets, title: 'Quick dry', text: 'Fast-drying fabrics built for high-volume sessions.' },
];

export function FeatureCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FEATURES.slice(0, count).map((f) => (
        <div key={f.title} className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container p-5">
          <f.icon className="h-5 w-5 text-primary" strokeWidth={1.75} />
          <p className="text-sm font-semibold text-on-surface">{f.title}</p>
          <p className="text-xs leading-relaxed text-on-surface-variant">{f.text}</p>
        </div>
      ))}
    </div>
  );
}
