import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { Order, OrderItem, OrderStatus, Settings } from '@prisma/client';
import { env, paths } from '../config/env';
import { formatMoney } from '../utils/money';
import { resolveUploadPath } from './fileService';
import { detectImageType } from '../utils/imageValidation';

type Doc = PDFKit.PDFDocument;
type ReceiptOrder = Order & { items: OrderItem[] };

/*
 * The receipt is a single, narrow "till receipt" page (≈120 mm wide) whose height grows with the order,
 * so it reads well when opened on a phone inside WhatsApp. It is laid out twice: once to measure the
 * height, then for real on a page of exactly that height.
 */
const W = 340; // page width in points
const EDGE = 10; // grey margin around the paper
const PAD = 22; // padding inside the paper
const L = EDGE + PAD;
const R = W - EDGE - PAD;
const CW = R - L;
const LABEL_W = 76;
const MAX_H = 14000; // PDF page-height limit is 14 400 pt

const C = {
  ink: '#0B0C0E',
  text: '#1F2328',
  muted: '#6B7280',
  line: '#C9CCD2',
  red: '#DC2626',
  bg: '#E6E7EA',
  soft: '#F4F5F7',
  white: '#FFFFFF',
  whatsapp: '#15803D',
};
const F = { sans: 'Sans', bold: 'Sans-Bold', mono: 'Mono', monoBold: 'Mono-Bold' };

const STATUS: Record<OrderStatus, { label: string; bg: string; fg: string }> = {
  PENDING: { label: 'PENDING CONFIRMATION', bg: '#FEF3C7', fg: '#92400E' },
  CONTACTED: { label: 'CONTACTED', bg: '#DBEAFE', fg: '#1E40AF' },
  CONFIRMED: { label: 'CONFIRMED', bg: '#DCFCE7', fg: '#166534' },
  CANCELLED: { label: 'CANCELLED', bg: '#FEE2E2', fg: '#991B1B' },
};

/** Use the admin-uploaded logo if it is a PNG/JPEG (PDFKit cannot embed WEBP); otherwise the bundled logo. */
function pickLogo(settings: Settings): string {
  const custom = resolveUploadPath(settings.logo);
  if (custom && fs.existsSync(custom)) {
    const head = fs.readFileSync(custom).subarray(0, 16);
    const kind = detectImageType(head);
    if (kind === 'png' || kind === 'jpg') return custom;
  }
  return paths.defaultLogo;
}

function issuedAt(d: Date) {
  const timeZone = env.TIMEZONE;
  const date = new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: 'short', year: 'numeric' }).format(d);
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return { date, time: `${get('hour')}:${get('minute')} ${get('timeZoneName') || timeZone}` };
}

// ---------------------------------------------------------------------------------------------
// Text drawing with right-to-left support.
// PDFKit shapes Arabic letters correctly inside a single word but does not order words or spaces
// right-to-left, so text containing Arabic/Hebrew is wrapped and placed word by word here.
// ---------------------------------------------------------------------------------------------
const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const LTR_CHAR = /[A-Za-z\u00C0-\u024F]/;
type Dir = 'L' | 'R';
const wordDir = (w: string): Dir | null => (RTL_CHAR.test(w) ? 'R' : LTR_CHAR.test(w) ? 'L' : null);

interface TextOpts {
  width: number;
  align?: 'left' | 'right' | 'center';
  font?: string;
  size?: number;
  color?: string;
  spacing?: number;
  lineGap?: number;
}

class Writer {
  constructor(private doc: Doc) {}

  private style(o: TextOpts) {
    this.doc.font(o.font ?? F.sans).fontSize(o.size ?? 8.5).fillColor(o.color ?? C.text);
  }

  /** Draws text and returns the height it used. */
  text(str: string, x: number, y: number, o: TextOpts): number {
    return this.layout(str, x, y, o, true);
  }

  measure(str: string, o: TextOpts): number {
    return this.layout(str, 0, 0, o, false);
  }

  private layout(str: string, x: number, y: number, o: TextOpts, draw: boolean): number {
    const doc = this.doc;
    this.style(o);
    const lineGap = o.lineGap ?? 1.5;
    if (!RTL_CHAR.test(str)) {
      const opts = { width: o.width, align: o.align ?? 'left', lineGap, characterSpacing: o.spacing ?? 0 };
      const h = doc.heightOfString(str, opts);
      if (draw) doc.text(str, x, y, opts);
      return h;
    }

    const lineH = doc.currentLineHeight(true) + lineGap;
    const space = doc.widthOfString(' ');
    let cy = y;
    for (const para of str.split(/\r?\n/)) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) {
        cy += lineH;
        continue;
      }
      const paraDir: Dir = words.map(wordDir).find((d): d is Dir => d !== null) ?? 'L';
      const dirs: Dir[] = [];
      let prev = paraDir;
      for (const w of words) {
        prev = wordDir(w) ?? prev; // numbers/punctuation follow the surrounding text
        dirs.push(prev);
      }

      // Greedy wrap in logical (reading) order.
      const lines: number[][] = [];
      let cur: number[] = [];
      let curW = 0;
      words.forEach((w, i) => {
        const ww = doc.widthOfString(w);
        if (cur.length && curW + space + ww > o.width) {
          lines.push(cur);
          cur = [i];
          curW = ww;
        } else {
          curW += cur.length ? space + ww : ww;
          cur.push(i);
        }
      });
      if (cur.length) lines.push(cur);

      for (const line of lines) {
        // Runs of same-direction words; an RTL paragraph lists runs right-to-left, an RTL run lists words right-to-left.
        const runs: number[][] = [];
        for (const i of line) {
          const last = runs[runs.length - 1];
          if (last && dirs[last[0]] === dirs[i]) last.push(i);
          else runs.push([i]);
        }
        const visual = (paraDir === 'R' ? [...runs].reverse() : runs).flatMap((run) => (dirs[run[0]] === 'R' ? [...run].reverse() : run));
        const widths = visual.map((i) => doc.widthOfString(words[i]));
        const total = widths.reduce((a, b) => a + b, 0) + space * (visual.length - 1);
        const align = o.align ?? (paraDir === 'R' ? 'right' : 'left');
        let cx = align === 'right' ? x + o.width - total : align === 'center' ? x + (o.width - total) / 2 : x;
        if (draw) {
          visual.forEach((i, k) => {
            doc.text(words[i], cx, cy, { lineBreak: false });
            cx += widths[k] + space;
          });
        }
        cy += lineH;
      }
    }
    return cy - y;
  }

  /** "LABEL ........ value" row; the value wraps inside its column. Returns the next y. */
  row(label: string, value: string, y: number, valueOpts: Partial<TextOpts> = {}): number {
    const lh = this.text(label.toUpperCase(), L, y + 1, { width: LABEL_W, size: 6.8, color: C.muted, spacing: 0.8 });
    const vh = this.text(value, L + LABEL_W, y, { width: CW - LABEL_W, align: 'right', size: 8.5, color: C.text, ...valueOpts });
    return y + Math.max(lh, vh) + 5;
  }

  section(title: string, y: number): number {
    this.text(title.toUpperCase(), L, y, { width: CW, font: F.bold, size: 7, color: C.red, spacing: 1.5 });
    return y + 14;
  }

  dashed(y: number): number {
    this.doc.save().moveTo(L, y).lineTo(R, y).dash(2.5, { space: 2.5 }).lineWidth(0.8).strokeColor(C.line).stroke().undash().restore();
    return y + 13;
  }

  solid(y: number, width = 1.2): number {
    this.doc.save().moveTo(L, y).lineTo(R, y).lineWidth(width).strokeColor(C.ink).stroke().restore();
    return y;
  }
}

/** Draws the receipt content and returns the y where the paper should end. */
function paint(doc: Doc, order: ReceiptOrder, settings: Settings): number {
  const w = new Writer(doc);
  const money = (v: Parameters<typeof formatMoney>[0]) => formatMoney(v, order.currency);
  const center = (str: string, y: number, o: Omit<TextOpts, 'width' | 'align'>) => w.text(str, L, y, { ...o, width: CW, align: 'center' });

  // ---- Header band
  const bandH = 112;
  doc.rect(EDGE, EDGE, W - 2 * EDGE, bandH).fill(C.ink);
  doc.rect(EDGE, EDGE + bandH, W - 2 * EDGE, 3).fill(C.red);
  try {
    doc.image(pickLogo(settings), W / 2 - 22, EDGE + 13, { fit: [44, 44], align: 'center', valign: 'center' });
  } catch {
    /* logo is optional */
  }
  center(settings.companyName.toUpperCase(), EDGE + 63, { font: F.bold, size: 15, color: C.white, spacing: 1.5 });
  if (settings.tagline) center(settings.tagline.toUpperCase(), EDGE + 85, { size: 6.5, color: '#A1A8B3', spacing: 1 });

  // ---- Title + status
  let y = EDGE + bandH + 3 + 20;
  center('ORDER RECEIPT', y, { font: F.bold, size: 13, color: C.ink, spacing: 2.5 });
  y += 21;
  const st = STATUS[order.status];
  doc.font(F.bold).fontSize(6.5);
  const tw = doc.widthOfString(st.label, { characterSpacing: 1 });
  const pw = tw + 18;
  doc.roundedRect(W / 2 - pw / 2, y, pw, 15, 2).fill(st.bg);
  doc.fillColor(st.fg).text(st.label, W / 2 - tw / 2, y + 4.3, { lineBreak: false, characterSpacing: 1 });
  y += 15 + 18;

  // ---- Receipt details
  const when = issuedAt(order.createdAt);
  y = w.row('Receipt no.', `#${order.orderReference}`, y, { font: F.monoBold, size: 9, color: C.ink });
  y = w.row('Date', when.date, y, { font: F.mono });
  y = w.row('Time', when.time, y, { font: F.mono });

  // ---- Customer
  y = w.dashed(y + 3);
  y = w.section('Customer', y);
  y = w.row('Name', order.customerName, y, { font: F.bold, color: C.ink });
  y = w.row('Email', order.customerEmail, y);
  y = w.row('Phone', order.customerPhone, y, { font: F.mono });
  y = w.row('Address', order.customerAddress?.trim() || '—', y);

  // ---- Items
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  y = w.dashed(y + 3);
  y = w.section(`Items (${count})`, y);
  order.items.forEach((item, idx) => {
    if (idx > 0) y += 8;
    y += w.text(item.productName, L, y, { width: CW, font: F.bold, size: 8.8, color: C.ink }) + 2;
    w.text(`${item.quantity} × ${money(item.unitPrice)}`, L, y, { width: CW / 2, font: F.mono, size: 8, color: C.muted });
    y += w.text(money(item.lineTotal), L + CW / 2, y, { width: CW / 2, align: 'right', font: F.mono, size: 9, color: C.ink });
  });

  // ---- Totals
  y = w.dashed(y + 10);
  y = w.row('Subtotal', money(order.subtotal), y, { font: F.mono });
  y = w.row('Delivery', 'Confirmed on WhatsApp', y, { size: 7.5, color: C.muted });
  w.solid(y + 3);
  y += 12;
  w.text('TOTAL', L, y + 3, { width: CW / 2, font: F.bold, size: 11, color: C.ink, spacing: 2 });
  y += w.text(money(order.total), L + CW / 3, y, { width: (CW * 2) / 3, align: 'right', font: F.monoBold, size: 15, color: C.ink });
  w.solid(y + 6);
  w.solid(y + 8.5, 0.6);
  y += 24;

  // ---- Not-a-payment notice
  const notice =
    'This is an order request — not an invoice or proof of payment. No payment has been taken. ' +
    `Your order is confirmed once ${settings.companyName} contacts you.`;
  const nOpts: TextOpts = { width: CW - 22, size: 7.3, color: C.text, lineGap: 2 };
  const nh = w.measure(notice, nOpts);
  doc.rect(L, y, CW, nh + 16).fill(C.soft);
  doc.rect(L, y, 2.5, nh + 16).fill(C.red);
  w.text(notice, L + 12, y + 8, nOpts);
  y += nh + 16 + 14;

  // ---- Customer notes
  if (order.notes) {
    y = w.section('Notes', y);
    y += w.text(order.notes, L, y, { width: CW, size: 8, color: C.text, lineGap: 2 }) + 12;
  }

  // ---- WhatsApp
  y = w.dashed(y);
  center('SEND THIS RECEIPT ON WHATSAPP', y, { font: F.bold, size: 8.5, color: C.ink, spacing: 1.2 });
  y += 15;
  if (settings.whatsappNumber) {
    center(`+${settings.whatsappNumber}`, y, { font: F.monoBold, size: 13, color: C.whatsapp });
    y += 20;
  }
  y += center(`Attach this PDF in the chat and quote #${order.orderReference}.`, y, { size: 7.3, color: C.muted }) + 12;

  // ---- Footer
  y = w.dashed(y);
  center('THANK YOU FOR TRAINING WITH US', y, { font: F.bold, size: 7.5, color: C.ink, spacing: 1.5 });
  y += 13;
  for (const line of [settings.companyEmail, settings.contactPhone, settings.address].filter(Boolean)) {
    y += center(line, y, { size: 7, color: C.muted }) + 1;
  }
  y += 5;
  center('TRAIN HARD. STAY UNDENIABLE.', y, { font: F.bold, size: 6.5, color: C.red, spacing: 2 });
  return y + 26;
}

/** Grey page background and white paper with a torn (zig-zag) bottom edge. */
function drawPaper(doc: Doc, paperBottom: number) {
  doc.rect(0, 0, W, doc.page.height).fill(C.bg);
  const tooth = 8;
  doc.moveTo(EDGE, EDGE).lineTo(W - EDGE, EDGE).lineTo(W - EDGE, paperBottom);
  let x = W - EDGE;
  let down = true;
  while (x > EDGE) {
    x = Math.max(EDGE, x - tooth / 2);
    doc.lineTo(x, paperBottom + (down ? 5 : 0));
    down = !down;
  }
  doc.lineTo(EDGE, paperBottom).closePath().fill(C.white);
}

function newDoc(height: number, order: ReceiptOrder, settings: Settings): Doc {
  const doc = new PDFDocument({
    size: [W, height],
    margin: 0,
    info: { Title: `Order receipt ${order.orderReference}`, Author: settings.companyName, Subject: 'Order request receipt' },
  });
  doc.registerFont(F.sans, path.join(paths.fonts, 'DejaVuSans.ttf'));
  doc.registerFont(F.bold, path.join(paths.fonts, 'DejaVuSans-Bold.ttf'));
  doc.registerFont(F.mono, path.join(paths.fonts, 'DejaVuSansMono.ttf'));
  doc.registerFont(F.monoBold, path.join(paths.fonts, 'DejaVuSansMono-Bold.ttf'));
  return doc;
}

/**
 * Generates the receipt PDF and writes it to private storage (storage/receipts — never served statically).
 * Returns the stored file name (relative to the receipts folder).
 */
export async function generateReceiptPdf(order: ReceiptOrder, settings: Settings): Promise<string> {
  await fsp.mkdir(paths.receipts, { recursive: true });
  const fileName = `${order.orderReference}.pdf`;
  const filePath = path.join(paths.receipts, fileName);

  // Pass 1: measure.
  const paperBottom = Math.min(paint(newDoc(MAX_H, order, settings), order, settings), MAX_H - 30);

  // Pass 2: draw on a page that fits exactly.
  const doc = newDoc(paperBottom + 5 + EDGE + 6, order, settings);
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);
  drawPaper(doc, paperBottom);
  paint(doc, order, settings);
  doc.end();
  await new Promise<void>((resolve, reject) => {
    stream.on('finish', () => resolve());
    stream.on('error', reject);
  });
  return fileName;
}

/** Absolute path of a stored receipt; guards against path traversal. */
export function receiptAbsolutePath(fileName: string): string | null {
  const abs = path.resolve(paths.receipts, fileName);
  return abs.startsWith(paths.receipts + path.sep) ? abs : null;
}
