/**
 * Seed script.
 * - Creates / updates the FIRST ADMIN account from ADMIN_* environment variables (the only way to create an admin).
 * - Creates the settings row with company defaults.
 * - Optionally (SEED_DEMO_DATA=true) creates demo categories and products (brand photos + generated artwork).
 * Safe to run multiple times.
 */
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const prisma = new PrismaClient();

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in environment`);
  return v;
}

function strongPassword(p: string) {
  return p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p);
}

// ---------- Demo artwork (generated SVG, no third-party assets) ----------
type Kind = 'tee' | 'tank' | 'hoodie' | 'shorts' | 'joggers' | 'wraps' | 'shaker' | 'straps';
const SHAPES: Record<Kind, string> = {
  tee: 'M150 70 L205 52 Q250 78 295 52 L350 70 L410 130 L372 172 L345 150 L345 340 L155 340 L155 150 L128 172 L90 130 Z',
  tank: 'M180 52 L212 52 Q250 120 288 52 L320 52 Q318 120 345 160 L345 340 L155 340 L155 160 Q182 120 180 52 Z',
  hoodie:
    'M190 60 Q250 20 310 60 L360 80 L420 230 L382 246 L350 170 L350 345 L150 345 L150 170 L118 246 L80 230 L140 80 Z M215 70 Q250 120 285 70 Q250 95 215 70 Z',
  shorts: 'M150 90 L350 90 L370 300 L270 310 L250 170 L230 310 L130 300 Z',
  joggers: 'M170 50 L330 50 L345 350 L290 352 L258 150 L242 150 L210 352 L155 350 Z',
  wraps: 'M120 120 L380 120 Q400 120 400 140 L400 260 Q400 280 380 280 L120 280 Q100 280 100 260 L100 140 Q100 120 120 120 Z',
  shaker: 'M190 70 L310 70 L318 110 L300 120 L300 350 Q300 362 288 362 L212 362 Q200 362 200 350 L200 120 L182 110 Z',
  straps: 'M110 150 L330 150 Q390 150 390 200 Q390 250 330 250 L110 250 Z',
};

function productSvg(kind: Kind, fill: string, accent: string, label: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="1000" height="1000">
  <defs>
    <radialGradient id="g" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#2a2a2e"/><stop offset="1" stop-color="#0b0b0c"/></radialGradient>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="500" height="500" fill="url(#g)"/>
  <polygon points="250,30 470,150 470,350 250,470 30,350 30,150" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-width="2"/>
  <ellipse cx="250" cy="420" rx="150" ry="14" fill="#000" opacity=".6"/>
  <path d="${SHAPES[kind]}" fill="${fill}" stroke="#ffffff" stroke-opacity=".12" stroke-width="2" fill-rule="evenodd"/>
  <path d="${SHAPES[kind]}" fill="url(#s)" fill-rule="evenodd"/>
  <g transform="translate(250 ${kind === 'shorts' ? 135 : kind === 'shaker' ? 215 : kind === 'wraps' || kind === 'straps' ? 200 : 170})">
    <path d="M-20 -12 L-10 -20 L10 -20 L20 -12 L0 18 Z" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="0" y1="-20" x2="0" y2="18" stroke="${accent}" stroke-width="2"/>
  </g>
  <text x="250" y="465" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-size="13" letter-spacing="6" fill="#ffffff" fill-opacity=".35">${label}</text>
</svg>`;
}

const DEMO_CATEGORIES = [
  { name: 'Compression Long Sleeves', description: 'Second-skin long sleeves with contour panels for heavy sessions.' },
  { name: 'Compression Tees', description: 'Short-sleeve compression fits engineered for mobility and support.' },
  { name: 'Graphic Tees', description: 'Statement training tees with bold prints.' },
  { name: 'Hoodies & Jackets', description: 'Layers for warm-ups, cool-downs and cold mornings.' },
  { name: 'Shorts & Joggers', description: 'Lower-body gear built to move.' },
  { name: 'Accessories', description: 'Wraps, straps and essentials for the gym bag.' },
];

type DemoProduct = {
  slug: string; name: string; description: string; price: number; category: string; featured?: boolean; available?: boolean;
} & ({ photo: true } | { photo?: false; kind: Kind; fill: string; accent: string });

/** Products with `photo: true` use the brand photo committed at static/products/<slug>.jpg. */
const DEMO_PRODUCTS: DemoProduct[] = [
  { slug: 'venom-longsleeve', photo: true, name: 'Venom Compression Long Sleeve — Black / Violet', description: 'Second-skin compression long sleeve with violet contour piping and a chest emblem. Four-way stretch, breathable and quick-dry — built for heavy sessions.', price: 39.99, category: 'Compression Long Sleeves', featured: true },
  { slug: 'phantom-longsleeve', photo: true, name: 'Phantom Compression Long Sleeve — Black / Silver', description: 'Black compression long sleeve with reflective silver arm lines. Supports muscles under load and moves with you through every rep.', price: 39.99, category: 'Compression Long Sleeves', featured: true },
  { slug: 'knight-tee-white', photo: true, name: 'Knight Compression Tee — White', description: 'Clean white compression tee with black contour seams and a chest emblem. Lightweight, breathable and flexible.', price: 32.99, category: 'Compression Tees', featured: true },
  { slug: 'knight-tee-black', photo: true, name: 'Knight Compression Tee — Black', description: 'Black compression tee with tonal seams and a silver chest emblem. Stay dry, stay focused.', price: 32.99, category: 'Compression Tees', featured: true },
  { slug: 'crimson-tee', photo: true, name: 'Crimson Compression Tee — Black / Red', description: 'Raglan compression tee with crimson shoulder panels. More than just a shirt — lightweight, quick-dry and built to move without limits.', price: 34.99, category: 'Compression Tees' },
  { slug: 'awakened-tee', photo: true, name: 'Awakened Graphic Tee — Black', description: 'Fitted training tee with a gothic chest print and contrast side panels. Premium print, durable fabric.', price: 29.99, category: 'Graphic Tees' },
  { slug: 'iron-core-hoodie', name: 'Iron Core Hoodie — Black', description: 'Heavyweight brushed-back hoodie with a structured hood and an oversized fit. Built in silence for early mornings and late nights.', price: 59.99, category: 'Hoodies & Jackets', kind: 'hoodie', fill: '#151517', accent: '#bdbdc2' },
  { slug: 'pulse-hoodie', name: 'Pulse Hoodie — Steel Grey', description: 'Midweight training hoodie in steel grey with a tonal emblem. Breathable, durable, flexible.', price: 54.99, category: 'Hoodies & Jackets', kind: 'hoodie', fill: '#6b6b70', accent: '#0b0b0c' },
  { slug: 'discipline-shorts', name: 'Discipline Training Shorts — Black', description: '7" training shorts with a stretch waistband and split hems for squats, sprints and everything between.', price: 32.99, category: 'Shorts & Joggers', kind: 'shorts', fill: '#141416', accent: '#d3172a' },
  { slug: 'focus-joggers', name: 'Focus Tapered Joggers — Charcoal', description: 'Tapered joggers with a four-way stretch fabric and zip pockets. Engineered for movement.', price: 49.99, category: 'Shorts & Joggers', kind: 'joggers', fill: '#2c2c30', accent: '#e9e9eb' },
  { slug: 'grip-wraps', name: 'Grip Wrist Wraps', description: 'Heavy-duty 18" wrist wraps with thumb loops for pressing days. Sold as a pair.', price: 14.99, category: 'Accessories', kind: 'wraps', fill: '#1a1a1d', accent: '#d3172a' },
  { slug: 'pulse-shaker', name: 'Pulse Shaker — 750 ml', description: 'Leak-proof 750 ml shaker with a stainless mixing ball. No excuses. Only progress.', price: 12.99, category: 'Accessories', kind: 'shaker', fill: '#1d1d20', accent: '#e9e9eb' },
  { slug: 'lifting-straps', name: 'Lifting Straps', description: 'Padded cotton lifting straps for deadlifts and rows. Currently restocking — availability managed manually by the team.', price: 16.99, category: 'Accessories', kind: 'straps', fill: '#232326', accent: '#d3172a', available: false },
];

async function seedAdmin() {
  const email = required('ADMIN_EMAIL').trim().toLowerCase();
  const password = required('ADMIN_PASSWORD');
  if (!strongPassword(password)) throw new Error('ADMIN_PASSWORD must be 8+ chars with upper, lower case letters and a number');
  const rounds = Number(process.env.BCRYPT_ROUNDS || 12);
  const passwordHash = await bcrypt.hash(password, rounds);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Never overwrite an existing password; only make sure the account has the admin role.
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
    console.log(`✔ Admin account already exists: ${email} (role ensured, password unchanged)`);
  } else {
    await prisma.user.create({
      data: {
        name: process.env.ADMIN_NAME || 'Administrator',
        email,
        phone: process.env.ADMIN_PHONE || '+10000000000',
        passwordHash,
        role: 'ADMIN',
      },
    });
    console.log(`✔ Admin account created: ${email}`);
  }
}

async function seedSettings() {
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      companyName: process.env.COMPANY_NAME || 'IRON PULSE',
      companyEmail: process.env.COMPANY_EMAIL || '',
      whatsappNumber: (process.env.COMPANY_WHATSAPP || '').replace(/\D/g, ''),
      currency: (process.env.CURRENCY || 'USD').toUpperCase(),
      tagline: 'Built in silence. Defined by results.',
      aboutText:
        'IRON PULSE is performance gear for people who do the work when no one is watching. Every piece is built to be lightweight, breathable and durable — engineered for mobility, made to inspire. Discipline. Strength. Legacy.',
      contactPhone: '',
      address: '',
    },
  });
  console.log('✔ Settings ready');
}

async function seedDemo() {
  const dir = path.resolve(__dirname, '../static/products');
  fs.mkdirSync(dir, { recursive: true });

  const catIds: Record<string, string> = {};
  for (const c of DEMO_CATEGORIES) {
    const cat = await prisma.category.upsert({ where: { name: c.name }, update: {}, create: c });
    catIds[c.name] = cat.id;
  }

  let created = 0;
  for (const p of DEMO_PRODUCTS) {
    let file: string;
    if (p.photo) {
      file = `${p.slug}.jpg`;
      if (!fs.existsSync(path.join(dir, file))) throw new Error(`Missing demo photo static/products/${file}`);
    } else {
      file = `${p.slug}.svg`;
      fs.writeFileSync(path.join(dir, file), productSvg(p.kind, p.fill, p.accent, 'IRON PULSE'));
    }
    const exists = await prisma.product.findFirst({ where: { name: p.name } });
    if (exists) continue;
    await prisma.product.create({
      data: {
        name: p.name,
        description: p.description,
        price: p.price,
        image: `/static/products/${file}`,
        categoryId: catIds[p.category],
        isFeatured: Boolean(p.featured),
        isAvailable: p.available ?? true,
      },
    });
    created++;
  }
  console.log(`✔ Demo catalog ready (${DEMO_CATEGORIES.length} categories, ${created} new products)`);
}

async function main() {
  await seedAdmin();
  await seedSettings();
  if ((process.env.SEED_DEMO_DATA || '').toLowerCase() === 'true') await seedDemo();
}

main()
  .catch((e) => {
    console.error('Seed failed:', e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
