import { useState } from 'react';
import { X, Star, Heart, CheckCircle2, AlertTriangle, XCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCategory } from '../i18n/translations';
import { apiRequest, formatDate, formatMMK } from '../lib/api';
import { Book, User } from '../types';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  onAddToCart: (book: Book, qty: number) => void;
  user: User | null;
  onOpenAuth: () => void;
  onToggleWishlist: (bookId: string) => void;
  onBookUpdated: (updated: Book) => void;
}

export function BookDetailModal({
  book,
  onClose,
  onAddToCart,
  user,
  onOpenAuth,
  onToggleWishlist,
  onBookUpdated,
}: BookDetailModalProps) {
  const { lang, t } = useLanguage();
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  if (!book) return null;

  const isWishlisted = user?.wishlist?.includes(book._id) ?? false;
  const outOfStock = book.stockCount <= 0;
  const lowStock = book.stockCount > 0 && book.stockCount < 5;
  const hasBookMetadata =
    book.numReviews > 0 ||
    Boolean(book.publisher.trim()) ||
    Boolean(book.language.trim()) ||
    (typeof book.pages === 'number' && book.pages > 0);

  const handleDeleteReview = async () => {
    if (!user) return;
    setReviewError(null);
    try {
      const res = await apiRequest<{ book: Book }>(`/api/books/${book._id}/reviews`, {
        method: 'DELETE',
      });
      onBookUpdated(res.book);
      setComment('');
      setRating(5);
    } catch (err) {
      setReviewError((err as Error).message);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setReviewError(null);
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{ book: Book }>(`/api/books/${book._id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      onBookUpdated(res.book);
      setComment('');
    } catch (err) {
      setReviewError((err as Error).message);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bookhaven-ink/55 backdrop-blur-[2px] p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="max-h-[94dvh] w-full max-w-5xl overflow-y-auto border border-bookhaven-line bg-bookhaven-cream shadow-gallery">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-bookhaven-line bg-bookhaven-cream/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div className="text-xs font-medium text-[#5F5B54] flex items-center gap-2 truncate">
            <span>{translateCategory(book.category, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">ISBN {book.isbn}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.bookModal.closeAria}
            className="p-1.5 text-[#5F5B54] hover:text-[#242321] rounded-lg hover:bg-[#EAE6DE] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-4 sm:gap-8 sm:p-6 md:grid-cols-12 md:p-8">
          <div className="md:col-span-5">
            <div className="mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden border border-bookhaven-line bg-bookhaven-paper md:sticky md:top-20">
              <BookCover
                src={book.coverImageUrl}
                title={book.title}
                author={book.author}
                className="w-full h-full"
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-col md:col-span-7">
            <h2
              id="book-detail-title"
              className="font-display text-3xl font-semibold leading-tight text-bookhaven-ink sm:text-4xl"
            >
              {book.title}
            </h2>
            <p className="mt-1.5 text-base text-[#5F5B54]">{t.bookModal.byAuthor(book.author)}</p>

            {hasBookMetadata && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#EAE6DE] pb-4 text-sm text-[#5F5B54]">
                {book.numReviews > 0 && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#242321]">
                    <Star className="h-4 w-4 fill-[#A88961] text-[#A88961]" />
                    <span className="tabular-nums">{book.rating.toFixed(1)}</span>
                    <span className="text-[#746F66]">{t.bookModal.reviewsCount(book.numReviews)}</span>
                  </span>
                )}
                {book.publisher.trim() && <span>{book.publisher}</span>}
                {book.language.trim() && <span>{book.language}</span>}
                {typeof book.pages === 'number' && book.pages > 0 && (
                  <span className="tabular-nums">{t.bookModal.pagesCount(book.pages)}</span>
                )}
              </div>
            )}

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <div className="font-mono text-2xl font-semibold text-bookhaven-ink tabular-nums">
                {formatMMK(book.price, lang)}
              </div>

              {outOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C]">
                  <XCircle className="w-4 h-4" />
                  {t.bookModal.outOfStock}
                </span>
              ) : lowStock ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B45309]">
                  <AlertTriangle className="w-4 h-4" />
                  {t.bookModal.lowStock(book.stockCount)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#263B35]">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.bookModal.inStockAvailable(book.stockCount)}
                </span>
              )}
            </div>

            {book.description.trim() && (
              <p className="mt-4 text-[15px] leading-relaxed text-[#5B574F]">
                {book.description}
              </p>
            )}

            {/* Contiguous Purchase Controls */}
            <div className="mt-6 pt-5 border-t border-[#EAE6DE] flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-[#D8D2C7] rounded-lg bg-white">
                <button
                  type="button"
                  disabled={outOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label={t.bookModal.decreaseQtyAria}
                  className="p-2.5 text-[#5F5B54] hover:text-[#242321] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                  {outOfStock ? 0 : qty}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || qty >= book.stockCount}
                  onClick={() => setQty((q) => Math.min(book.stockCount, q + 1))}
                  aria-label={t.bookModal.increaseQtyAria}
                  className="p-2.5 text-[#5F5B54] hover:text-[#242321] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(book, qty);
                  onClose();
                }}
                className="gallery-button min-w-[160px] flex-1 px-5 disabled:cursor-not-allowed disabled:bg-bookhaven-muted"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{outOfStock ? t.bookModal.unavailable : t.bookModal.addToBag}</span>
              </button>

              <button
                type="button"
                onClick={() => (user ? onToggleWishlist(book._id) : onOpenAuth())}
                aria-label={isWishlisted ? t.storefront.removeSavedAria : t.storefront.saveBookAria}
                className={`inline-flex min-h-11 items-center justify-center gap-2 border px-4 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isWishlisted
                    ? 'border-[#263B35] text-[#263B35] bg-[#263B35]/5'
                    : 'border-[#D8D2C7] text-[#242321] bg-white hover:bg-[#EAE6DE]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#263B35]' : ''}`} />
                <span>{isWishlisted ? t.bookModal.saved : t.bookModal.save}</span>
              </button>
            </div>

            {/* Reader Reviews */}
            <div className="mt-8 pt-6 border-t border-[#EAE6DE]">
              <h3 className="text-base font-semibold text-[#242321]">{t.bookModal.readerReviews}</h3>

              {book.reviews.length === 0 ? (
                <p className="mt-2 text-sm text-[#746F66]">{t.bookModal.noReviews}</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {book.reviews.map((rev, index) => (
                    <div key={rev._id || index} className="pb-4 border-b border-[#EAE6DE] last:border-b-0">
                      <div className="flex items-center justify-between text-xs text-[#746F66]">
                        <span className="font-semibold text-[#242321]">{rev.name}</span>
                        <span>{formatDate(rev.createdAt)}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'fill-[#A88961] text-[#A88961]' : 'text-[#D4D4D8]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-sm text-[#5B574F]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              {user && book.reviews.some((review) => review.user === user.id) && (
                <button
                  type="button"
                  onClick={handleDeleteReview}
                  className="mt-4 text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                >
                  {t.bookModal.deleteMyReview}
                </button>
              )}

              <form onSubmit={handleSubmitReview} className="mt-5 space-y-3 border-t border-[#EAE6DE] pt-4">
                <div className="flex items-center justify-between">
                  <label
                    id="book-review-label"
                    htmlFor="book-review"
                    className="text-xs font-semibold text-[#242321]"
                  >
                    {t.bookModal.writeReview}
                  </label>
                  <div
                    className="flex items-center gap-1"
                    role="group"
                    aria-label={t.bookModal.writeReview}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-pressed={star === rating}
                        aria-label={t.bookModal.rateStarsAria(star)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= rating ? 'fill-[#A88961] text-[#A88961]' : 'text-[#D4D4D8]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                {reviewError && <p role="alert" className="text-xs text-[#B91C1C]">{reviewError}</p>}
                <textarea
                  id="book-review"
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  aria-labelledby="book-review-label"
                  placeholder={
                    user ? t.bookModal.reviewPlaceholderAuthed : t.bookModal.reviewPlaceholderGuest
                  }
                  className="gallery-field min-h-24 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 text-xs font-semibold text-[#242321] bg-[#EAE6DE] hover:bg-[#D8D2C7] rounded-lg transition-colors cursor-pointer"
                >
                  {submittingReview
                    ? t.bookModal.submitting
                    : user
                    ? t.bookModal.submitReview
                    : t.bookModal.signInToReview}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
