import { useMemo } from 'react';
import { Book, User } from '../types';
import { BookCard } from './BookCard';

interface BookDriftRowProps {
  books: Book[];
  user: User | null;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book, qty: number) => void;
  onToggleWishlist: (bookId: string) => void;
  onOpenAuth: () => void;
  badge?: 'bestseller' | 'new';
  /** ကတ်တစ်ခု ဖြတ်သွားဖို့ ကြာချိန် (စက္ကန့်) — formula: duration = cardCount × 6s */
  duration?: number;
  /** ညာကနေ ဘယ်ကို ရွေ့ချင်ရင် true */
  reverse?: boolean;
  /** ကတ်အကျယ် (px) — desktop */
  cardWidth?: number;
  /** Viewport မှာ အနည်းဆုံး ကတ်ဘယ်လောက် ပြရမလဲ — seamless repeat အတွက် */
  minCardsVisible?: number;
  className?: string;
}

export function BookDriftRow({
  books,
  user,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
  onOpenAuth,
  badge,
  duration = 60,
  reverse = false,
  cardWidth = 220,
  minCardsVisible = 10,
  className = '',
}: BookDriftRowProps) {
  /**
   * Clone + Seamless
   * Seamless loop အတွက် — တစ် set ဟာ viewport ထက် ကျယ်ရမယ်
   * စာအုပ် ၄ ခုပဲ ရှိရင် — repeat ၃ ခု = 12 items — viewport (10 cards) ထက် ကျယ်
   */
  const singleSet = useMemo(() => {
    if (books.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(minCardsVisible / books.length));
    const set: Book[] = [];
    for (let r = 0; r < repeatCount; r++) set.push(...books);
    return set;
  }, [books, minCardsVisible]);

  if (books.length === 0) return null;

  const renderCard = (book: Book, index: number, isClone: boolean) => (
    <div
      className="drift-item"
      key={`${book._id}-${index}-${isClone ? 'clone' : 'orig'}`}
      style={{ ['--drift-card-width' as string]: `${cardWidth}px` }}
    >
      <BookCard
        book={book}
        badge={badge}
        isWishlisted={user?.wishlist?.includes(book._id) ?? false}
        onToggleWishlist={() => (user ? onToggleWishlist(book._id) : onOpenAuth())}
        onAddToCart={() => onAddToCart(book, 1)}
        onQuickView={() => onSelectBook(book)}
      />
    </div>
  );

  return (
    <div
      className={`drift-viewport ${className}`}
      role="region"
      aria-label="Featured books carousel"
    >
      <div
        className={`drift-track ${reverse ? 'is-reverse' : ''}`}
        style={{ ['--drift-duration' as string]: `${duration}s` }}
      >
        {/* Set 1 — real interactive cards */}
        <div className="drift-set">
          {singleSet.map((book, i) => renderCard(book, i, false))}
        </div>

        {/* Set 2 — visual clone — screen reader မဖတ်စေ */}
        <div className="drift-set" aria-hidden="true">
          {singleSet.map((book, i) => renderCard(book, i, true))}
        </div>
      </div>
    </div>
  );
}