import {
  ArrowRight,
  BookOpenCheck,
  Leaf,
  LoaderCircle,
  Search,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCategory } from '../i18n/translations';
import { formatMMK } from '../lib/api';
import { Book, CategorySummary, FeaturedCoupon, User } from '../types';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';

interface StorefrontPageProps {
  books: Book[];
  categories: string[];
  categorySummaries: CategorySummary[];
  newArrivals: Book[];
  bestSellers: Book[];
  featuredCoupon: FeaturedCoupon | null;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  pagination: { page: number; limit: number; total: number; totalPages: number };
  onPageChange: (page: number) => void;
  loading: boolean;
  homeOnly?: boolean;
  wishlistOnly?: boolean;
  user: User | null;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book, qty: number) => void;
  onToggleWishlist: (bookId: string) => void;
  onOpenAuth: () => void;
  onNavigateToCatalog: () => void;
}

const BENEFITS = [
  { icon: BookOpenCheck, title: 'benefitSelection', description: 'benefitSelectionCopy' },
  { icon: Star, title: 'benefitValue', description: 'benefitValueCopy' },
  { icon: ShieldCheck, title: 'benefitQuality', description: 'benefitQualityCopy' },
  { icon: Truck, title: 'benefitReaders', description: 'benefitReadersCopy' },
  { icon: Leaf, title: 'benefitSustainable', description: 'benefitSustainableCopy' },
] as const;

export function StorefrontPage({
  books,
  categories,
  categorySummaries,
  newArrivals,
  bestSellers,
  featuredCoupon,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  pagination = { page: 1, limit: 12, total: 0, totalPages: 1 },
  onPageChange,
  loading,
  homeOnly = false,
  wishlistOnly = false,
  user,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
  onOpenAuth,
  onNavigateToCatalog,
}: StorefrontPageProps) {
  const { lang, t } = useLanguage();
  const displayedBooks = books;
  const newArrivalIds = new Set(newArrivals.map((book) => book._id));
  const bestSellerIds = new Set(bestSellers.map((book) => book._id));
  const featuredBook = newArrivals[0] || books[0];

  const handleWishlist = (bookId: string) => {
    if (user) onToggleWishlist(bookId);
    else onOpenAuth();
  };

  const renderBookCards = (items: Book[], badge?: 'bestseller' | 'new') =>
    items.map((book) => {
      const cardBadge =
        badge ||
        (bestSellerIds.has(book._id)
          ? 'bestseller'
          : newArrivalIds.has(book._id)
          ? 'new'
          : undefined);
      return (
        <BookCard
          key={book._id}
          book={book}
          badge={cardBadge}
          isWishlisted={user?.wishlist?.includes(book._id) ?? false}
          onToggleWishlist={() => handleWishlist(book._id)}
          onAddToCart={() => onAddToCart(book, 1)}
          onQuickView={() => onSelectBook(book)}
        />
      );
    });

  const scrollToBooks = () => {
    onNavigateToCatalog();
    window.setTimeout(() => {
      document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
    }, 0);
  };

  const categoryNames = categories.length
    ? categories
    : categorySummaries.map((category) => category.name);

  return (
    <main className={homeOnly ? 'pb-10 sm:pb-14' : 'pb-14 sm:pb-20'}>
      {homeOnly && (
        <>
          <section className="bh-container pt-5 sm:pt-8">
            <div className="grid overflow-hidden border-y border-bookhaven-line bg-white lg:min-h-[390px] lg:grid-cols-[1.02fr_0.98fr]">
              <div className="relative flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-16 lg:py-14">
                <div className="absolute left-6 top-0 hidden h-px w-16 bg-bookhaven-gold sm:left-10 sm:block lg:left-16" />
                <p className="bh-eyebrow">{t.storefront.eyebrow}</p>
                <h1 className="mt-3 max-w-xl font-display text-[2.4rem] font-semibold leading-[1.05] tracking-[-0.045em] text-bookhaven-ink sm:text-5xl lg:text-[3.6rem]">
                  {t.storefront.heroTitle}
                </h1>
                <p className="mt-4 max-w-lg text-sm leading-7 text-bookhaven-muted sm:text-base">
                  {t.storefront.heroSubtitle}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectCategory('All')}
                    className="gallery-button px-7"
                  >
                    {t.storefront.browseCollection}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <span className="text-xs text-bookhaven-muted">
                    {t.storefront.freeYangonLead}{' '}
                    <strong className="font-semibold text-bookhaven-ink">
                      {formatMMK(35000, lang)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="relative min-h-[280px] overflow-hidden border-t border-bookhaven-line bg-bookhaven-paper sm:min-h-[350px] lg:min-h-full lg:border-l lg:border-t-0">
                <img
                  src="/src/assets/images/hero_yangon_bookstore_1794943513051.jpg"
                  alt={t.storefront.heroImgAlt}
                  fetchPriority="high"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-bookhaven-deep/55 via-transparent to-bookhaven-ink/5" />
                {featuredBook && (
                  <button
                    type="button"
                    onClick={() => onSelectBook(featuredBook)}
                    className="absolute bottom-5 left-5 flex max-w-[min(90%,340px)] items-center gap-3 border border-white/70 bg-white/96 p-3 text-left shadow-gallery backdrop-blur-sm transition-transform hover:-translate-y-1 sm:bottom-8 sm:left-8 sm:gap-4 sm:p-4"
                  >
                    <div className="h-[88px] w-[66px] shrink-0 overflow-hidden shadow-md">
                      <BookCover
                        src={featuredBook.coverImageUrl}
                        title={featuredBook.title}
                        author={featuredBook.author}
                        loading="eager"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-bookhaven-forest">
                        {t.storefront.featuredBook}
                      </span>
                      <span className="mt-1 block line-clamp-2 font-display text-base font-semibold leading-snug text-bookhaven-ink sm:text-lg">
                        {featuredBook.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-bookhaven-muted">
                        {t.storefront.featuredBookNote}
                      </span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>

          <section id="categories" className="bh-container scroll-mt-32 pt-8 sm:pt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="bh-eyebrow">{t.storefront.catalogEyebrow}</p>
                <h2 className="bh-section-heading mt-2">{t.storefront.categoriesHeading}</h2>
              </div>
              <button
                type="button"
                onClick={scrollToBooks}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-bookhaven-forest hover:text-bookhaven-deep sm:text-sm"
              >
                {t.storefront.browseCollection}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {categoryNames.length > 0 ? (
              <div
                className="mt-4 flex gap-2 overflow-x-auto pb-2"
                aria-label={t.nav.categories}
              >
                {categoryNames.map((category) => {
                  const summary = categorySummaries.find((item) => item.name === category);
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => onSelectCategory(category)}
                      className="inline-flex shrink-0 items-center gap-3 border border-bookhaven-line bg-white px-4 py-2.5 text-left text-sm transition-colors hover:border-bookhaven-gold hover:bg-bookhaven-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bookhaven-forest"
                    >
                      <span className="font-medium text-bookhaven-ink">
                        {translateCategory(category, lang)}
                      </span>
                      {summary && (
                        <span className="border-l border-bookhaven-line pl-3 text-xs tabular-nums text-bookhaven-muted">
                          {t.storefront.categoryBooks(summary.count)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : loading ? (
              <div className="mt-4 flex gap-2 overflow-hidden" aria-hidden="true">
                {[0, 1, 2].map((item) => (
                  <span key={item} className="h-10 w-36 shrink-0 animate-pulse bg-bookhaven-paper" />
                ))}
              </div>
            ) : null}
          </section>

          <section id="new-arrivals" className="bh-container scroll-mt-32 pt-8 sm:pt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="bh-eyebrow">{t.storefront.newArrivalsEyebrow}</p>
                <h2 className="bh-section-heading mt-2">{t.storefront.newArrivalsHeading}</h2>
                <p className="mt-2 text-sm text-bookhaven-muted">{t.storefront.newArrivalsCopy}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSortChange('newest');
                  scrollToBooks();
                }}
                className="inline-flex shrink-0 items-center gap-1 self-start text-xs font-semibold text-bookhaven-forest hover:text-bookhaven-deep sm:self-auto sm:text-sm"
              >
                {t.storefront.viewAll}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            {newArrivals.length > 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
                {renderBookCards(newArrivals.slice(0, 4), 'new')}
              </div>
            ) : loading ? (
              <BookGridSkeleton />
            ) : (
              <p className="mt-6 text-sm text-bookhaven-muted">{t.storefront.noBooksTitle}</p>
            )}
          </section>

          {featuredCoupon && (
            <section className="bh-container pt-8 sm:pt-10">
              <div className="relative isolate overflow-hidden bg-bookhaven-forest text-white">
                <img
                  src="/src/assets/images/hero_yangon_bookstore_1794943513051.jpg"
                  alt=""
                  loading="lazy"
                  className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover opacity-20 mix-blend-screen lg:w-1/2"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bookhaven-forest via-bookhaven-forest/95 to-bookhaven-forest/45" />
                <div className="max-w-3xl px-6 py-7 sm:px-9 sm:py-9 lg:px-11">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bookhaven-sand">
                    {t.storefront.promoEyebrow}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl">
                    {t.storefront.promoHeading(featuredCoupon.discountPercentage)}
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-white/75">
                    {t.storefront.promoBody(featuredCoupon.code)}
                  </p>
                  <button
                    type="button"
                    onClick={scrollToBooks}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 bg-bookhaven-cream px-4 py-2 text-sm font-semibold text-bookhaven-forest transition-colors hover:bg-white"
                  >
                    {t.storefront.promoButton}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                <div className="absolute right-8 top-8 hidden border border-white/30 bg-white/10 px-4 py-3 text-center backdrop-blur-sm lg:block">
                  <span className="block font-display text-3xl font-semibold">
                    {featuredCoupon.discountPercentage}%
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.16em] text-white/75">
                    {featuredCoupon.code}
                  </span>
                </div>
              </div>
            </section>
          )}

          {bestSellers.length > 0 && (
            <section
              id="best-sellers"
              className="scroll-mt-32 bg-white/60 py-8 sm:py-10"
            >
              <div className="bh-container">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="bh-eyebrow">{t.storefront.bestSellersEyebrow}</p>
                    <h2 className="bh-section-heading mt-2">
                      {t.storefront.bestSellersHeading}
                    </h2>
                    <p className="mt-2 text-sm text-bookhaven-muted">
                      {t.storefront.bestSellersCopy}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={scrollToBooks}
                    className="inline-flex shrink-0 items-center gap-1 self-start text-xs font-semibold text-bookhaven-forest hover:text-bookhaven-deep sm:self-auto sm:text-sm"
                  >
                    {t.storefront.viewAll}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
                  {renderBookCards(bestSellers.slice(0, 4), 'bestseller')}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {!homeOnly && <section
        id="catalog-grid"
        className={`bh-container scroll-mt-32 ${wishlistOnly ? 'pt-10 sm:pt-14' : 'pt-8 sm:pt-12'}`}
      >
        <div className="flex flex-col gap-5 border-b border-bookhaven-line pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            {!wishlistOnly && <p className="bh-eyebrow">{t.storefront.catalogEyebrow}</p>}
            <h2 className="bh-section-heading mt-2">
              {wishlistOnly ? t.storefront.savedHeading : t.storefront.catalogHeading}
            </h2>
            <p className="mt-2 text-sm text-bookhaven-muted">
              {wishlistOnly ? t.storefront.savedSub : t.storefront.catalogSub}
            </p>
          </div>

          {!wishlistOnly && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(220px,1fr)_auto]">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bookhaven-muted"
                />
                <input
                  id="catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => onSearchChange(event.target.value)}
                  placeholder={t.storefront.searchPlaceholder}
                  aria-label={t.storefront.searchAria}
                  className="gallery-field py-3 pl-10 pr-10 text-sm transition"
                />
                {loading && (
                  <LoaderCircle
                    aria-label="Searching books"
                    className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-bookhaven-forest"
                  />
                )}
              </div>
              <select
                value={sortBy}
                onChange={(event) => onSortChange(event.target.value)}
                aria-label={t.storefront.sortAria}
                className="gallery-field px-4 py-3 text-sm"
              >
                <option value="newest">{t.storefront.sortNewest}</option>
                <option value="price-asc">{t.storefront.sortPriceAsc}</option>
                <option value="price-desc">{t.storefront.sortPriceDesc}</option>
                <option value="rating">{t.storefront.sortRating}</option>
              </select>
            </div>
          )}
        </div>

        {!wishlistOnly && (
          <div
            role="group"
            className="mt-5 flex items-center gap-2 overflow-x-auto pb-2"
            aria-label={t.nav.categories}
          >
            {['All', ...categories].map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`shrink-0 border px-4 py-2 text-xs font-medium transition-colors ${
                  selectedCategory === category
                    ? 'border-bookhaven-forest bg-bookhaven-forest text-white'
                    : 'border-bookhaven-line bg-white text-bookhaven-muted hover:border-bookhaven-sand hover:text-bookhaven-ink'
                }`}
              >
                {translateCategory(category, lang)}
              </button>
            ))}
          </div>
        )}

        {wishlistOnly && !user ? (
          <div className="mt-8 border border-bookhaven-line bg-white p-8 text-center sm:p-12">
            <p className="font-display text-xl font-semibold text-bookhaven-ink">
              {t.storefront.signInSavedTitle}
            </p>
            <p className="mt-2 text-sm text-bookhaven-muted">{t.storefront.signInSavedSub}</p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-5 bg-bookhaven-forest px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-bookhaven-deep"
            >
              {t.storefront.signInBtn}
            </button>
          </div>
       ) : loading && displayedBooks.length === 0 ? (
          <BookGridSkeleton />
          ) : displayedBooks.length === 0 ? (
          <div className="mt-8 border border-bookhaven-line bg-white p-8 text-center sm:p-12">
            <p className="font-display text-xl font-semibold text-bookhaven-ink">
              {t.storefront.noBooksTitle}
            </p>
            <p className="mt-2 text-sm text-bookhaven-muted">
              {wishlistOnly ? t.storefront.noBooksSaved : t.storefront.noBooksSearch}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-5 xl:grid-cols-4">
            {renderBookCards(displayedBooks)}
          </div>
        )}

        {!wishlistOnly && pagination.totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-4" aria-label={t.storefront.paginationAria}>
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="border border-bookhaven-line bg-white px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.storefront.previousPage}
            </button>
            <span className="text-sm tabular-nums text-bookhaven-muted">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="border border-bookhaven-line bg-white px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.storefront.nextPage}
            </button>
          </nav>
        )}
      </section>}

      {homeOnly && (
        <section id="about" className="bh-container scroll-mt-32 pt-8 sm:pt-10">
          <div className="flex flex-col gap-1 border-b border-bookhaven-line pb-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="bh-eyebrow">{t.storefront.servicesSelection}</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-bookhaven-ink sm:text-2xl">
                {t.storefront.benefitsHeading}
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-5">
            {BENEFITS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex items-start gap-2.5 border-b border-bookhaven-line px-2 py-3 sm:border-b-0 sm:border-r sm:last:border-r-0"
              >
                <Icon
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-bookhaven-forest"
                />
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold leading-snug text-bookhaven-ink">
                    {t.storefront[title]}
                  </h3>
                  <p className="mt-1 text-[11px] leading-4 text-bookhaven-muted">
                    {t.storefront[description]}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function BookGridSkeleton() {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      aria-label={t.storefront.loadingBooks}
      className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-5 xl:grid-cols-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="overflow-hidden border border-bookhaven-line bg-white">
          <div className="aspect-[3/4] animate-pulse bg-bookhaven-paper" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-bookhaven-paper" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-bookhaven-paper" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-bookhaven-paper" />
          </div>
        </div>
      ))}
    </div>
  );
}
