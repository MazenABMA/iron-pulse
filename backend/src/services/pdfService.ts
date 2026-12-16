import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { Order, OrderItem, Settings } from '@prisma/client';
import { paths } from '../config/env';
import { formatMoney } from '../utils/money';
import { resolveUploadPath } from './fileService';
import { detectImageType } from '../utils/imageValidation';

const INK = '#0B0C0E';
const STEEL = '#6B7280';
const LINE = '#DADADD';
const RED = '#DC2626';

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

/**
 * Generates the receipt PDF and writes it to private storage (storage/receipts — never served statically).
 * Returns the stored file name (relative to the receipts folder).
 */
export async function generateReceiptPdf(order: Order & { items: OrderItem[] }, settings: Settings): Promise<string> {
  await fsp.mkdir(paths.receipts, { recursive: true });
  const fileName = `${order.orderReference}.pdf`;
  const filePath = path.join(paths.receipts, fileName);

  const doc = new PDFDocument({
    size: 'A4',
    // small bottom margin so the footer can be drawn without triggering an automatic page break
    margins: { top: 48, left: 48, right: 48, bottom: 16 },
    bufferPages: true,
    info: { Title: `Order request ${order.orderReference}`, Author: settings.companyName, Subject: 'Order request receipt' },
  });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  const pageW = doc.page.width;
  const left = 48;
  const right = pageW - 48;
  const money = (v: Parameters<typeof formatMoney>[0]) => formatMoney(v, order.currency);

  // ---- Header band
  doc.rect(0, 0, pageW, 130).fill(INK);
  doc.rect(0, 130, pageW, 3).fill(RED);
  try {
    doc.image(pickLogo(settings), left, 24, { fit: [104, 82] });
  } catch {
    /* logo is optional */
  }
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(24).text(settings.companyName.toUpperCase(), 168, 38, { characterSpacing: 2 });
  doc.fillColor('#B9B9BE').font('Helvetica').fontSize(9).text('PERFORMANCE GEAR', 168, 68, { characterSpacing: 3 });
  doc.fillColor('#B9B9BE').fontSize(9).text(settings.tagline.toUpperCase(), 168, 84, { characterSpacing: 1, width: 240 });

  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('ORDER REQUEST', right - 180, 38, { width: 180, align: 'right', characterSpacing: 2 });
  doc.fillColor('#FFFFFF').fontSize(14).text(`#${order.orderReference}`, right - 220, 54, { width: 220, align: 'right' });
  doc
    .fillColor('#B9B9BE')
    .font('Helvetica')
    .fontSize(9)
    .text(
      order.createdAt.toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC',
      right - 220,
      76,
      { width: 220, align: 'right' },
    );

  // ---- Parties
  let y = 162;
  const label = (t: string, x: number, yy: number) =>
    doc.fillColor(STEEL).font('Helvetica-Bold').fontSize(8).text(t, x, yy, { characterSpacing: 1.5 });

  label('CUSTOMER', left, y);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(11).text(order.customerName, left, y + 14, { width: 240 });
  doc.font('Helvetica').fontSize(10).fillColor('#333333');
  doc.text(order.customerEmail, left, doc.y + 2, { width: 240 });
  doc.text(order.customerPhone, left, doc.y + 2, { width: 240 });
  const leftBottom = doc.y;

  label('ISSUED BY', 320, y);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(11).text(settings.companyName, 320, y + 14, { width: right - 320 });
  doc.font('Helvetica').fontSize(10).fillColor('#333333');
  if (settings.companyEmail) doc.text(settings.companyEmail, 320, doc.y + 2, { width: right - 320 });
  if (settings.whatsappNumber) doc.text(`WhatsApp: +${settings.whatsappNumber}`, 320, doc.y + 2, { width: right - 320 });
  if (settings.address) doc.text(settings.address, 320, doc.y + 2, { width: right - 320 });

  y = Math.max(leftBottom, doc.y) + 18;

  // ---- Status note
  doc.roundedRect(left, y, right - left, 34, 3).fill('#F4F4F5');
  doc.rect(left, y, 3, 34).fill(RED);
  doc
    .fillColor('#333333')
    .font('Helvetica')
    .fontSize(8.5)
    .text(
      'This document is an ORDER REQUEST, not an invoice or proof of payment. The order is confirmed only after ' +
        `${settings.companyName} contacts you. No payment has been taken.`,
      left + 12,
      y + 8,
      { width: right - left - 24 },
    );
  y += 52;

  // ---- Items table
  const cols = { item: left, qty: 330, unit: 380, total: 470 };
  const drawHeader = () => {
    doc.rect(left, y, right - left, 24).fill(INK);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
    doc.text('PRODUCT', cols.item + 10, y + 8, { characterSpacing: 1 });
    doc.text('QTY', cols.qty, y + 8, { width: 40, align: 'center', characterSpacing: 1 });
    doc.text('UNIT PRICE', cols.unit, y + 8, { width: 80, align: 'right', characterSpacing: 1 });
    doc.text('LINE TOTAL', cols.total, y + 8, { width: right - cols.total - 10, align: 'right', characterSpacing: 1 });
    y += 24;
  };
  drawHeader();

  order.items.forEach((item, idx) => {
    const nameH = doc.font('Helvetica').fontSize(10).heightOfString(item.productName, { width: cols.qty - cols.item - 20 });
    const rowH = Math.max(28, nameH + 14);
    if (y + rowH > doc.page.height - 160) {
      doc.addPage();
      y = 48;
      drawHeader();
    }
    if (idx % 2 === 1) doc.rect(left, y, right - left, rowH).fill('#FAFAFA');
    doc.fillColor(INK).font('Helvetica').fontSize(10);
    doc.text(item.productName, cols.item + 10, y + 8, { width: cols.qty - cols.item - 20 });
    doc.text(String(item.quantity), cols.qty, y + 8, { width: 40, align: 'center' });
    doc.text(money(item.unitPrice), cols.unit, y + 8, { width: 80, align: 'right' });
    doc.font('Helvetica-Bold').text(money(item.lineTotal), cols.total, y + 8, { width: right - cols.total - 10, align: 'right' });
    y += rowH;
    doc.moveTo(left, y).lineTo(right, y).lineWidth(0.5).strokeColor(LINE).stroke();
  });

  // ---- Totals
  y += 14;
  if (y > doc.page.height - 170) {
    doc.addPage();
    y = 48;
  }
  const tx = 340;
  doc.fillColor('#555555').font('Helvetica').fontSize(10).text('Subtotal', tx, y, { width: 100 });
  doc.fillColor(INK).text(money(order.subtotal), tx + 100, y, { width: right - tx - 110, align: 'right' });
  y += 20;
  doc.rect(tx, y, right - tx, 34).fill(INK);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('GRAND TOTAL', tx + 12, y + 12, { characterSpacing: 1.5 });
  doc.fontSize(13).text(money(order.total), tx + 100, y + 10, { width: right - tx - 112, align: 'right' });
  y += 54;

  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);
  doc.fillColor(STEEL).font('Helvetica').fontSize(9).text(`${itemCount} item(s) · Currency: ${order.currency}`, left, y - 46);

  if (order.notes) {
    label('CUSTOMER NOTES', left, y);
    doc.fillColor('#333333').font('Helvetica').fontSize(9.5).text(order.notes, left, y + 13, { width: right - left });
    y = doc.y + 16;
  }

  // ---- Next steps
  label('NEXT STEPS', left, y);
  doc
    .fillColor('#333333')
    .font('Helvetica')
    .fontSize(9.5)
    .text(
      `1. Send this PDF to ${settings.companyName} on WhatsApp${settings.whatsappNumber ? ` (+${settings.whatsappNumber})` : ''}, quoting #${order.orderReference}.\n` +
        '2. Our team will confirm availability, final price and delivery details with you.\n' +
        '3. Your order is confirmed only once our team has contacted you.',
      left,
      y + 13,
      { width: right - left, lineGap: 3 },
    );

  // ---- Footer on every page
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const fy = doc.page.height - 48;
    doc.moveTo(left, fy - 10).lineTo(right, fy - 10).lineWidth(0.5).strokeColor(LINE).stroke();
    doc
      .fillColor(STEEL)
      .font('Helvetica')
      .fontSize(8)
      .text(`${settings.companyName.toUpperCase()} · TRAIN HARD. STAY UNDENIABLE.`, left, fy, { lineBreak: false, characterSpacing: 1 });
    doc.text(`Page ${i - range.start + 1} of ${range.count}`, right - 100, fy, { width: 100, align: 'right', lineBreak: false });
  }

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
