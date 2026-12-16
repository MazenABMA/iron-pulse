import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { Order } from '../../types';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback';
import { Page, PageHeader } from '../../components/ui/Misc';
import { EmailStatusLine, ReceiptPreview, WhatsappSendCard, useReceiptActions } from '../../components/order/ReceiptViews';

export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get<{ order: Order }>(`/orders/${id}`), [id]);
  useDocumentTitle(data ? `Order ${data.order.orderReference}` : 'Order');

  if (loading) return <Spinner className="min-h-[70vh]" label="Loading order" />;
  if (error)
    return <Page>{error.status === 404 ? <EmptyState title="Order request not found" action={<Button to="/account">My account</Button>} /> : <ErrorState message={error.message} onRetry={reload} />}</Page>;
  if (!data) return null;
  return <Detail order={data.order} reload={reload} />;
}

function Detail({ order, reload }: { order: Order; reload: () => void }) {
  const { download, downloading, resend, sending } = useReceiptActions(order, reload);
  return (
    <Page>
      <Link to="/account" className="mb-6 inline-flex items-center gap-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface">
        <ArrowLeft className="h-3.5 w-3.5" /> Customer account
      </Link>
      <PageHeader title={`Order ${order.orderReference}`} subtitle="Order request — not a payment. Confirmed only after our team contacts you on WhatsApp." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-3">
          <ReceiptPreview order={order} />
          <EmailStatusLine order={order} />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <WhatsappSendCard order={order} onDownload={download} downloading={downloading} />
          <Button fullWidth variant="secondary" onClick={resend} loading={sending}>
            {order.emailStatus === 'SENT' ? 'Resend receipt email' : 'Retry receipt email'}
          </Button>
        </div>
      </div>
    </Page>
  );
}
