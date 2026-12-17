import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Order } from '../types';
import { formatMoney } from '../utils/format';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '../components/ui/Feedback';
import { OrderSteps } from '../components/ui/Misc';
import { EmailStatus, ReceiptPreview, SendOnWhatsapp, useReceiptFile } from '../components/order/ReceiptViews';

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } } };

/** Step 3: the receipt is ready — send the PDF to the company on WhatsApp. */
export default function OrderRequestPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get<{ order: Order }>(`/orders/${id}`), [id]);
  useDocumentTitle(data ? `Receipt ${data.order.orderReference}` : 'Receipt');

  if (loading) return <Spinner className="min-h-[60vh]" label="Loading receipt" />;
  if (error) return error.status === 404 ? <EmptyState title="Order request not found" action={<Button to="/account">My account</Button>} /> : <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return null;
  return <Ready order={data.order} reload={reload} />;
}

function Ready({ order, reload }: { order: Order; reload: () => void }) {
  const file = useReceiptFile(order);
  return (
    <>
      <OrderSteps current={3} />
      <motion.div {...enter} className="mt-6 flex items-center gap-4 rounded border border-success/40 bg-success-container/40 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-success/40 bg-success-container">
          <CheckCircle2 className="h-6 w-6 text-success-on" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h1 className="text-headline-sm text-on-surface sm:text-headline-md">Your receipt is ready</h1>
          <p className="text-xs text-on-surface-variant">
            Order <span className="mono text-on-surface">#{order.orderReference}</span> · {formatMoney(order.total, order.currency)} · not confirmed until our team replies
          </p>
        </div>
      </motion.div>

      <div className="mt-5 grid items-start gap-6 md:grid-cols-2">
        <div className="space-y-3 md:sticky md:top-24 md:order-2">
          <SendOnWhatsapp order={order} file={file} />
          <EmailStatus order={order} onChanged={reload} />
          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <Button variant="ghost" size="sm" to="/account">My orders</Button>
            <Button variant="ghost" size="sm" to="/products">Continue shopping</Button>
          </div>
        </div>
        <motion.div {...enter} className="md:order-1">
          <ReceiptPreview order={order} />
        </motion.div>
      </div>
    </>
  );
}
