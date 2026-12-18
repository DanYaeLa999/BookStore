import { X, Minus, Plus, Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { formatMMK } from '../lib/api';
import { CartItem } from '../types';
import { BookCover } from './BookCover';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (bookId: string, qty: number) => void;
  onRemoveItem: (bookId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  const { lang, t } = useLanguage();
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.book.price * item.qty, 0);
  const freeThreshold = 35000;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]">
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-bookhaven-line bg-bookhaven-cream shadow-gallery"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div className="flex items-center justify-between border-b border-bookhaven-line px-5 py-5 sm:px-6">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#263B35]" />
            <h2 id="cart-drawer-title" className="font-display text-xl font-semibold text-[#242321]">
              {t.cart.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cart.closeAria}
            className="p-1.5 text-[#5F5B54] hover:text-[#242321] rounded-lg hover:bg-[#EAE6DE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery threshold notice */}
        {items.length > 0 && (
          <div className="border-b border-bookhaven-line bg-bookhaven-paper px-5 py-3 text-xs text-[#5B574F] sm:px-6">
            {remainingForFree === 0 ? (
              <span className="font-medium text-[#263B35]">{t.cart.freeUnlocked}</span>
            ) : (
              <span>
                {t.cart.addMoreLead}{' '}
                <strong className="font-mono tabular-nums">{formatMMK(remainingForFree, lang)}</strong>{' '}
                {t.cart.addMoreTail}
              </span>
            )}
          </div>
        )}

        <div className="flex-1 divide-y divide-bookhaven-line overflow-y-auto px-5 py-4 sm:px-6">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-lg text-[#242321]">{t.cart.emptyTitle}</p>
              <p className="mt-1 text-sm text-[#746F66]">{t.cart.emptySub}</p>
            </div>
          ) : (
            items.map(({ book, qty }) => (
              <div key={book._id} className="flex gap-4 py-5">
                <div className="h-24 w-16 shrink-0 overflow-hidden border border-bookhaven-line bg-white">
                  <BookCover
                    src={book.coverImageUrl}
                    title={book.title}
                    author={book.author}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#242321] leading-snug line-clamp-2">
                        {book.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(book._id)}
                        aria-label={t.cart.removeAria(book.title)}
                        className="p-1 text-[#746F66] hover:text-[#B91C1C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#746F66] mt-0.5">{book.author}</p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-bookhaven-line bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          qty > 1 ? onUpdateQty(book._id, qty - 1) : onRemoveItem(book._id)
                        }
                        aria-label={t.cart.decreaseAria}
                        className="p-1.5 text-[#5F5B54] hover:text-[#242321] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={qty >= book.stockCount}
                        onClick={() => onUpdateQty(book._id, qty + 1)}
                        aria-label={t.cart.increaseAria}
                        className="p-1.5 text-[#5F5B54] hover:text-[#242321] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-semibold text-[#242321] tabular-nums">
                      {formatMMK(book.price * qty, lang)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-4 border-t border-bookhaven-line bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5F5B54]">{t.cart.subtotal}</span>
              <span className="font-mono text-base font-semibold text-[#242321] tabular-nums">
                {formatMMK(subtotal, lang)}
              </span>
            </div>
            <p className="text-xs text-[#746F66]">{t.cart.checkoutNote}</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="gallery-button w-full py-3"
            >
              <span>{t.cart.proceedToCheckout}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
