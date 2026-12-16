import { useSearchParams, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Mail } from 'lucide-react';
import { api } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Order } from '../types';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '../components/ui/Feedback';
import { OrderSteps } from '../components/ui/Misc';
import { EmailStatusLine, OrderReadyCard, ReceiptPreview, WhatsappSendCard, useReceiptActions } from '../components/order/ReceiptViews';

const slide = { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }, exit: { opacity: 0, x: -16, transition: { duration: 0.15 } } };

/** Steps 3 (PDF receipt) and 4 (WhatsApp send) of the order-request flow. */
export default function OrderRequestPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const step = params.get('step') === 'whatsapp' ? 4 : 3;
  const { data, loading, error, reload } = useFetch(() => api.get<{ order: Order }>(`/orders/${id}`), [id]);
  useDocumentTitle(data ? `Order ${data.order.orderReference}` : 'Order request');

  if (loading) return <Spinner className="min-h-[60vh]" label="Loading receipt" />;
  if (error) return error.status === 404 ? <EmptyState title="Order request not found" action={<Button to="/account">My account</Button>} /> : <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return null;
  return <Flow order={data.order} step={step} reload={reload} goWhatsapp={() => setParams({ step: 'whatsapp' })} goReceipt={() => setParams({})} />;
}

function Flow({ order, step, reload, goWhatsapp, goReceipt }: { order: Order; step: 3 | 4; reload: () => void; goWhatsapp: () => void; goReceipt: () => void }) {
  const { download, downloading, resend, sending } = useReceiptActions(order, reload);
  return (
    <>
      <OrderSteps current={step} />
      <AnimatePresence mode="wait">
        {step === 3 ? (
          <motion.div key="receipt" {...slide} className="mt-6 space-y-4">
            <h1 className="text-headline-md text-on-surface sm:text-headline-lg">Step 3: PDF receipt</h1>
            <ReceiptPreview order={order} />
            <EmailStatusLine order={order} />
            <div className="grid gap-2 sm:grid-cols-2">
              <Button size="lg" onClick={download} loading={downloading}>Download PDF receipt</Button>
              <Button size="lg" variant="secondary" onClick={resend} loading={sending} icon={<Mail className="h-4 w-4" />}>
                {order.emailStatus === 'SENT' ? 'Send receipt to email again' : 'Send receipt to email'}
              </Button>
            </div>
            <div className="pt-2 text-center">
              <button onClick={goWhatsapp} className="inline-flex items-center gap-2 text-label-md uppercase tracking-wider text-on-primary-container hover:text-white">
                Continue to WhatsApp submission <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="wa" {...slide} className="mt-6 space-y-4">
            <OrderReadyCard order={order} />
            <WhatsappSendCard order={order} onDownload={download} downloading={downloading} />
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Button variant="ghost" onClick={goReceipt}>View receipt</Button>
              <Button variant="secondary" to="/account">My order requests</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
