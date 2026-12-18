import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Plus,
  Pencil,
  Trash2,
  X,
  Clock,
  Truck,
  PackageCheck,
  Search,
  LoaderCircle,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateCategory,
  translateOrderStatus,
  translatePaymentLabel,
  translateVerificationStatus,
} from '../i18n/translations';
import { apiRequest, formatDate, formatDateTime, formatMMK } from '../lib/api';
import {
  AdminAnalytics,
  Book,
  BookCatalogCandidate,
  ContactMessage,
  Coupon,
  Order,
  OrderStatus,
} from '../types';
import { BookCover } from './BookCover';
import { PaymentLogo } from './PaymentLogo';
import { AdminMessagesTab } from './AdminMessagesTab';

type AdminTab = 'overview' | 'payments' | 'inventory' | 'coupons' | 'messages';

interface AdminDashboardProps {
  onCatalogUpdated: () => void;
}

const COVER_PRESETS = [
  {
    label: 'Pride and Prejudice · Jane Austen',
    url: '/src/assets/images/classics/pride-and-prejudice.svg',
  },
  {
    label: 'Frankenstein · Mary Shelley',
    url: '/src/assets/images/classics/frankenstein.svg',
  },
  {
    label: 'Alice’s Adventures in Wonderland · Lewis Carroll',
    url: '/src/assets/images/classics/alice-in-wonderland.svg',
  },
  {
    label: 'The Adventures of Sherlock Holmes · Arthur Conan Doyle',
    url: '/src/assets/images/classics/sherlock-holmes.svg',
  },
  {
    label: 'Dracula · Bram Stoker',
    url: '/src/assets/images/classics/dracula.svg',
  },
  {
    label: 'The Time Machine · H. G. Wells',
    url: '/src/assets/images/classics/the-time-machine.svg',
  },
];

export function AdminDashboard({ onCatalogUpdated }: AdminDashboardProps) {
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [orderFilter, setOrderFilter] = useState<string>('Pending Verification');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Payment inspection modal
  const [inspectingOrder, setInspectingOrder] = useState<Order | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Book editor modal
  const [editingBook, setEditingBook] = useState<Partial<Book> | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [savingBook, setSavingBook] = useState(false);

  // Coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState(10);
  const [newCouponExpiry, setNewCouponExpiry] = useState('2027-06-30');

  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogResults, setCatalogResults] = useState<BookCatalogCandidate[]>([]);
  const [selectedCatalogBook, setSelectedCatalogBook] = useState<BookCatalogCandidate | null>(null);
  const [catalogPrice, setCatalogPrice] = useState('');
  const [catalogStock, setCatalogStock] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('');
  const [searchingCatalog, setSearchingCatalog] = useState(false);
  const [importingCatalogBook, setImportingCatalogBook] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [analyticsRes, ordersRes, booksRes, couponsRes, messagesRes] = await Promise.all([
        apiRequest<AdminAnalytics>('/api/admin/analytics'),
        apiRequest<{ orders: Order[] }>('/api/orders'),
        apiRequest<{ books: Book[] }>('/api/books'),
        apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
        apiRequest<{ messages: ContactMessage[]; unreadCount: number }>('/api/contact'),
      ]);
      setAnalytics(analyticsRes);
      setOrders(ordersRes.orders);
      setBooks(booksRes.books);
      setCoupons(couponsRes.coupons);
      setMessages(messagesRes.messages);
      setUnreadMessages(messagesRes.unreadCount);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleVerifyPayment = async (action: 'approve' | 'reject') => {
    if (!inspectingOrder) return;
    if (action === 'reject' && rejectionReason.trim().length < 4) {
      setError(t.admin.errRejectReason);
      return;
    }

    setVerifying(true);
    setError(null);
    try {
      await apiRequest<{ order: Order }>(`/api/orders/${inspectingOrder._id}/verify-payment`, {
        method: 'PUT',
        body: JSON.stringify({
          action,
          rejectionReason: action === 'reject' ? rejectionReason.trim() : undefined,
        }),
      });
      setInspectingOrder(null);
      setRejectionReason('');
      await loadAdminData();
      onCatalogUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const handleAdvanceStatus = async (orderId: string, orderStatus: OrderStatus) => {
    setError(null);
    let trackingNumber: string | undefined;
    let carrier: string | undefined;
    if (orderStatus === 'Shipped') {
      trackingNumber = window.prompt('Enter shipment tracking number:')?.trim();
      if (!trackingNumber) {
        setError('Tracking number is required when marking an order as shipped.');
        return;
      }
      carrier = window.prompt('Carrier name (optional):')?.trim() || undefined;
    }
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus, trackingNumber, carrier }),
      });
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleQuickRestock = async (book: Book, delta: number) => {
    setError(null);
    try {
      await apiRequest(`/api/books/${book._id}`, {
        method: 'PUT',
        body: JSON.stringify({ stockCount: book.stockCount + delta }),
      });
      await loadAdminData();
      onCatalogUpdated();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setSavingBook(true);
    setError(null);
    try {
      if (coverFile) {
        const form = new FormData();
        Object.entries(editingBook).forEach(([key, value]) => {
          if (key !== '_id' && key !== 'coverImageUrl' && value !== undefined && value !== null) {
            form.set(key, String(value));
          }
        });
        form.set('cover', coverFile);

        if (editingBook._id) {
          await apiRequest(`/api/books/${editingBook._id}`, { method: 'PUT', body: form });
        } else {
          await apiRequest('/api/books', { method: 'POST', body: form });
        }
      } else if (editingBook._id) {
        await apiRequest(`/api/books/${editingBook._id}`, {
          method: 'PUT',
          body: JSON.stringify(editingBook),
        });
      } else {
        await apiRequest('/api/books', {
          method: 'POST',
          body: JSON.stringify(editingBook),
        });
      }
      setEditingBook(null);
      setCoverFile(null);
      setCoverPreview(null);
      await loadAdminData();
      onCatalogUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    setError(null);
    try {
      await apiRequest(`/api/books/${bookId}`, { method: 'DELETE' });
      await loadAdminData();
      onCatalogUpdated();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCatalogSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSelectedCatalogBook(null);
    setCatalogResults([]);
    setSearchingCatalog(true);
    try {
      const query = new URLSearchParams({ q: catalogQuery.trim() });
      const response = await apiRequest<{ results: BookCatalogCandidate[] }>(
        `/api/admin/books/import/search?${query.toString()}`
      );
      setCatalogResults(response.results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSearchingCatalog(false);
    }
  };

  const handleCatalogImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatalogBook) return;
    if (!selectedCatalogBook.canImport || selectedCatalogBook.duplicate) {
      setError(t.admin.catalogCannotImport);
      return;
    }
    if (!/^\d+$/.test(catalogPrice)) {
      setError(t.admin.catalogPriceRequired);
      return;
    }
    if (!/^\d+$/.test(catalogStock)) {
      setError(t.admin.catalogStockRequired);
      return;
    }

    setError(null);
    setImportingCatalogBook(true);
    try {
      await apiRequest<{ book: Book }>('/api/admin/books/import', {
        method: 'POST',
        body: JSON.stringify({
          volumeId: selectedCatalogBook.providerId,
          price: Number(catalogPrice),
          stockCount: Number(catalogStock),
          category: catalogCategory,
        }),
      });
      setSelectedCatalogBook(null);
      setCatalogResults([]);
      setCatalogQuery('');
      setCatalogPrice('');
      setCatalogStock('');
      setCatalogCategory('');
      await loadAdminData();
      onCatalogUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImportingCatalogBook(false);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: newCouponCode,
          discountPercentage: newCouponPct,
          expiryDate: newCouponExpiry,
        }),
      });
      setNewCouponCode('');
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleToggleCoupon = async (couponId: string) => {
    try {
      await apiRequest(`/api/admin/coupons/${couponId}/toggle`, { method: 'PUT' });
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filteredOrders =
    orderFilter === 'All'
      ? orders
      : orders.filter((o) => o.orderStatus === orderFilter);

  // Tab items — includes messages
  const tabItems: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: t.admin.tabAnalytics },
    {
      id: 'payments',
      label: t.admin.tabPayments(analytics?.pendingVerificationCount ?? 0),
    },
    { id: 'inventory', label: t.admin.tabInventory },
    { id: 'coupons', label: t.admin.tabCoupons },
    {
      id: 'messages',
      label: unreadMessages > 0 ? `Messages (${unreadMessages})` : 'Messages',
    },
  ];

  return (
    <div className="bh-container py-10 sm:py-14">
      {/* Header & Tab Strip */}
      <div className="mb-8 flex flex-col justify-between gap-5 border-b border-bookhaven-line pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242321]">
            {t.admin.title}
          </h1>
          <p className="mt-1 text-sm text-[#5F5B54]">{t.admin.subtitle}</p>
        </div>

        <div className="flex max-w-full items-center gap-1 overflow-x-auto border border-bookhaven-line bg-bookhaven-paper p-1">
          {tabItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'border-bookhaven-forest bg-white text-bookhaven-ink'
                  : 'border-transparent text-[#5F5B54] hover:text-bookhaven-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-6 p-4 text-sm text-[#991B1B] bg-[#FEE2E2]/70 border border-[#FECACA] rounded-lg flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label={t.admin.dismissError}
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading && !analytics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" role="status" aria-live="polite">
          <span className="sr-only">{t.admin.loading}</span>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#EAE6DE] animate-pulse rounded-sm" />
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW & ANALYTICS */}
          {tab === 'overview' && analytics && (
            <div className="space-y-8">
              {/* 4-column KPI strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="border border-bookhaven-line border-t-2 border-t-bookhaven-forest bg-white p-5 sm:p-6">
                  <div className="text-xs font-medium text-[#746F66]">{t.admin.kpiRevenue}</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#242321] tabular-nums">
                    {formatMMK(analytics.totalRevenue, lang)}
                  </div>
                  <div className="mt-1 text-xs text-[#263B35]">{t.admin.kpiRevenueSub}</div>
                </div>

                <div className="border border-bookhaven-line border-t-2 border-t-bookhaven-gold bg-white p-5 sm:p-6">
                  <div className="text-xs font-medium text-[#746F66]">{t.admin.kpiTotalOrders}</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#242321] tabular-nums">
                    {analytics.totalOrders}
                  </div>
                  <div className="mt-1 text-xs text-[#5F5B54]">{t.admin.kpiTotalOrdersSub}</div>
                </div>

                <div className="border border-bookhaven-line border-t-2 border-t-[#B45309] bg-white p-5 sm:p-6">
                  <div className="text-xs font-medium text-[#746F66]">{t.admin.kpiPending}</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                    {analytics.pendingVerificationCount}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter('Pending Verification');
                      setTab('payments');
                    }}
                    className="mt-1 text-xs font-medium text-[#263B35] hover:underline cursor-pointer"
                  >
                    {t.admin.kpiReviewSlips}
                  </button>
                </div>

                <div className="border border-bookhaven-line border-t-2 border-t-bookhaven-rust bg-white p-5 sm:p-6">
                  <div className="text-xs font-medium text-[#746F66]">{t.admin.kpiLowStock}</div>
                  <div className="mt-2 font-mono text-2xl font-bold text-[#B91C1C] tabular-nums">
                    {analytics.lowStockBooks.length}
                  </div>
                  <div className="mt-1 text-xs text-[#5F5B54]">{t.admin.kpiLowStockSub}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Low Stock Alerts Table */}
                <section className="overflow-hidden border border-bookhaven-line bg-white lg:col-span-7">
                  <div className="px-6 py-4 border-b border-[#EAE6DE] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                      <h2 className="text-base font-semibold text-[#242321]">
                        {t.admin.lowStockHeading}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#746F66] tabular-nums">
                      {t.admin.titlesCount(analytics.lowStockBooks.length)}
                    </span>
                  </div>

                  {analytics.lowStockBooks.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#5F5B54]">{t.admin.allStocked}</div>
                  ) : (
                    <div className="divide-y divide-[#EAE6DE]">
                      {analytics.lowStockBooks.map((book) => (
                        <div
                          key={book._id}
                          className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#242321] truncate">
                              {book.title}
                            </div>
                            <div className="text-xs text-[#746F66] font-mono">
                              ISBN {book.isbn} · {translateCategory(book.category, lang)}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                book.stockCount === 0 ? 'text-[#B91C1C]' : 'text-[#B45309]'
                              }`}
                            >
                              {t.admin.leftCount(book.stockCount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickRestock(book, 10)}
                              className="px-3 py-1.5 text-xs font-medium text-[#263B35] bg-[#263B35]/10 hover:bg-[#263B35]/20 rounded-md whitespace-nowrap cursor-pointer"
                            >
                              {t.admin.plus10Stock}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Payment Channel Volume Breakdown */}
                <section className="overflow-hidden border border-bookhaven-line bg-white lg:col-span-5">
                  <div className="px-6 py-4 border-b border-[#EAE6DE]">
                    <h2 className="text-base font-semibold text-[#242321]">
                      {t.admin.volumeByPayment}
                    </h2>
                  </div>
                  <div className="p-6 space-y-4">
                    {analytics.paymentBreakdown.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between pb-3 border-b border-[#EAE6DE] last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-center gap-3">
                          <PaymentLogo method={item._id} size="md" />
                          <div>
                            <div className="text-sm font-semibold text-[#242321]">
                              {translatePaymentLabel(item._id, lang)}
                            </div>
                            <div className="text-xs text-[#746F66] tabular-nums">
                              {t.admin.activeOrdersCount(item.count)}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono text-sm font-semibold text-[#242321] tabular-nums">
                          {formatMMK(item.volume, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENT VERIFICATION MANAGER */}
          {tab === 'payments' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    'Pending Verification',
                    'All',
                    'Processing',
                    'Shipped',
                    'Delivered',
                    'Cancelled',
                  ] as const
                ).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      orderFilter === status
                        ? 'bg-[#263B35] text-white border-[#263B35]'
                        : 'bg-white text-[#5F5B54] border-[#D8D2C7] hover:text-[#242321]'
                    }`}
                  >
                    {status === 'All' ? t.admin.filterAll : translateOrderStatus(status, lang)}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto border border-bookhaven-line bg-white">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#EAE6DE] bg-[#FAF9F6] text-xs font-semibold text-[#5F5B54]">
                      <th className="py-3 px-4">{t.admin.colOrder}</th>
                      <th className="py-3 px-4">{t.admin.colCustomer}</th>
                      <th className="py-3 px-4">{t.admin.colPayment}</th>
                      <th className="py-3 px-4">{t.admin.colTxnId}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colAmount}</th>
                      <th className="py-3 px-4">{t.admin.colStatus}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE6DE] text-sm">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-sm text-[#746F66]">
                          {t.admin.noOrdersMatch(
                            orderFilter === 'All'
                              ? t.admin.filterAll
                              : translateOrderStatus(orderFilter as OrderStatus, lang)
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order._id} className="hover:bg-[#FAF9F6]">
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-semibold text-[#242321]">
                              {order.orderNumber}
                            </div>
                            <div className="text-xs text-[#746F66]">
                              {formatDate(order.createdAt)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#242321]">
                              {order.shippingAddress.fullName}
                            </div>
                            <div className="text-xs text-[#746F66]">
                              {order.shippingAddress.township}, {order.shippingAddress.city}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-[#5B574F]">
                            <PaymentLogo method={order.paymentMethod} size="xs" showLabel />
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#242321]">
                            {order.paymentDetails.transactionId || t.admin.codTag}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums">
                            {formatMMK(order.totalPrice, lang)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                                order.orderStatus === 'Pending Verification'
                                  ? 'text-[#B45309]'
                                  : order.orderStatus === 'Cancelled'
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#263B35]'
                              }`}
                            >
                              {order.orderStatus === 'Pending Verification' && (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              {order.orderStatus === 'Processing' && (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              {order.orderStatus === 'Shipped' && <Truck className="w-3.5 h-3.5" />}
                              {order.orderStatus === 'Delivered' && (
                                <PackageCheck className="w-3.5 h-3.5" />
                              )}
                              {order.orderStatus === 'Cancelled' && (
                                <XCircle className="w-3.5 h-3.5" />
                              )}
                              <span>{translateOrderStatus(order.orderStatus, lang)}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {order.paymentDetails.paymentSlipUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectingOrder(order);
                                    setRejectionReason('');
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                                    order.paymentDetails.verificationStatus === 'Pending'
                                      ? 'text-white bg-[#263B35] hover:bg-[#1D302B]'
                                      : 'text-[#242321] bg-[#EAE6DE] hover:bg-[#D8D2C7]'
                                  }`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>
                                    {order.paymentDetails.verificationStatus === 'Pending'
                                      ? t.admin.verifySlip
                                      : t.admin.inspect}
                                  </span>
                                </button>
                              )}

                              {order.orderStatus === 'Processing' && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceStatus(order._id, 'Shipped')}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#DBEAFE]/60 hover:bg-[#DBEAFE] rounded-md whitespace-nowrap cursor-pointer"
                                >
                                  {t.admin.markShipped}
                                </button>
                              )}
                              {order.orderStatus === 'Shipped' && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceStatus(order._id, 'Delivered')}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[#263B35] bg-[#EAE6DE]/70 hover:bg-[#EAE6DE] rounded-md whitespace-nowrap cursor-pointer"
                                >
                                  {t.admin.markDelivered}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: INVENTORY MANAGER */}
          {tab === 'inventory' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-semibold text-[#242321]">
                  {t.admin.catalogInventory(books.length)}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingBook({
                      title: '',
                      author: '',
                      isbn: '',
                      category: 'Literary Fiction',
                      price: 25000,
                      stockCount: 10,
                      publisher: 'BookHaven Editions',
                      language: 'English / Myanmar',
                      pages: 250,
                      coverImageUrl: COVER_PRESETS[0].url,
                      description: '',
                    })
                  }
                  className="gallery-button px-4 text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.addNewBook}</span>
                </button>
              </div>

              <section className="space-y-5 border border-bookhaven-line bg-white p-5 sm:p-7">
                <div>
                  <h3 className="text-base font-semibold text-[#242321]">
                    {t.admin.catalogSearchHeading}
                  </h3>
                  <p className="mt-1 max-w-3xl text-sm leading-6 text-[#746F66]">
                    {t.admin.catalogSearchHelp}
                  </p>
                </div>

                <form onSubmit={handleCatalogSearch} className="flex flex-col gap-3 sm:flex-row">
                  <label className="sr-only" htmlFor="book-catalog-search">
                    {t.admin.catalogSearchPlaceholder}
                  </label>
                  <input
                    id="book-catalog-search"
                    type="search"
                    value={catalogQuery}
                    onChange={(e) => setCatalogQuery(e.target.value)}
                    placeholder={t.admin.catalogSearchPlaceholder}
                    maxLength={120}
                    className="gallery-field min-w-0 flex-1 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={searchingCatalog || !catalogQuery.trim()}
                    className="gallery-button px-4 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {searchingCatalog ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                    {searchingCatalog ? t.admin.catalogSearching : t.admin.catalogSearchButton}
                  </button>
                </form>

                {catalogResults.length > 0 && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {catalogResults.map((result) => {
                      const selected = selectedCatalogBook?.providerId === result.providerId;
                      return (
                        <article
                          key={result.providerId}
                          className={`min-w-0 border p-3 transition-colors ${
                            selected
                              ? 'border-[#263B35] bg-[#F4F5F1]'
                              : 'border-[#EAE6DE] bg-[#FAF9F6]'
                          }`}
                        >
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setSelectedCatalogBook(result);
                              setCatalogPrice('');
                              setCatalogStock('');
                              setCatalogCategory(result.categories[0] || '');
                            }}
                            className="flex w-full min-w-0 gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263B35]"
                          >
                            <div className="aspect-[2/3] w-20 shrink-0 overflow-hidden border border-[#EAE6DE] bg-white sm:w-24">
                              <BookCover
                                src={result.coverImageUrl || 'bookhaven:placeholder'}
                                title={result.title}
                                author={result.authors.join(', ')}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746F66]">
                                {selected ? t.admin.catalogSelected : t.admin.catalogSelect}
                              </span>
                              <h4 className="mt-1 line-clamp-2 font-display text-base font-semibold leading-snug text-[#242321]">
                                {result.title}
                              </h4>
                              <p className="mt-1 line-clamp-2 text-sm text-[#5F5B54]">
                                {result.authors.join(', ')}
                              </p>
                              <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#746F66]">
                                {result.publisher || result.publishedDate || result.description}
                              </p>
                              {result.isbn13 || result.isbn10 ? (
                                <p className="mt-2 break-all font-mono text-[11px] text-[#746F66]">
                                  ISBN {result.isbn13 || result.isbn10}
                                </p>
                              ) : (
                                <p className="mt-2 text-xs text-[#9A4F28]">{t.admin.catalogCannotImport}</p>
                              )}
                            </div>
                          </button>
                          {result.duplicate && (
                            <p className="mt-3 border-t border-[#EAE6DE] pt-3 text-xs leading-5 text-[#9A4F28]">
                              {result.duplicate.by === 'isbn'
                                ? t.admin.catalogDuplicateIsbn(
                                    result.duplicate.book.title,
                                    result.duplicate.book.isbn
                                  )
                                : t.admin.catalogDuplicateTitleAuthor(
                                    result.duplicate.book.title,
                                    result.duplicate.book.author
                                  )}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                {!searchingCatalog &&
                  catalogQuery.trim() &&
                  catalogResults.length === 0 && (
                    <p role="status" className="text-sm text-[#746F66]">{t.admin.catalogNoResults}</p>
                  )}

                {selectedCatalogBook && (
                  <form
                    onSubmit={handleCatalogImport}
                    className="grid grid-cols-1 gap-5 border-t border-[#EAE6DE] pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"
                  >
                    <div className="min-w-0">
                      <h4 className="font-semibold text-[#242321]">
                        {t.admin.catalogReviewHeading}
                      </h4>
                      <p className="mt-2 text-sm font-medium text-[#242321]">
                        {selectedCatalogBook.title}
                      </p>
                      <p className="mt-1 text-sm text-[#5F5B54]">
                        {selectedCatalogBook.authors.join(', ')}
                      </p>
                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        {selectedCatalogBook.publisher && (
                          <>
                            <dt className="text-[#746F66]">{t.admin.catalogPublisher}</dt>
                            <dd className="min-w-0 break-words text-[#242321]">
                              {selectedCatalogBook.publisher}
                            </dd>
                          </>
                        )}
                        {(selectedCatalogBook.isbn13 || selectedCatalogBook.isbn10) && (
                          <>
                            <dt className="text-[#746F66]">{t.admin.catalogIsbn}</dt>
                            <dd className="break-all font-mono text-[#242321]">
                              {selectedCatalogBook.isbn13 || selectedCatalogBook.isbn10}
                            </dd>
                          </>
                        )}
                        {selectedCatalogBook.publishedDate && (
                          <>
                            <dt className="text-[#746F66]">{t.admin.catalogPublished}</dt>
                            <dd className="text-[#242321]">
                              {selectedCatalogBook.publishedDate}
                            </dd>
                          </>
                        )}
                        {selectedCatalogBook.language && (
                          <>
                            <dt className="text-[#746F66]">{t.admin.catalogLanguage}</dt>
                            <dd className="text-[#242321]">{selectedCatalogBook.language}</dd>
                          </>
                        )}
                        {selectedCatalogBook.pageCount && (
                          <>
                            <dt className="text-[#746F66]">{t.admin.catalogPages}</dt>
                            <dd className="text-[#242321]">{selectedCatalogBook.pageCount}</dd>
                          </>
                        )}
                      </dl>
                      {selectedCatalogBook.description && (
                        <p className="mt-4 line-clamp-5 text-sm leading-6 text-[#5F5B54]">
                          {selectedCatalogBook.description}
                        </p>
                      )}
                      {selectedCatalogBook.duplicate && (
                        <p className="mt-4 text-sm leading-6 text-[#9A4F28]" role="status">
                          {selectedCatalogBook.duplicate.by === 'isbn'
                            ? t.admin.catalogDuplicateIsbn(
                                selectedCatalogBook.duplicate.book.title,
                                selectedCatalogBook.duplicate.book.isbn
                              )
                            : t.admin.catalogDuplicateTitleAuthor(
                                selectedCatalogBook.duplicate.book.title,
                                selectedCatalogBook.duplicate.book.author
                              )}
                        </p>
                      )}
                      {!selectedCatalogBook.canImport && !selectedCatalogBook.duplicate && (
                        <p className="mt-4 text-sm leading-6 text-[#9A4F28]" role="status">
                          {t.admin.catalogCannotImport}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <label className="block text-xs font-semibold text-[#5F5B54]">
                        {t.admin.catalogImportCategory}
                        <input
                          type="text"
                          value={catalogCategory}
                          onChange={(e) => setCatalogCategory(e.target.value)}
                          maxLength={100}
                          className="gallery-field mt-1.5 text-sm font-normal"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[#5F5B54]">
                        {t.admin.catalogImportPrice}
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          required
                          value={catalogPrice}
                          onChange={(e) => setCatalogPrice(e.target.value)}
                          className="gallery-field mt-1.5 font-mono text-sm font-normal"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[#5F5B54]">
                        {t.admin.catalogImportStock}
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          required
                          value={catalogStock}
                          onChange={(e) => setCatalogStock(e.target.value)}
                          className="gallery-field mt-1.5 font-mono text-sm font-normal"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={
                          importingCatalogBook ||
                          !selectedCatalogBook.canImport ||
                          Boolean(selectedCatalogBook.duplicate)
                        }
                        className="gallery-button w-full px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {importingCatalogBook
                          ? t.admin.catalogImporting
                          : t.admin.catalogImportButton}
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <div className="overflow-x-auto border border-bookhaven-line bg-white">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#EAE6DE] bg-[#FAF9F6] text-xs font-semibold text-[#5F5B54]">
                      <th className="py-3 px-4">{t.admin.colBook}</th>
                      <th className="py-3 px-4">{t.admin.colCategory}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colPrice}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colStock}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE6DE] text-sm">
                    {books.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#746F66]">
                          {t.admin.noInventoryBooks}
                        </td>
                      </tr>
                    ) : books.map((book) => (
                      <tr key={book._id} className="hover:bg-[#FAF9F6]">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-12 rounded overflow-hidden border border-[#EAE6DE] shrink-0">
                              <BookCover
                                src={book.coverImageUrl}
                                title={book.title}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#242321] truncate max-w-[280px]">
                                {book.title}
                              </div>
                              <div className="text-xs text-[#746F66]">
                                {book.author} · <span className="font-mono">{book.isbn}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5F5B54]">
                          {translateCategory(book.category, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatMMK(book.price, lang)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              book.stockCount === 0
                                ? 'text-[#B91C1C]'
                                : book.stockCount < 5
                                ? 'text-[#B45309]'
                                : 'text-[#263B35]'
                            }`}
                          >
                            {book.stockCount}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickRestock(book, 5)}
                              className="px-2 py-1 text-xs font-medium text-[#263B35] bg-[#263B35]/10 hover:bg-[#263B35]/20 rounded cursor-pointer"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCoverFile(null);
                                setCoverPreview(null);
                                setEditingBook(book);
                              }}
                              aria-label={t.admin.editAria(book.title)}
                              className="p-1.5 text-[#5F5B54] hover:text-[#242321] hover:bg-[#EAE6DE] rounded cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(book._id)}
                              aria-label={t.admin.deleteAria(book.title)}
                              className="p-1.5 text-[#5F5B54] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: PROMO CODES */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleCreateCoupon}
                className="space-y-4 border border-bookhaven-line bg-white p-5 sm:p-6 lg:col-span-4"
              >
                <h2 className="text-base font-semibold text-[#242321]">{t.admin.createPromoHeading}</h2>
                <div>
                  <label className="block text-xs font-semibold text-[#5B574F] mb-1">
                    {t.admin.couponCodeLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    placeholder="THINGYAN20"
                    className="gallery-field font-mono text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B574F] mb-1">
                    {t.admin.discountPctLabel}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={90}
                    value={newCouponPct}
                    onChange={(e) => setNewCouponPct(Number(e.target.value))}
                    className="gallery-field font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B574F] mb-1">
                    {t.admin.expiryDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={newCouponExpiry}
                    onChange={(e) => setNewCouponExpiry(e.target.value)}
                    className="gallery-field font-mono text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="gallery-button w-full"
                >
                  {t.admin.createPromoBtn}
                </button>
              </form>

              <div className="overflow-x-auto border border-bookhaven-line bg-white lg:col-span-8">
                <table className="w-full min-w-[520px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAE6DE] bg-[#FAF9F6] text-xs font-semibold text-[#5F5B54]">
                      <th className="py-3 px-4">{t.admin.colCode}</th>
                      <th className="py-3 px-4">{t.admin.colDiscount}</th>
                      <th className="py-3 px-4">{t.admin.colExpires}</th>
                      <th className="py-3 px-4">{t.admin.colStatus}</th>
                      <th className="py-3 px-4 text-right">{t.admin.colToggle}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE6DE] text-sm">
                    {coupons.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#746F66]">
                          {t.admin.noCoupons}
                        </td>
                      </tr>
                    ) : coupons.map((c) => (
                      <tr key={c._id}>
                        <td className="py-3 px-4 font-mono font-semibold text-[#242321]">
                          {c.code}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {c.discountPercentage}%
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5F5B54]">
                          {formatDate(c.expiryDate)}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <span className={c.isActive ? 'text-[#263B35]' : 'text-[#746F66]'}>
                            {c.isActive ? t.admin.statusActive : t.admin.statusDisabled}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleCoupon(c._id)}
                            className="px-3 py-1 text-xs font-medium bg-[#EAE6DE] hover:bg-[#D8D2C7] rounded cursor-pointer"
                          >
                            {c.isActive ? t.admin.disableBtn : t.admin.activateBtn}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: CONTACT MESSAGES */}
          {tab === 'messages' && (
            <AdminMessagesTab messages={messages} onRefresh={loadAdminData} />
          )}
        </>
      )}

      {/* INTERACTIVE PAYMENT SLIP INSPECTION MODAL */}
      {inspectingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-payment-inspection-title"
        >
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-bookhaven-line bg-bookhaven-cream shadow-gallery">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE6DE] bg-white">
              <div>
                <h3 id="admin-payment-inspection-title" className="font-display text-xl font-bold text-[#242321]">
                  {t.admin.inspectTitle(inspectingOrder.orderNumber)}
                </h3>
                <p className="text-xs text-[#746F66]">
                  {t.admin.inspectSubmitted(
                    formatDateTime(inspectingOrder.createdAt),
                    translatePaymentLabel(inspectingOrder.paymentMethod, lang)
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingOrder(null)}
                aria-label={t.admin.closeDialog}
                className="p-1.5 text-[#5F5B54] hover:text-[#242321] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Slip Image Preview */}
              <div className="md:col-span-6 bg-white border border-[#EAE6DE] rounded-lg p-3 flex items-center justify-center">
                {inspectingOrder.paymentDetails.paymentSlipUrl ? (
                  <img
                    src={inspectingOrder.paymentDetails.paymentSlipUrl}
                    alt={`Payment slip for ${inspectingOrder.orderNumber}`}
                    className="max-h-[420px] w-auto object-contain rounded"
                  />
                ) : (
                  <div className="py-16 text-xs text-[#746F66]">{t.admin.noSlipUploaded}</div>
                )}
              </div>

              {/* Order & Verification Controls */}
              <div className="md:col-span-6 space-y-5">
                <div className="bg-white border border-[#EAE6DE] rounded-lg p-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#746F66] shrink-0">{t.admin.fieldCustomer}</span>
                    <span className="font-semibold text-[#242321] text-right">
                      {inspectingOrder.shippingAddress.fullName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#746F66] shrink-0">{t.admin.fieldPhone}</span>
                    <span className="font-mono text-[#242321]">
                      {inspectingOrder.shippingAddress.phone}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-[#746F66] shrink-0">{t.admin.fieldWallet}</span>
                    <PaymentLogo method={inspectingOrder.paymentMethod} size="xs" showLabel />
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#746F66] shrink-0">{t.admin.fieldTxnId}</span>
                    <span className="font-mono font-bold text-[#263B35] break-all text-right">
                      {inspectingOrder.paymentDetails.transactionId}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#EAE6DE] flex justify-between items-baseline gap-4">
                    <span className="font-semibold text-[#242321]">{t.admin.fieldExpected}</span>
                    <span className="font-mono text-lg font-bold text-[#242321] tabular-nums shrink-0">
                      {formatMMK(inspectingOrder.totalPrice, lang)}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#EAE6DE] rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#5F5B54]">{t.admin.reservedBooks}</div>
                  {inspectingOrder.orderItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-xs text-[#242321]">
                      <span className="truncate pr-2">
                        {item.qty}× {item.title}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatMMK(item.price * item.qty, lang)}
                      </span>
                    </div>
                  ))}
                </div>

                {inspectingOrder.paymentDetails.verificationStatus === 'Pending' ? (
                  <div className="space-y-4">
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleVerifyPayment('approve')}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#263B35] hover:bg-[#1D302B] disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{t.admin.approveBtn}</span>
                    </button>

                    <div className="pt-3 border-t border-[#EAE6DE] space-y-2.5">
                      <label className="block text-xs font-semibold text-[#991B1B]">
                        {t.admin.rejectLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder={t.admin.rejectPlaceholder}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#FECACA] rounded-lg focus:outline-none focus:border-[#B91C1C]"
                      />
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => handleVerifyPayment('reject')}
                        className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2]/60 hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg cursor-pointer"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{t.admin.rejectBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#EAE6DE] rounded-lg text-xs text-[#5B574F]">
                    {t.admin.verificationStatusLabel}{' '}
                    <strong>
                      {translateVerificationStatus(
                        inspectingOrder.paymentDetails.verificationStatus,
                        lang
                      )}
                    </strong>
                    {inspectingOrder.paymentDetails.rejectionReason && (
                      <div className="mt-1 text-[#991B1B]">
                        {t.admin.reasonLabel} {inspectingOrder.paymentDetails.rejectionReason}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT BOOK MODAL */}
      {editingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-book-editor-title"
        >
          <form
            onSubmit={handleSaveBook}
            className="max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto border border-bookhaven-line bg-bookhaven-cream p-5 shadow-gallery sm:p-7"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE6DE]">
              <h3 id="admin-book-editor-title" className="font-display text-xl font-bold text-[#242321]">
                {editingBook._id ? t.admin.editBookTitle : t.admin.addBookTitle}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                aria-label={t.admin.closeDialog}
                className="p-1 text-[#5F5B54] hover:text-[#242321] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-book-title" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelTitle}
                </label>
                <input
                  id="admin-book-title"
                  type="text"
                  required
                  value={editingBook.title || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-book-author" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelAuthor}
                </label>
                <input
                  id="admin-book-author"
                  type="text"
                  required
                  value={editingBook.author || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-book-isbn" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelIsbn}
                </label>
                <input
                  id="admin-book-isbn"
                  type="text"
                  required
                  value={editingBook.isbn || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, isbn: e.target.value })}
                  className="gallery-field font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-book-category" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelCategory}
                </label>
                <input
                  id="admin-book-category"
                  type="text"
                  required
                  value={editingBook.category || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, category: e.target.value })}
                  className="gallery-field text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-book-price" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelPrice}
                </label>
                <input
                  id="admin-book-price"
                  type="number"
                  required
                  min={0}
                  value={editingBook.price ?? 0}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, price: Number(e.target.value) })
                  }
                  className="gallery-field font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-book-stock" className="block text-xs font-semibold text-[#5B574F] mb-1">
                  {t.admin.labelStock}
                </label>
                <input
                  id="admin-book-stock"
                  type="number"
                  required
                  min={0}
                  value={editingBook.stockCount ?? 0}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, stockCount: Number(e.target.value) })
                  }
                  className="gallery-field font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-book-cover" className="block text-xs font-semibold text-[#5B574F] mb-2">
                {t.admin.coverImageLabel}
              </label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-28 rounded-lg overflow-hidden border border-[#D8D2C7] bg-[#EAE6DE] shrink-0">
                  <img
                    src={coverPreview || editingBook.coverImageUrl || '/src/assets/images/classics/pride-and-prejudice.svg'}
                    alt={t.admin.coverImageAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <input
                    id="admin-book-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setCoverFile(file);
                      setCoverPreview(file ? URL.createObjectURL(file) : null);
                    }}
                    className="block w-full text-xs text-[#5F5B54] file:mr-3 file:px-3 file:py-2 file:border-0 file:rounded-lg file:text-xs file:font-semibold file:bg-[#263B35] file:text-white hover:file:bg-[#1D302B]"
                  />
                  <p className="mt-2 text-[11px] text-[#746F66]">{t.admin.coverImageHelp}</p>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="admin-book-description" className="block text-xs font-semibold text-[#5B574F] mb-1">
                {t.admin.labelDescription}
              </label>
              <textarea
                id="admin-book-description"
                rows={3}
                required
                value={editingBook.description || ''}
                onChange={(e) =>
                  setEditingBook({ ...editingBook, description: e.target.value })
                }
                className="gallery-field text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="px-4 py-2 text-sm font-medium text-[#5F5B54] hover:text-[#242321] cursor-pointer"
              >
                {t.admin.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={savingBook}
                className="gallery-button px-5"
              >
                {savingBook ? t.admin.savingBtn : t.admin.saveBookBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}