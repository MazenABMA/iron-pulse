import nodemailer, { type Transporter } from 'nodemailer';
import type { Order, OrderItem, Settings } from '@prisma/client';
import { env } from '../config/env';
import { formatMoney } from '../utils/money';
import { buildWhatsappUrl } from '../utils/whatsapp';

let transporter: Transporter | null = null;

export const isEmailConfigured = () => Boolean(env.SMTP_HOST);

function getTransporter(): Transporter {
  if (!isEmailConfigured()) throw new Error('SMTP is not configured (SMTP_HOST is empty)');
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transporter;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function layout(settings: Settings, title: string, body: string) {
  const name = esc(settings.companyName.toUpperCase());
  return `<!doctype html><html><body style="margin:0;background:#0B0C0E;font-family:Arial,Helvetica,sans-serif;color:#e8e8ea">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0C0E;padding:32px 12px">
  <tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#1D2128;border:1px solid #262B34">
    <tr><td style="padding:28px 32px;border-bottom:3px solid #DC2626">
      <div style="font-size:26px;font-weight:800;letter-spacing:4px;color:#fff">${name}</div>
      <div style="font-size:11px;letter-spacing:3px;color:#8a8a8f;margin-top:4px">PERFORMANCE GEAR</div>
    </td></tr>
    <tr><td style="padding:32px">
      <h1 style="margin:0 0 16px;font-size:20px;letter-spacing:1px;color:#fff;text-transform:uppercase">${esc(title)}</h1>
      ${body}
    </td></tr>
    <tr><td style="padding:20px 32px;border-top:1px solid #262B34;font-size:11px;letter-spacing:2px;color:#6f6f75">
      BUILT IN SILENCE. DEFINED BY <span style="color:#DC2626">RESULTS.</span>
    </td></tr>
  </table></td></tr></table></body></html>`;
}

function from(settings: Settings) {
  return env.SMTP_FROM || `${settings.companyName} <${settings.companyEmail}>`;
}

export async function sendOrderReceiptEmail(order: Order & { items: OrderItem[] }, settings: Settings, pdfAbsPath: string) {
  const money = (v: Parameters<typeof formatMoney>[0]) => formatMoney(v, order.currency);
  const wa = buildWhatsappUrl(settings.whatsappNumber, order.orderReference, settings.companyName);
  const rows = order.items
    .map(
      (i) => `<tr>
        <td dir="auto" style="padding:10px 0;border-bottom:1px solid #262B34;color:#e8e8ea">${esc(i.productName)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #262B34;color:#b9b9be;text-align:center">${i.quantity}</td>
        <td style="padding:10px 0;border-bottom:1px solid #262B34;color:#fff;text-align:right">${money(i.lineTotal)}</td></tr>`,
    )
    .join('');

  const body = `
    <p style="margin:0 0 12px;line-height:1.6;color:#c9c9ce">Hi ${esc(order.customerName)},</p>
    <p style="margin:0 0 20px;line-height:1.6;color:#c9c9ce">We received your order request
      <strong style="color:#fff">#${esc(order.orderReference)}</strong>. Your PDF receipt is attached to this email.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
      <tr><th align="left" style="font-size:10px;letter-spacing:2px;color:#8a8a8f;padding-bottom:6px">PRODUCT</th>
          <th style="font-size:10px;letter-spacing:2px;color:#8a8a8f;padding-bottom:6px">QTY</th>
          <th align="right" style="font-size:10px;letter-spacing:2px;color:#8a8a8f;padding-bottom:6px">TOTAL</th></tr>
      ${rows}
      <tr><td colspan="2" style="padding:14px 0;font-weight:700;letter-spacing:2px;color:#fff">GRAND TOTAL</td>
          <td style="padding:14px 0;text-align:right;font-weight:700;font-size:18px;color:#fff">${money(order.total)}</td></tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;font-size:13px;line-height:1.6;color:#c9c9ce">
      <tr><td colspan="2" style="font-size:10px;letter-spacing:2px;color:#8a8a8f;padding-bottom:6px">CUSTOMER DETAILS</td></tr>
      ${[
        ['Name', order.customerName],
        ['Email', order.customerEmail],
        ['Phone', order.customerPhone],
        ['Address', order.customerAddress || '—'],
      ]
        .map(([k, v]) => `<tr><td style="width:90px;color:#8a8a8f;vertical-align:top;padding:2px 0">${k}</td><td dir="auto" style="color:#e8e8ea;padding:2px 0">${esc(v)}</td></tr>`)
        .join('')}
    </table>
    <div style="margin:20px 0;padding:14px 16px;background:#1c1c1f;border-left:3px solid #DC2626;font-size:13px;line-height:1.6;color:#c9c9ce">
      <strong style="color:#fff">Next step:</strong> send the attached PDF to us on WhatsApp so our team can confirm availability and delivery.
      This is an order request — no payment has been taken and the order is not yet confirmed.
    </div>
    ${
      wa
        ? `<a href="${esc(wa)}" style="display:inline-block;background:#DC2626;color:#fff;text-decoration:none;padding:14px 26px;font-weight:700;letter-spacing:2px;font-size:12px">MESSAGE US ON WHATSAPP</a>`
        : ''
    }`;

  await getTransporter().sendMail({
    from: from(settings),
    to: order.customerEmail,
    replyTo: settings.companyEmail || undefined,
    subject: `${settings.companyName} — Order request #${order.orderReference}`,
    text:
      `Hi ${order.customerName},\n\nWe received your order request #${order.orderReference}. ` +
      `Total: ${money(order.total)}. Your PDF receipt is attached.\n\n` +
      `Name: ${order.customerName}\nPhone: ${order.customerPhone}\nAddress: ${order.customerAddress || '-'}\n\n` +
      `Next step: send the PDF to us on WhatsApp${wa ? `: ${wa}` : ''}.\n` +
      'This is an order request — no payment has been taken and the order is not yet confirmed.\n',
    html: layout(settings, 'Order request received', body),
    attachments: [{ filename: `${order.orderReference}.pdf`, path: pdfAbsPath, contentType: 'application/pdf' }],
  });
}

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string, settings: Settings) {
  const body = `
    <p style="margin:0 0 12px;line-height:1.6;color:#c9c9ce">Hi ${esc(name)},</p>
    <p style="margin:0 0 20px;line-height:1.6;color:#c9c9ce">We received a request to reset your password. This link is valid for 1 hour.</p>
    <a href="${esc(resetUrl)}" style="display:inline-block;background:#DC2626;color:#fff;text-decoration:none;padding:14px 26px;font-weight:700;letter-spacing:2px;font-size:12px">RESET PASSWORD</a>
    <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#8a8a8f">If you did not request this, you can safely ignore this email.</p>`;
  await getTransporter().sendMail({
    from: from(settings),
    to,
    subject: `${settings.companyName} — Reset your password`,
    text: `Hi ${name},\n\nReset your password (valid for 1 hour): ${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: layout(settings, 'Reset your password', body),
  });
}
