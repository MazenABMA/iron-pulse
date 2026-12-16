import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Dumbbell, Flame, Layers, Mail, MapPin, MessageCircle, Phone, Shield, Shirt } from 'lucide-react';
import { api } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSettings } from '../context/SettingsContext';
import type { Category, Product } from '../types';
import { Button } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/Misc';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { ProductCard, ProductGridSkeleton } from '../components/product/ProductCard';
import { FeatureCards } from '../components/product/FeatureStrip';
import { waLink } from '../utils/format';

const enter = { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

function Hero() {
  const steps = [
    ['01 / Browse', 'Select gear & qty'],
    ['02 / Receipt', 'Instant PDF & email'],
    ['03 / WhatsApp', 'Direct confirmation'],
  ];
  return (
    <section className="border-b border-outline-variant pb-16 pt-24 lg:pb-20 lg:pt-28">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={enter} className="mono inline-flex items-center gap-2 rounded-sm border border-outline-variant bg-surface-container px-2.5 py-1 text-[11px] uppercase text-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> 2026 Industrial series
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...enter, delay: 0.05 }} className="mt-5 text-[40px] leading-[1.05] text-on-surface sm:text-display-lg">
            Built in silence.
            <br />
            Defined by results.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...enter, delay: 0.1 }} className="mt-5 max-w-lg text-base leading-relaxed text-on-surface-variant">
            Engineered compression gear, heavy-duty lifting accessories, and industrial-grade training essentials built to endure the toughest sessions.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...enter, delay: 0.15 }} className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" to="/products" iconRight={<ArrowRight className="h-4 w-4" />}>Explore products</Button>
            <Button size="lg" variant="secondary" to="/#about">About us</Button>
          </motion.div>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-outline-variant pt-5">
            {steps.map(([a, b]) => (
              <div key={a}>
                <p className="mono text-[11px] uppercase text-accent">{a}</p>
                <p className="mt-1 text-xs text-on-surface-variant">{b}</p>
              </div>
            ))}
          </div>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...enter, delay: 0.1 }} className="relative overflow-hidden rounded border border-outline-variant bg-surface-container">
          <img src="/brand/hero-campaign.jpg" alt="IRON PULSE 2026 performance gear campaign" className="aspect-[4/4] w-full object-cover object-top sm:aspect-[5/4] lg:aspect-[4/4]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/60 to-transparent p-5 pt-16">
            <p className="mono text-[11px] uppercase text-on-surface-variant">Campaign 2026</p>
            <p className="font-headline text-headline-sm uppercase">Focus. Train. Inspire.</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Featured() {
  const { data, loading, error, reload } = useFetch(() => api.get<{ products: Product[] }>('/products?featured=true&available=true&limit=4'), []);
  return (
    <section className="border-b border-outline-variant py-16">
      <div className="container-x">
        <SectionHeading
          title="Featured gear"
          subtitle="Precision-cut silhouettes and industrial accessories ready for order request."
          action={
            <Link to="/products" className="group flex items-center gap-1 text-label-md uppercase tracking-wider text-on-surface hover:text-accent">
              View all products <ArrowRight className="h-3.5 w-3.5 transition-transform duration-state group-hover:translate-x-0.5" />
            </Link>
          }
        />
        {loading ? (
          <ProductGridSkeleton count={4} cols={4} />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data?.products.length ? (
          <EmptyState title="New drops coming soon" message="Our team is preparing the collection. Check back shortly." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}
      </div>
    </section>
  );
}

const CAT_ICONS = [Shield, Flame, Layers, Dumbbell, Shirt];

function Categories() {
  const { data, loading } = useFetch(() => api.get<{ categories: Category[] }>('/categories'), []);
  const cats = data?.categories.filter((c) => (c.productCount ?? 0) > 0) ?? [];
  if (!loading && cats.length === 0) return null;
  return (
    <section className="border-b border-outline-variant py-16">
      <div className="container-x">
        <SectionHeading title="Shop by category" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
            : cats.map((c, i) => {
                const Icon = CAT_ICONS[i % CAT_ICONS.length];
                return (
                  <Link key={c.id} to={`/products?category=${c.id}`} className="group block rounded border border-outline-variant bg-surface-container p-6 transition-colors duration-state hover:border-primary/60 hover:bg-surface-high">
                    <div className="mb-3 flex items-center justify-between">
                      <Icon className="h-5 w-5 text-primary" strokeWidth={1.75} />
                      <ArrowUpRight className="h-4 w-4 text-on-surface-variant transition-transform duration-state group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-on-surface" />
                    </div>
                    <p className="font-headline text-headline-sm text-on-surface">{c.name}</p>
                    <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant">{c.description ?? `${c.productCount} products`}</p>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
}

function About() {
  const { settings } = useSettings();
  return (
    <section id="about" className="scroll-mt-16 border-b border-outline-variant py-16">
      <div className="container-x grid items-center gap-10 lg:grid-cols-12">
        <div className="overflow-hidden rounded border border-outline-variant bg-surface-container lg:col-span-5">
          <img src="/brand/athlete.jpg" alt={`${settings.companyName} athlete`} loading="lazy" className="aspect-[4/5] w-full object-cover object-top" />
        </div>
        <div className="lg:col-span-7">
          <h2 className="text-display-sm text-on-surface lg:text-headline-lg">Why choose {settings.companyName}</h2>
          <p className="mb-6 mt-3 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
            {settings.aboutText ||
              'We build gear for athletes who treat training as a craft. Every fabric weight, seam angle, and hardware clasp is tested under heavy load — never compromised by seasonal fast-fashion shortcuts.'}
          </p>
          <FeatureCards />
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const { settings } = useSettings();
  const wa = waLink(settings.whatsappNumber, `Hello ${settings.companyName}! I have a question.`);
  const items = [
    wa && { icon: MessageCircle, label: 'WhatsApp', value: `+${settings.whatsappNumber}`, href: wa },
    settings.companyEmail && { icon: Mail, label: 'Email', value: settings.companyEmail, href: `mailto:${settings.companyEmail}` },
    settings.contactPhone && { icon: Phone, label: 'Phone', value: settings.contactPhone, href: `tel:${settings.contactPhone.replace(/[^\d+]/g, '')}` },
    settings.address && { icon: MapPin, label: 'Location', value: settings.address },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <section id="contact" className="scroll-mt-16 border-b border-outline-variant py-16">
      <div className="container-x">
        <SectionHeading title="Contact" subtitle="Questions about sizing, availability or an order request? We answer fastest on WhatsApp." />
        {items.length === 0 ? (
          <p className="text-sm text-on-surface-variant">Contact details will be published soon.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it) => {
              const inner = (
                <>
                  <it.icon className="h-5 w-5 text-primary" strokeWidth={1.75} />
                  <p className="mt-4 text-label-sm uppercase tracking-wider text-on-surface-variant">{it.label}</p>
                  <p className="mono mt-1 break-words text-sm text-on-surface">{it.value}</p>
                </>
              );
              return it.href ? (
                <a key={it.label} href={it.href} target={it.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="block rounded border border-outline-variant bg-surface-container p-6 transition-colors duration-state hover:border-primary/60 hover:bg-surface-high">
                  {inner}
                </a>
              ) : (
                <div key={it.label} className="rounded border border-outline-variant bg-surface-container p-6">{inner}</div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="bg-surface py-16">
      <div className="container-x text-center">
        <h2 className="text-display-sm text-on-surface lg:text-headline-lg">Ready to gear up?</h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-on-surface-variant">Browse the full 2026 collection, build your order request, and receive your official PDF receipt in seconds.</p>
        <Button className="mt-6" size="lg" to="/products" iconRight={<ArrowRight className="h-4 w-4" />}>Explore full catalog</Button>
      </div>
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle();
  return (
    <>
      <Hero />
      <Featured />
      <Categories />
      <About />
      <Contact />
      <Cta />
    </>
  );
}
