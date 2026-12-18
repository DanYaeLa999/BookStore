import { useState } from 'react';
import {
  Heart,
  Languages,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { User } from '../types';

export type AppView =
  | 'home'
  | 'catalog'
  | 'wishlist'
  | 'orders'
  | 'checkout'
  | 'admin'
  | 'categories'
  | 'new-arrivals'
  | 'best-sellers'
  | 'about'
  | 'contact';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onFocusSearch: () => void;
}

function LanguageToggle({
  lang,
  setLang,
  label,
}: {
  lang: 'en' | 'my';
  setLang: (lang: 'en' | 'my') => void;
  label: string;
}) {
  return (
    <div
      className="inline-flex items-center gap-2"
      role="group"
      aria-label={label}
    >
      {(['en', 'my'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setLang(value)}
          aria-pressed={lang === value}
          className={`text-[11px] font-medium uppercase tracking-[0.15em] transition-colors ${
            lang === value
              ? 'text-bookhaven-ink'
              : 'text-bookhaven-muted hover:text-bookhaven-ink'
          }`}
        >
          {value}
        </button>
      ))}
    </div>
  );
}

export function Navbar({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  user,
  onOpenAuth,
  onLogout,
  onFocusSearch,
}: NavbarProps) {
  const { lang, setLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const sectionLinks: { label: string; view: AppView }[] = [
    { label: t.nav.home, view: 'home' },
    { label: t.nav.shop, view: 'catalog' },
    { label: t.nav.categories, view: 'categories' },
    { label: t.nav.newArrivals, view: 'new-arrivals' },
    { label: t.nav.bestSellers, view: 'best-sellers' },
    { label: t.nav.aboutUs, view: 'about' },
    { label: t.nav.contact, view: 'contact' },
  ];

  const isCurrentSection = (view: AppView) => activeView === view;

  const accountViewIsActive =
    activeView === 'orders' || (user?.role === 'admin' && activeView === 'admin');

  const navigateToView = (view: AppView) => {
    setMenuOpen(false);
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = () => {
    setMenuOpen(false);
    onFocusSearch();
  };

  // အသစ်
  const linkClass =
  'whitespace-nowrap border-b border-transparent py-1 text-[14px] font-medium tracking-normal text-bookhaven-ink/80 transition-all duration-300 hover:border-bookhaven-ink hover:text-bookhaven-ink';

  const iconButtonClass =
    'flex h-9 w-9 items-center justify-center text-bookhaven-ink transition-colors duration-500 hover:text-bookhaven-accent';

  return (
    <header className="sticky top-0 z-40 border-b border-bookhaven-ink/10 bg-bookhaven-bg">
      <div className="bh-container flex min-h-[72px] items-center justify-between gap-6 py-4 sm:min-h-[84px]">
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigateToView('home')}
          className="flex shrink-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bookhaven-accent"
          aria-label={t.nav.home}
        >
          <span className="font-display text-[18px] font-normal leading-none tracking-[-0.01em] text-bookhaven-ink sm:text-[22px]">
            Modern Literary Gallery
          </span>
        </button>

        {/* Desktop nav links */}
        <nav
          className="hidden items-center gap-6 xl:flex 2xl:gap-8"
          aria-label={t.nav.primaryNavLabel}
        >
          {sectionLinks.map((link) => {
            const current = isCurrentSection(link.view);
            return (
              <button
                key={link.view}
                type="button"
                onClick={() => navigateToView(link.view)}
                aria-current={current ? 'page' : undefined}
                className={`${linkClass} ${
                  current ? 'border-bookhaven-ink font-medium text-bookhaven-ink' : ''
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right side — icons */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="hidden xl:block">
            <LanguageToggle lang={lang} setLang={setLang} label={t.nav.langSwitchAria} />
          </div>

          <button
            type="button"
            onClick={handleSearch}
            aria-label={t.nav.search}
            className={`${iconButtonClass} hidden sm:flex`}
          >
            <Search aria-hidden="true" className="h-[17px] w-[17px]" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => navigateToView('wishlist')}
            aria-label={t.nav.wishlist}
            aria-pressed={activeView === 'wishlist'}
            aria-current={activeView === 'wishlist' ? 'page' : undefined}
            className={`${iconButtonClass} ${
              activeView === 'wishlist' ? 'text-bookhaven-accent' : ''
            }`}
          >
            <Heart
              aria-hidden="true"
              className={`h-[17px] w-[17px] ${activeView === 'wishlist' ? 'fill-bookhaven-accent' : ''}`}
              strokeWidth={1.5}
            />
          </button>

          <button
            type="button"
            onClick={() =>
              user ? navigateToView(user.role === 'admin' ? 'admin' : 'orders') : onOpenAuth()
            }
            aria-label={user ? `${t.nav.account}: ${user.name}` : t.nav.signIn}
            aria-current={accountViewIsActive ? 'page' : undefined}
            className={`${iconButtonClass} hidden sm:flex ${
              accountViewIsActive ? 'text-bookhaven-accent' : ''
            }`}
          >
            <UserIcon aria-hidden="true" className="h-[17px] w-[17px]" strokeWidth={1.5} />
          </button>

          {user && (
            <button
              type="button"
              onClick={onLogout}
              aria-label={t.nav.signOut}
              title={t.nav.signOut}
              className={`${iconButtonClass} hidden sm:flex hover:text-bookhaven-ink`}
            >
              <LogOut aria-hidden="true" className="h-[16px] w-[16px]" strokeWidth={1.5} />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`${t.nav.bag} (${cartCount})`}
            aria-current={activeView === 'checkout' ? 'page' : undefined}
            className={`${iconButtonClass} relative ${
              activeView === 'checkout' ? 'text-bookhaven-accent' : ''
            }`}
          >
            <ShoppingBag aria-hidden="true" className="h-[17px] w-[17px]" strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="absolute right-1 top-1 flex h-1.5 w-1.5 items-center justify-center rounded-full bg-bookhaven-accent" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.menu}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className={`${iconButtonClass} xl:hidden`}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.5} />
            ) : (
              <Menu aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-bookhaven-ink/10 bg-bookhaven-bg xl:hidden"
        >
          <nav
            className="bh-container grid grid-cols-2 gap-x-6 gap-y-1 py-6 sm:grid-cols-3"
            aria-label={t.nav.primaryNavLabel}
          >
            {sectionLinks.map((link) => {
              const current = isCurrentSection(link.view);
              return (
                <button
                  key={link.view}
                  type="button"
                  onClick={() => navigateToView(link.view)}
                  aria-current={current ? 'page' : undefined}
                  className={`px-1 py-2.5 text-left text-sm transition-colors duration-500 ${
                    current
                      ? 'font-medium text-bookhaven-ink underline underline-offset-4'
                      : 'text-bookhaven-muted hover:text-bookhaven-ink'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleSearch}
              className="flex items-center gap-2 px-1 py-2.5 text-left text-sm text-bookhaven-muted transition-colors duration-500 hover:text-bookhaven-ink"
            >
              <Search aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              {t.nav.search}
            </button>
            <button
              type="button"
              onClick={() => navigateToView('wishlist')}
              aria-current={activeView === 'wishlist' ? 'page' : undefined}
              className={`flex items-center gap-2 px-1 py-2.5 text-left text-sm transition-colors duration-500 ${
                activeView === 'wishlist'
                  ? 'font-medium text-bookhaven-ink underline underline-offset-4'
                  : 'text-bookhaven-muted hover:text-bookhaven-ink'
              }`}
            >
              <Heart aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              {t.nav.wishlist}
            </button>
            <button
              type="button"
              onClick={() => navigateToView('orders')}
              aria-current={activeView === 'orders' ? 'page' : undefined}
              className={`flex items-center gap-2 px-1 py-2.5 text-left text-sm transition-colors duration-500 ${
                activeView === 'orders'
                  ? 'font-medium text-bookhaven-ink underline underline-offset-4'
                  : 'text-bookhaven-muted hover:text-bookhaven-ink'
              }`}
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              {t.nav.orders}
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigateToView('admin')}
                aria-current={activeView === 'admin' ? 'page' : undefined}
                className={`px-1 py-2.5 text-left text-sm transition-colors duration-500 ${
                  activeView === 'admin'
                    ? 'font-medium text-bookhaven-ink underline underline-offset-4'
                    : 'text-bookhaven-muted hover:text-bookhaven-ink'
                }`}
              >
                {t.nav.adminConsole}
              </button>
            )}
            <div className="col-span-2 flex items-center justify-between px-1 py-3 sm:col-span-3">
              <span className="inline-flex items-center gap-2 text-sm text-bookhaven-muted">
                <Languages aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                {t.nav.langSwitchAria}
              </span>
              <LanguageToggle lang={lang} setLang={setLang} label={t.nav.langSwitchAria} />
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
                className="flex items-center gap-2 px-1 py-2.5 text-left text-sm text-bookhaven-muted transition-colors duration-500 hover:text-bookhaven-ink"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                {t.nav.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth();
                }}
                className="px-1 py-2.5 text-left text-sm font-medium text-bookhaven-ink transition-colors duration-500 hover:text-bookhaven-accent"
              >
                {t.nav.signIn}
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}