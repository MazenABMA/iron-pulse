import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Mail, MessageCircle, Paperclip, Share2 } from 'lucide-react';
import { api, ApiError, fetchBlob, saveBlob } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import type { Order, OrderStatus } from '../../types';
import { cn, formatDate, formatMoney } from '../../utils/format';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Feedback';

const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Pending confirmation', cls: 'bg-[#FEF3C7] text-[#92400E]' },
  CONTACTED: { label: 'Contacted', cls: 'bg-[#DBEAFE] text-[#1E40AF]' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-[#DCFCE7] text-[#166534]' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-[#FEE2E2] text-[#991B1B]' },
};

/** The prefilled WhatsApp text, taken from the server-built wa.me link. */
function whatsappText(order: Order) {
  try {
    return order.whatsappUrl ? new URL(order.whatsappUrl).searchParams.get('text') ?? '' : '';
  } catch {
    return '';
  }
}

function canShareFiles() {
  try {
    const probe = new File(['%PDF'], 'probe.pdf', { type: 'application/pdf' });
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Loads the receipt PDF once (authorized request) so it can be downloaded or handed to the phone's share sheet
 * immediately on tap — browsers only allow sharing directly inside the tap, with no network wait in between.
 */
export function useReceiptFile(order: Order) {
  const toast = useToast();
  const { settings } = useSettings();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const shareSupported = useMemo(canShareFiles, []);
  const fileName = `${settings.companyName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'receipt'}-receipt-${order.orderReference}.pdf`;

  useEffect(() => {
    let cancelled = false;
    setBlob(null);
    setLoadError('');
    fetchBlob(`/orders/${order.id}/pdf`)
      .then((b) => !cancelled && setBlob(b))
      .catch((e) => !cancelled && setLoadError(e instanceof ApiError ? e.message : 'Could not load the PDF'));
    return () => {
      cancelled = true;
    };
  }, [order.id]);

  const getBlob = useCallback(async () => blob ?? (await fetchBlob(`/orders/${order.id}/pdf`)), [blob, order.id]);

  const download = async () => {
    setBusy(true);
    try {
      saveBlob(await getBlob(), fileName);
      toast.success('PDF downloaded', 'Attach it in your WhatsApp chat with us.');
    } catch (e) {
      toast.error('Download failed', e instanceof ApiError ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: 'application/pdf' });
    try {
      await navigator.share({ files: [file], text: whatsappText(order) });
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return; // user closed the share sheet
      toast.error('Sharing is not available', 'Download the PDF and attach it in WhatsApp instead.');
    }
  };

  return { ready: !!blob, loadError, busy, download, share, shareSupported };
}

export function useResendEmail(order: Order, onChanged?: () => void) {
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const resend = async () => {
    setSending(true);
    try {
      const r = await api.post<{ message: string }>(`/orders/${order.id}/resend-email`);
      toast.success('Email sent', r.message);
    } catch (e) {
      // Only a 2xx from the API means the mail server accepted the message.
      toast.error('Email not sent', e instanceof ApiError ? e.message : undefined);
    } finally {
      setSending(false);
      onChanged?.();
    }
  };
  return { resend, sending };
}

const Dashed = () => <div className="my-4 border-t border-dashed border-[#C9CCD2]" />;

function Row({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="shrink-0 pt-0.5 text-[10px] uppercase tracking-[0.08em] text-[#6B7280]">{label}</span>
      <span dir="auto" className={cn('min-w-0 break-words text-right text-[13px] text-[#1F2328]', className)}>{children}</span>
    </div>
  );
}

/** On-screen copy of the PDF receipt: same paper look and the same information. */
export function ReceiptPreview({ order }: { order: Order }) {
  const { settings, logoUrl } = useSettings();
  const money = (v: number) => formatMoney(v, order.currency);
  const created = new Date(order.createdAt);
  const count = order.items?.reduce((n, i) => n + i.quantity, 0) ?? 0;
  const st = STATUS[order.status];

  return (
    <div className="mx-auto w-full max-w-[400px] rounded-sm bg-[#E6E7EA] p-2.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)]">
      <div className="bg-white text-[#1F2328]">
        <div className="bg-[#0B0C0E] px-6 pb-4 pt-4 text-center">
          <img src={logoUrl} alt="" className="mx-auto h-11 w-11 object-contain" />
          <p className="mt-2 font-headline text-xl uppercase tracking-[0.12em] text-white">{settings.companyName}</p>
          {settings.tagline && <p className="mt-0.5 text-[9px] uppercase tracking-[0.15em] text-[#A1A8B3]">{settings.tagline}</p>}
        </div>
        <div className="h-[3px] bg-[#DC2626]" />

        <div className="px-6 pb-6 pt-5">
          <p className="text-center font-headline text-lg uppercase tracking-[0.25em] text-[#0B0C0E]">Order receipt</p>
          <p className="mt-2 text-center">
            <span className={cn('inline-block rounded-sm px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]', st.cls)}>{st.label}</span>
          </p>

          <div className="mt-4">
            <Row label="Receipt no." className="font-mono font-bold text-[#0B0C0E]">#{order.orderReference}</Row>
            <Row label="Date" className="font-mono">{formatDate(order.createdAt)}</Row>
            <Row label="Time" className="font-mono">{created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Row>
          </div>

          <Dashed />
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#DC2626]">Customer</p>
          <Row label="Name" className="font-semibold text-[#0B0C0E]">{order.customerName}</Row>
          <Row label="Email">{order.customerEmail}</Row>
          <Row label="Phone" className="font-mono">{order.customerPhone}</Row>
          <Row label="Address" className="whitespace-pre-line">{order.customerAddress || '—'}</Row>

          <Dashed />
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#DC2626]">Items ({count})</p>
          <ul className="space-y-3">
            {order.items?.map((i) => (
              <li key={i.id}>
                <p dir="auto" className="text-[13px] font-semibold text-[#0B0C0E]">{i.productName}</p>
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-[#6B7280]">{i.quantity} × {money(i.unitPrice)}</span>
                  <span className="text-[#0B0C0E]">{money(i.lineTotal)}</span>
                </div>
              </li>
            ))}
          </ul>

          <Dashed />
          <Row label="Subtotal" className="font-mono">{money(order.subtotal)}</Row>
          <Row label="Delivery" className="text-xs text-[#6B7280]">Confirmed on WhatsApp</Row>
          <div className="mt-2 flex items-baseline justify-between border-y-[3px] border-double border-[#0B0C0E] py-2.5">
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#0B0C0E]">Total</span>
            <span className="font-mono text-2xl font-bold text-[#0B0C0E]">{money(order.total)}</span>
          </div>

          <p className="mt-4 border-l-[3px] border-[#DC2626] bg-[#F4F5F7] px-3 py-2.5 text-[11px] leading-relaxed text-[#1F2328]">
            This is an order request — not an invoice or proof of payment. No payment has been taken. Your order is confirmed once {settings.companyName} contacts you.
          </p>

          {order.notes && (
            <>
              <p className="mb-1 mt-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#DC2626]">Notes</p>
              <p dir="auto" className="whitespace-pre-line text-xs text-[#1F2328]">{order.notes}</p>
            </>
          )}
        </div>
      </div>
      {/* torn paper edge */}
      <div
        aria-hidden
        className="h-2"
        style={{
          background: 'linear-gradient(-45deg, transparent 5px, #fff 0) 0 0 / 10px 10px repeat-x, linear-gradient(45deg, transparent 5px, #fff 0) 0 0 / 10px 10px repeat-x',
        }}
      />
    </div>
  );
}

export function EmailStatus({ order, onChanged }: { order: Order; onChanged?: () => void }) {
  const { resend, sending } = useResendEmail(order, onChanged);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-outline-variant bg-surface-container px-4 py-3">
      {order.emailStatus === 'SENT' ? (
        <p className="flex items-center gap-2 text-xs text-success-on">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> A copy was emailed to {order.customerEmail}
        </p>
      ) : order.emailStatus === 'FAILED' ? (
        <p className="flex items-center gap-2 text-xs text-warning-on">
          <Mail className="h-3.5 w-3.5 shrink-0" /> We couldn't email your receipt. Your order is saved.
        </p>
      ) : (
        <p className="flex items-center gap-2 text-xs text-on-surface-variant"><Mail className="h-3.5 w-3.5 shrink-0" /> Email pending</p>
      )}
      <Button size="sm" variant="ghost" onClick={resend} loading={sending}>
        {order.emailStatus === 'SENT' ? 'Email again' : 'Retry email'}
      </Button>
    </div>
  );
}

/**
 * How the customer gets the PDF to the company on WhatsApp.
 * - Phones (and browsers that can share files): the share sheet hands the PDF itself to WhatsApp.
 * - Everywhere: open the company chat with the message prefilled, then attach the downloaded PDF.
 * WhatsApp never receives the file automatically; the customer always sends it.
 */
export function SendOnWhatsapp({ order, file }: { order: Order; file: ReturnType<typeof useReceiptFile> }) {
  const { settings } = useSettings();
  const number = settings.whatsappNumber ? `+${settings.whatsappNumber}` : '';

  return (
    <div className="rounded border border-outline bg-surface-container p-5">
      <h2 className="text-headline-sm text-on-surface">Send it to us on WhatsApp</h2>
      <p className="mt-1 text-sm text-on-surface-variant">Our team confirms your order, sizes and delivery in the chat.</p>

      {file.loadError && <Alert tone="error" className="mt-4">{file.loadError}</Alert>}

      {file.shareSupported ? (
        <>
          <Button className="mt-5" fullWidth size="lg" variant="whatsapp" onClick={file.share} disabled={!file.ready} icon={<Share2 className="h-4 w-4" />}>
            {file.ready ? 'Share PDF to WhatsApp' : 'Preparing PDF…'}
          </Button>
          <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
            Pick <strong className="text-on-surface">WhatsApp</strong>, then choose the {settings.companyName} chat{number && <> (<span className="mono">{number}</span>)</>} and tap send.
          </p>
          <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-widest text-on-surface-variant">
            <span className="h-px flex-1 bg-outline-variant" /> or <span className="h-px flex-1 bg-outline-variant" />
          </div>
        </>
      ) : (
        <ol className="mt-4 space-y-2 text-sm text-on-surface-variant">
          {['Download your PDF receipt.', `Open the ${settings.companyName} chat — your message is already written.`, 'Attach the PDF (📎) and send.'].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="mono flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-surface-high text-[11px] text-on-surface">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      )}

      <div className={cn('grid gap-2', !file.shareSupported && 'mt-5')}>
        <Button fullWidth size={file.shareSupported ? 'md' : 'lg'} variant="secondary" onClick={file.download} loading={file.busy} icon={<Download className="h-4 w-4" />}>
          Download PDF
        </Button>
        {order.whatsappUrl ? (
          <Button fullWidth size={file.shareSupported ? 'md' : 'lg'} variant={file.shareSupported ? 'secondary' : 'whatsapp'} href={order.whatsappUrl} icon={<MessageCircle className="h-4 w-4" />}>
            Open {settings.companyName} chat
          </Button>
        ) : (
          <Alert tone="warning">Our WhatsApp number isn't set up yet. Please email us{settings.companyEmail ? ` at ${settings.companyEmail}` : ''} with your receipt.</Alert>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-on-surface-variant">
        <Paperclip className="mt-0.5 h-3 w-3 shrink-0" />
        Opening the chat only writes the message for you — remember to attach the PDF before sending.
      </p>
    </div>
  );
}
