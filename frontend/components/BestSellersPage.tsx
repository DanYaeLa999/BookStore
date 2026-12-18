import { useLanguage } from '../i18n/LanguageContext';
import { Book, User } from '../types';
import { BookDriftRow } from './BookDriftRow';

interface BestSellersPageProps {
  books: Book[];
  user: User | null;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book, qty: number) => void;
  onToggleWishlist: (bookId: string) => void;
  onOpenAuth: () => void;
}

export function BestSellersPage({
  books,
  user,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
  onOpenAuth,
}: BestSellersPageProps) {
  const { t } = useLanguage();
  const duration = Math.max(40, Math.min(120, books.length * 6));

  return (
    <main className="bh-container py-10 sm:py-14">
      <div className="mb-8 border-b border-bookhaven-line pb-6">
        <p className="bh-eyebrow">{t.storefront.bestSellersEyebrow}</p>
        <h1 className="bh-section-heading mt-2">{t.storefront.bestSellersHeading}</h1>
        <p className="mt-2 text-sm text-bookhaven-muted">{t.storefront.bestSellersCopy}</p>
      </div>

      {books.length === 0 ? (
        <p className="text-sm text-bookhaven-muted">{t.storefront.noBooksTitle}</p>
      ) : (
        <BookDriftRow
          books={books}
          user={user}
          onSelectBook={onSelectBook}
          onAddToCart={onAddToCart}
          onToggleWishlist={onToggleWishlist}
          onOpenAuth={onOpenAuth}
          badge="bestseller"
          duration={duration}
          cardWidth={220}
          minCardsVisible={10}
        />
      )}
    </main>
  );
}