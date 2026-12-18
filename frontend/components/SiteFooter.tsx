import { ArrowUpRight, BookOpen, MapPin } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCategory } from '../i18n/translations';
import type { AppView } from './Navbar';
import { PaymentLogo } from './PaymentLogo';

interface SiteFooterProps {
  categories: string[];
  onSelectCategory: (category: string) => void;
  onNavigate: (view: AppView) => void;
}

export function SiteFooter({
  categories,
  onSelectCategory,
  onNavigate,
}: SiteFooterProps) {
  const { lang, t } = useLanguage();
  const linkClass =
    'inline-flex items-center gap-1 text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bookhaven-accent-bright';

  return (
    <footer
      id="contact"
      className="relative mt-16 overflow-hidden bg-bookhaven-deep text-white"
    >
      {/* Ocean glow — top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bookhaven-accent-bright/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-full max-w-4xl -translate-x-1/2 rounded-full bg-bookhaven-accent-bright/15 blur-3xl"
      />

      <div className="relative bh-container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-12 lg:py-16">
        {/* Brand column */}
        <div>
          <a
            href="#top"
            className="inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white"
          >
            <BookOpen
              aria-hidden="true"
              className="h-6 w-6 text-bookhaven-accent-bright"
              strokeWidth={1.5}
            />
            Modern Literary Gallery
          </a>
          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-bookhaven-accent-bright/70">
            Curated books · Yangon
          </p>

          <h2 className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-bookhaven-accent-bright">
            {t.footer.aboutHeading}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-7 text-white/70">
            {t.footer.aboutCopy}
          </p>
          <p className="mt-5 flex items-start gap-2 text-xs leading-6 text-white/60">
            <MapPin
              aria-hidden="true"
              className="mt-1 h-4 w-4 shrink-0 text-bookhaven-accent-bright"
              strokeWidth={1.8}
            />
            {t.footer.address}
          </p>
        </div>

        {/* Shop column */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-bookhaven-accent-bright">
            {t.footer.shopHeading}
          </h2>
          <ul className="mt-5 space-y-3">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className={linkClass}
              >
                {t.nav.shop}
              </button>
            </li>
            {categories.slice(0, 4).map((category) => (
              <li key={category}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className={linkClass}
                >
                  {translateCategory(category, lang)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Reader care column */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-bookhaven-accent-bright">
            {t.footer.careHeading}
          </h2>
          <ul className="mt-5 space-y-3">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('wishlist')}
                className={linkClass}
              >
                {t.nav.wishlist}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className={linkClass}
              >
                {t.nav.orders}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className={linkClass}
              >
                {t.footer.contact}
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5"
                  strokeWidth={1.8}
                />
              </button>
            </li>
            <li>
              <span className="text-sm text-white/70">{t.footer.delivery}</span>
            </li>
          </ul>
        </div>

        {/* Company / Payment column */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-bookhaven-accent-bright">
            {t.footer.companyHeading}
          </h2>
          <p className="mt-5 text-sm leading-7 text-white/70">
            {t.storefront.servicesSecure}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <PaymentLogo method="KBZPay" size="xs" showLabel />
            <PaymentLogo method="WaveMoney" size="xs" showLabel />
            <PaymentLogo method="AYAPay" size="xs" showLabel />
            <PaymentLogo method="CashOnDelivery" size="xs" showLabel />
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-white/10">
        <div className="bh-container flex flex-col gap-3 py-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <span>{t.footer.copyright(new Date().getFullYear())}</span>
          <span>{t.footer.address}</span>
        </div>
      </div>
    </footer>
  );
}