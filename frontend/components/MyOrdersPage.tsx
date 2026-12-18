import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  XCircle,
  Eye,
  X,
  AlertTriangle,
  Download,
  LoaderCircle,
  Search,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateOrderStatus } from '../i18n/translations';
import { apiRequest, formatDate, formatDateTime, formatMMK } from '../lib/api';
import { Order, OrderStatus, User } from '../types';
import { BookCover } from './BookCover';
import { PaymentLogo } from './PaymentLogo';

interface MyOrdersPageProps {
  user: User | null;
  onOpenAuth: () => void;
  highlightedOrderId?: string | null;
  onOrdersChanged: () => void;
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const { lang } = useLanguage();
  const styles: Record<OrderStatus, { color: string; icon: React.ReactNode }> = {
    'Pending Verification': {
      color: 'text-[#B45309] bg-[#FEF3C7]/70 border-[#FDE68A]',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    Processing: {
      color: 'text-[#263B35] bg-[#EAE6DE]/70 border-[#D8D2C7]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    Shipped: {
      color: 'text-[#1D4ED8] bg-[#DBEAFE]/70 border-[#BFDBFE]',
      icon: <Truck className="w-3.5 h-3.5" />,
    },
    Delivered: {
      color: 'text-[#15803D] bg-[#EAE6DE]/80 border-[#86EFAC]',
      icon: <PackageCheck className="w-3.5 h-3.5" />,
    },
    Cancelled: {
      color: 'text-[#B91C1C] bg-[#FEE2E2]/70 border-[#FECACA]',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap ${cfg.color}`}
    >
      {cfg.icon}
      <span>{translateOrderStatus(status, lang)}</span>
    </span>
  );
}

export function MyOrdersPage({
  user,
  onOpenAuth,
  highlightedOrderId,
  onOrdersChanged,
}: MyOrdersPageProps) {
  const { lang, t } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [slipModalUrl, setSlipModalUrl] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchOrders = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ orders: Order[] }>('/api/orders/my');
      setOrders(res.orders);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      const res = await apiRequest<{ order: Order }>(`/api/orders/${orderId}/cancel`, {
        method: 'PUT',
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      onOrdersChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownloadReceipt = async (order: Order) => {
    setDownloadingReceiptId(order._id);
    try {
      const { downloadOrderReceiptPdf } = await import('../lib/receiptPdf');
      downloadOrderReceiptPdf(order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;

    return orders.filter((order) => {
      const created = new Date(order.createdAt);
      const localYmd = !Number.isNaN(created.getTime())
        ? `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-${String(
            created.getDate()
          ).padStart(2, '0')}`
        : '';
      const isoYmd = !Number.isNaN(created.getTime()) ? created.toISOString().slice(0, 10) : '';
      const usNumeric = !Number.isNaN(created.getTime())
        ? created.toLocaleDateString('en-US')
        : '';

      const searchable = [
        order.orderNumber,
        order.orderStatus,
        translateOrderStatus(order.orderStatus, 'my'),
        formatDate(order.createdAt),
        formatDateTime(order.createdAt),
        localYmd,
        isoYmd,
        usNumeric,
      ]
        .join(' ')
        .toLowerCase();

      return searchable.includes(q);
    });
  }, [orders, searchQuery]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#242321]">{t.orders.guestTitle}</h1>
        <p className="mt-2 text-sm text-[#5F5B54]">{t.orders.guestSub}</p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="gallery-button mt-6 px-5"
        >
          {t.orders.guestBtn}
        </button>
      </div>
    );
  }

  return (
    <div className="bh-container max-w-5xl py-12 sm:py-16">
      <section className="mb-8 grid gap-5 border-y border-bookhaven-line bg-white px-5 py-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-center sm:px-7">
        <div className="flex min-w-0 items-center gap-4">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center border border-bookhaven-gold/50 bg-bookhaven-forest font-display text-lg font-semibold text-bookhaven-cream"
          >
            {user.name.trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="bh-eyebrow">{t.orders.profileHeading}</p>
            <p className="mt-1 truncate font-display text-xl font-semibold text-bookhaven-ink">
              {user.name}
            </p>
            <p className="mt-1 break-all text-sm text-bookhaven-muted">{user.email}</p>
          </div>
        </div>
        {user.shippingAddress && (
          <div className="border-t border-bookhaven-line pt-4 text-sm sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-bookhaven-muted">
              {t.orders.profileAddress}
            </p>
            <p className="mt-2 font-medium text-bookhaven-ink">
              {user.shippingAddress.fullName}
            </p>
            <p className="mt-1 leading-6 text-bookhaven-muted">
              {user.shippingAddress.streetAddress}, {user.shippingAddress.township},{' '}
              {user.shippingAddress.city} {user.shippingAddress.postalCode}
            </p>
          </div>
        )}
      </section>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-bookhaven-line pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242321]">
            {t.orders.title}
          </h1>
          <p className="mt-1 text-sm text-[#5F5B54]">{t.orders.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={fetchOrders}
          className="gallery-button gallery-button-secondary px-4 text-xs"
        >
          {t.orders.refresh}
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-6 p-4 text-sm text-[#991B1B] bg-[#FEE2E2]/70 border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4" role="status" aria-live="polite">
          <span className="sr-only">{t.orders.loading}</span>
          {[1, 2].map((i) => (
            <div key={i} className="h-44 bg-[#EAE6DE] animate-pulse rounded-sm" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="border-y border-bookhaven-line bg-white px-6 py-16 text-center">
          <p className="font-display text-xl text-[#242321]">{t.orders.emptyTitle}</p>
          <p className="mt-1 text-sm text-[#746F66]">{t.orders.emptySub}</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#746F66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.orders.searchPlaceholder}
                aria-label={t.orders.searchAria}
                className="gallery-field py-3 pl-10 pr-9 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.orders.clearSearchAria}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#746F66] hover:text-[#242321] rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {searchQuery.trim() && (
              <p className="text-xs text-[#5F5B54] tabular-nums whitespace-nowrap">
                {t.orders.searchCount(filteredOrders.length, orders.length)}
              </p>
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="border-y border-bookhaven-line bg-white px-6 py-14 text-center">
              <p className="font-display text-xl text-[#242321]">{t.orders.noMatchTitle}</p>
              <p className="mt-1 text-sm text-[#746F66]">
                {t.orders.noMatchSub(searchQuery.trim())}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-5 px-4 py-2 text-xs font-semibold text-[#242321] bg-[#EAE6DE] hover:bg-[#D8D2C7] rounded-lg cursor-pointer"
              >
                {t.orders.clearSearchBtn}
              </button>
            </div>
          ) : (
            filteredOrders.map((order) => {
            const canCancel = ['Pending Verification', 'Processing'].includes(order.orderStatus);
            const isHighlighted = highlightedOrderId === order._id;

            return (
              <article
                key={order._id}
                className={`overflow-hidden border bg-white ${
                  isHighlighted ? 'border-bookhaven-forest ring-1 ring-bookhaven-forest' : 'border-bookhaven-line'
                }`}
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bookhaven-line bg-bookhaven-paper px-4 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                    <span className="font-mono font-semibold text-[#242321]">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs text-[#746F66]">
                      {t.orders.placedOn(formatDateTime(order.createdAt))}
                    </span>
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#5B574F]">
                      <PaymentLogo method={order.paymentMethod} size="xs" showLabel />
                      {order.paymentDetails.transactionId && (
                        <span className="font-mono text-[#746F66]">
                          · {t.orders.txnPrefix} {order.paymentDetails.transactionId}
                        </span>
                      )}
                    </span>
                  </div>

                  <StatusBadge status={order.orderStatus} />
                </div>

                {/* Payment Verification Feedback Banner */}
                {order.paymentDetails.verificationStatus === 'Pending' &&
                  order.orderStatus !== 'Cancelled' && (
                    <div className="px-6 py-3 bg-[#FEF3C7]/45 border-b border-[#FDE68A] flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs text-[#92400E]">
                      <span>
                        {t.orders.pendingSlipMsg}{' '}
                        <strong className="font-mono">{order.paymentDetails.transactionId}</strong>.
                      </span>
                      {order.paymentDetails.paymentSlipUrl && (
                        <button
                          type="button"
                          onClick={() => setSlipModalUrl(order.paymentDetails.paymentSlipUrl!)}
                          className="inline-flex items-center gap-1 font-semibold underline whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t.orders.viewSlip}</span>
                        </button>
                      )}
                    </div>
                  )}

                {order.paymentDetails.verificationStatus === 'Rejected' && (
                  <div className="px-6 py-3 bg-[#FEE2E2]/55 border-b border-[#FECACA] flex items-start gap-2.5 text-xs text-[#991B1B]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">{t.orders.rejectedLabel} </span>
                      <span>
                        {order.paymentDetails.rejectionReason || t.orders.rejectedFallback}
                      </span>
                    </div>
                  </div>
                )}

                {order.paymentDetails.verificationStatus === 'Approved' && (
                  <div className="px-6 py-2.5 bg-[#EAE6DE]/45 border-b border-[#D8D2C7] flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs text-[#263B35]">
                    <span>
                      {t.orders.approvedMsg(
                        order.paymentDetails.verifiedAt
                          ? formatDateTime(order.paymentDetails.verifiedAt)
                          : undefined
                      )}
                    </span>
                    {order.paymentDetails.paymentSlipUrl && (
                      <button
                        type="button"
                        onClick={() => setSlipModalUrl(order.paymentDetails.paymentSlipUrl!)}
                        className="inline-flex items-center gap-1 font-semibold underline whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t.orders.viewReceipt}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Order Items & Footer */}
                <div className="grid grid-cols-1 items-start gap-6 p-4 sm:p-6 md:grid-cols-12">
                  <div className="md:col-span-8 space-y-3">
                    {order.orderItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3.5">
                        <div className="h-16 w-12 shrink-0 overflow-hidden border border-bookhaven-line">
                          <BookCover
                            src={item.coverImageUrl}
                            title={item.title}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#242321] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#746F66] tabular-nums">
                            {item.author} · {t.orders.qty} {item.qty} × {formatMMK(item.price, lang)}
                          </p>
                        </div>
                        <div className="font-mono text-sm font-semibold text-[#242321] tabular-nums">
                          {formatMMK(item.price * item.qty, lang)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 border-t border-[#EAE6DE] pt-5 text-sm md:col-span-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                    <div className="text-xs text-[#5F5B54] space-y-0.5">
                      <div className="font-semibold text-[#242321]">
                        {order.shippingAddress.fullName}
                      </div>
                      <div>{order.shippingAddress.phone}</div>
                      <div>
                        {order.shippingAddress.streetAddress}, {order.shippingAddress.township}
                      </div>
                      <div>
                        {order.shippingAddress.city} {order.shippingAddress.postalCode}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#EAE6DE] space-y-1 text-xs">
                      {order.discountAmount > 0 && (
                        <div className="flex justify-between text-[#263B35]">
                          <span>{t.orders.discount(order.couponCode)}</span>
                          <span className="font-mono tabular-nums">
                            - {formatMMK(order.discountAmount, lang)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#5F5B54]">
                        <span>{t.orders.delivery}</span>
                        <span className="font-mono tabular-nums">
                          {order.deliveryFee === 0 ? t.orders.free : formatMMK(order.deliveryFee, lang)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold text-[#242321] pt-1">
                        <span>{t.orders.totalPaid(order.isPaid)}</span>
                        <span className="font-mono tabular-nums">
                          {formatMMK(order.totalPrice, lang)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 space-y-2">
                      <button
                        type="button"
                        disabled={downloadingReceiptId !== null}
                        aria-busy={downloadingReceiptId === order._id}
                        onClick={() => handleDownloadReceipt(order)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#242321] bg-[#EAE6DE] hover:bg-[#E7E3D8] border border-[#D8D2C7] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {downloadingReceiptId === order._id ? (
                          <LoaderCircle className="w-3.5 h-3.5 text-[#263B35] animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-[#263B35]" />
                        )}
                        <span>{t.orders.downloadPdf}</span>
                      </button>

                      {canCancel && (
                        <button
                          type="button"
                          disabled={cancellingId === order._id}
                          onClick={() => handleCancelOrder(order._id)}
                          className="w-full py-2 px-3 text-xs font-medium text-[#B91C1C] bg-[#FEE2E2]/40 hover:bg-[#FEE2E2]/80 border border-[#FECACA] rounded-lg transition-colors cursor-pointer"
                        >
                          {cancellingId === order._id ? t.orders.cancelling : t.orders.cancelOrder}
                        </button>
                      )}
                    </div>

                    {order.trackingNumber && (
                      <div className="pt-3 border-t border-[#EAE6DE] text-xs">
                        <div className="font-semibold text-[#242321]">{t.orders.trackingHeading}</div>
                        <div className="mt-1 text-[#5F5B54]">
                          {order.carrier && <span>{order.carrier}: </span>}
                          <span className="font-mono">{order.trackingNumber}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })
          )}
        </div>
      )}

      {/* Payment Slip Lightbox */}
      {slipModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setSlipModalUrl(null)}
        >
          <div
            className="max-w-md w-full bg-white rounded-sm overflow-hidden shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-slip-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAE6DE]">
              <h2 id="payment-slip-title" className="text-sm font-semibold text-[#242321]">
                {t.orders.lightboxTitle}
              </h2>
              <button
                type="button"
                onClick={() => setSlipModalUrl(null)}
                aria-label={t.orders.closeSlipAria}
                className="p-1 text-[#5F5B54] hover:text-[#242321] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-[#FAF9F6] flex justify-center">
              <img
                src={slipModalUrl}
                alt="Customer payment slip"
                className="max-h-[70vh] object-contain rounded border border-[#EAE6DE]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
