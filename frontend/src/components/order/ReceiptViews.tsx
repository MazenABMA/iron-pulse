import { useState } from 'react';
import { CheckCircle2, Clock, Download, Mail, MessageCircle, Paperclip } from 'lucide-react';
import { api, ApiError, downloadFile } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import type { Order } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Feedback';
import { StatusBadge } from '../ui/Misc';

export function useReceiptActions(order: Order, onChanged?: () => void) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadFile(`/orders/${order.id}/pdf`, `IRON-PULSE-${order.orderReference}.pdf`);
      toast.success('PDF downloaded', 'Attach it to your WhatsApp message.');
    } catch (e) {
      toast.error('Download failed', e instanceof ApiError ? e.message : undefined);
    } finally {
      setDownloading(false);
    }
  };

  const resend = async () => {
    setSending(true);
    try {
      const r = await api.post<{ message: string }>(`/orders/${order.id}/resend-email`);
      toast.success('Email sent', r.message);
    } catch (e) {
      // Only a 2xx from the API means SMTP accepted the message.
      toast.error('Email not sent', e instanceof ApiError ? e.message : undefined);
    } finally {
      setSending(false);
      onChanged?.();
    }
  };
  return { download, downloading, resend, sending };
}

/** On-screen preview of the PDF receipt (Stitch mobile 06). */
export function ReceiptPreview({ order }: { order: Order }) {
  const { settings, logoUrl } = useSettings();
  const money = (v: number) => formatMoney(v, order.currency);
  return (
    <div className="rounded border border-outline-variant bg-surface-container p-5">
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-4">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="" className="h-10 w-10 rounded-sm border border-outline-variant bg-background object-contain p-0.5" />
          <div>
            <p className="font-headline text-headline-sm uppercase text-on-surface">{settings.companyName}</p>
            <p className="text-xs text-on-surface-variant">Order request receipt</p>
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 rounded border border-outline-variant bg-surface-lowest p-4">
        <div>
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Reference</p>
          <p className="mono mt-0.5 text-sm text-on-surface">{order.orderReference}</p>
        </div>
        <div>
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Date</p>
          <p className="mt-0.5 text-sm text-on-surface">{formatDate(order.createdAt)}</p>
        </div>
        <div className="col-span-2 border-t border-outline-variant pt-3">
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Customer</p>
          <p className="mt-0.5 text-sm text-on-surface">{order.customerName} · <span className="mono">{order.customerPhone}</span></p>
          <p className="text-xs text-on-surface-variant">{order.customerEmail}</p>
        </div>
      </div>
      <ul className="mt-2 divide-y divide-outline-variant">
        {order.items?.map((i) => (
          <li key={i.id} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm text-on-surface">{i.productName}</p>
              <p className="mono text-[11px] text-on-surface-variant">{i.quantity} × {money(i.unitPrice)}</p>
            </div>
            <span className="mono shrink-0 text-sm text-on-surface">{money(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-outline-variant pt-4">
        <span className="text-base font-semibold text-on-surface">Grand total</span>
        <span className="mono text-2xl text-on-surface">{money(order.total)}</span>
      </div>
      {order.notes && <p className="mt-4 whitespace-pre-line rounded border border-outline-variant bg-surface-lowest p-3 text-xs text-on-surface-variant">{order.notes}</p>}
    </div>
  );
}

export function EmailStatusLine({ order }: { order: Order }) {
  if (order.emailStatus === 'SENT')
    return <p className="flex items-center gap-2 text-xs text-success-on"><CheckCircle2 className="h-3.5 w-3.5" /> Emailed to {order.customerEmail}{order.emailSentAt && ` · ${formatDate(order.emailSentAt, true)}`}</p>;
  if (order.emailStatus === 'FAILED')
    return <Alert tone="warning">We couldn't email your receipt. Your order request is saved — download the PDF or retry the email.</Alert>;
  return <p className="flex items-center gap-2 text-xs text-on-surface-variant"><Mail className="h-3.5 w-3.5" /> Email pending</p>;
}

/** Step 4 — send via WhatsApp (Stitch mobile 07). The customer attaches the PDF manually. */
export function WhatsappSendCard({ order, onDownload, downloading }: { order: Order; onDownload: () => void; downloading: boolean }) {
  const { settings } = useSettings();
  return (
    <div className="rounded border border-outline bg-surface-container p-5">
      <h3 className="text-base font-semibold text-on-surface">Send order request via WhatsApp</h3>
      <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
        Download your PDF receipt, open WhatsApp, and <strong className="text-on-surface">attach the PDF</strong> to your message to send your order request to {settings.companyName}.
      </p>
      <div className="mt-5 space-y-2">
        <Button fullWidth size="lg" variant="secondary" onClick={onDownload} loading={downloading} icon={<Download className="h-4 w-4" />}>Download PDF receipt</Button>
        {order.whatsappUrl ? (
          <Button fullWidth size="lg" variant="whatsapp" href={order.whatsappUrl} icon={<MessageCircle className="h-4 w-4" />}>Open WhatsApp</Button>
        ) : (
          <Alert tone="warning">The company WhatsApp number is not configured yet. Please contact us by email{settings.companyEmail ? ` at ${settings.companyEmail}` : ''}.</Alert>
        )}
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-on-surface-variant">
        <Paperclip className="mt-0.5 h-3 w-3 shrink-0" /> WhatsApp does not receive files automatically — the message is prefilled with your reference, the PDF must be attached by you.
      </p>
      {settings.whatsappNumber && <p className="mono mt-3 text-center text-xs text-on-surface-variant">{settings.companyName} WhatsApp: +{settings.whatsappNumber}</p>}
    </div>
  );
}

export function OrderReadyCard({ order }: { order: Order }) {
  return (
    <div className="rounded border border-outline-variant bg-surface-container p-6 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-success/40 bg-success-container">
        <CheckCircle2 className="h-7 w-7 text-success-on" strokeWidth={1.75} />
      </span>
      <h2 className="mt-4 text-headline-md text-on-surface">Order request ready</h2>
      <span className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-warning/50 bg-warning-container px-2.5 py-1 text-label-sm uppercase tracking-wider text-warning-on">
        <Clock className="h-3.5 w-3.5" /> Pending confirmation
      </span>
      <div className="mt-5 flex justify-between border-t border-outline-variant pt-4 text-left">
        <div>
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Order reference</p>
          <p className="mono mt-0.5 text-sm text-on-surface">{order.orderReference}</p>
        </div>
        <div className="text-right">
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Order total</p>
          <p className="mono mt-0.5 text-sm text-on-surface">{formatMoney(order.total, order.currency)}</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-on-surface-variant">This is not a payment and the order is not confirmed until our team contacts you.</p>
    </div>
  );
}
