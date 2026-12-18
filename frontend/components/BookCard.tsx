import { useEffect, useRef } from 'react';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { formatMMK } from '../lib/api';
import { Book } from '../types';
import { BookCover } from './BookCover';

type BookBadge = 'bestseller' | 'new';

interface BookCardProps {
  book: Book;
  badge?: BookBadge;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onAddToCart: () => void;
  onQuickView: () => void;
}

export function BookCard({
  book,
  badge,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
}: BookCardProps) {
  const { lang, t } = useLanguage();
  const cardRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);

  const originalPrice =
    book.originalPrice && book.originalPrice > book.price ? book.originalPrice : undefined;
  const outOfStock = book.stockCount <= 0;

  // ────────── 3D Tilt — Mouse Tracking (rAF throttle) ──────────
  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    // Skip touch (mobile) — would interfere with scroll
    if (e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;

    const clientX = e.clientX;
    const clientY = e.clientY;

    // ✅ frame တစ်ခုမှာ တစ်ခါပဲ run — mousemove ကို throttle
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width - 0.5; // -0.5 → 0.5
      const py = (clientY - rect.top) / rect.height - 0.5; // -0.5 → 0.5
      el.style.setProperty('--rx', `${-py * 10}deg`); // tilt up/down
      el.style.setProperty('--ry', `${px * 10}deg`); // tilt left/right
    });
  };

  const handleLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  // ✅ unmount မှာ rAF ကို ရှင်းလင်း
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <article
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="glass-card glass-card-rim glass-card-sheen book-card-3d group relative flex h-full min-w-0 flex-col"
    >
      {/* ============ COVER AREA — with parallax 3D ============ */}
      <div className="relative z-10 p-2.5 pb-0">
        <div className="book-cover-3d relative aspect-[3/4] overflow-hidden rounded-2xl bg-bookhaven-paper/40">
          <button
            type="button"
            onClick={onQuickView}
            aria-label={t.storefront.quickViewAria(book.title)}
            className="block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-bookhaven-accent"
          >
            <BookCover
              src={book.coverImageUrl}
              title={book.title}
              author={book.author}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            />
          </button>

          {/* Out of stock — cover ကို မမှုန်စေဘဲ — သေးငယ်တဲ့ overlay */}
          {outOfStock && (
            <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-bookhaven-ink/25">
              <span className="bg-white/95 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-bookhaven-ink shadow-sm">
                {t.storefront.outOfStock}
              </span>
            </span>
          )}

          {/* Badge — overlay အပေါ်တင် */}
          {badge && (
            <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 inline-flex items-center bg-bookhaven-ink/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white backdrop-blur-md">
              {badge === 'bestseller' ? t.storefront.bestseller : t.storefront.newArrival}
            </span>
          )}

          {/* Wishlist — overlay အပေါ်တင် */}
          <button
            type="button"
            onClick={onToggleWishlist}
            aria-label={isWishlisted ? t.storefront.removeSavedAria : t.storefront.saveBookAria}
            aria-pressed={isWishlisted}
            className="absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/75 text-bookhaven-ink shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bookhaven-accent"
          >
            <Heart
              aria-hidden="true"
              className={`h-4 w-4 transition-colors duration-300 ${
                isWishlisted ? 'fill-bookhaven-accent text-bookhaven-accent' : ''
              }`}
              strokeWidth={1.8}
            />
          </button>

          {/* Quick view — hover မှာ ပေါ် */}
          <span className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 inline-flex -translate-x-1/2 translate-y-2 items-center gap-1.5 bg-white/85 px-3.5 py-1.5 text-[11px] font-medium text-bookhaven-ink opacity-0 backdrop-blur-md transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <Eye aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t.storefront.quickView}
          </span>
        </div>
      </div>

      {/* ============ CONTENT AREA ============ */}
      <div className="relative z-10 flex flex-1 flex-col gap-3 p-4 pt-3.5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-bookhaven-ink transition-colors duration-300 group-hover:text-bookhaven-accent">
            {book.title}
          </h3>
          <p className="mt-1 truncate text-xs text-bookhaven-muted">{book.author}</p>
        </div>

        <div className="mt-auto flex flex-col gap-2.5">
          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-base font-semibold tabular-nums text-bookhaven-accent">
              {formatMMK(book.price, lang)}
            </span>
            {originalPrice && (
              <span className="text-[11px] tabular-nums text-bookhaven-muted line-through">
                {formatMMK(originalPrice, lang)}
              </span>
            )}
          </div>

          {/* Add to Bag — ocean blue pill */}
          <button
            type="button"
            disabled={outOfStock}
            onClick={onAddToCart}
            aria-label={outOfStock ? t.storefront.soldOut : t.storefront.addToBag}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-bookhaven-accent px-3 py-2 text-[11px] font-medium text-white transition-all duration-300 hover:bg-bookhaven-accent-light hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-bookhaven-accent disabled:hover:shadow-none sm:px-4 sm:text-xs"
          >
            <ShoppingBag aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{outOfStock ? t.storefront.soldOut : t.storefront.addToBag}</span>
          </button>
        </div>
      </div>
    </article>
  );
}