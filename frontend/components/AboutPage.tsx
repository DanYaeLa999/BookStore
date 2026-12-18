import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppView } from './Navbar';

interface AboutPageProps {
  onNavigate?: (view: AppView) => void;
}

const VALUES: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: BookMarked,
    title: 'Curated, not collected',
    description: "Every title is chosen by hand. If it's here, it matters.",
  },
  {
    icon: Truck,
    title: 'Yangon in 24 hours',
    description: 'Same-day courier in the city. Three days to everywhere else.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure, local payments',
    description:
      'KBZPay, WaveMoney, AYAPay, or cash on delivery. Your choice, your way.',
  },
  {
    icon: Star,
    title: 'Real readers, real reviews',
    description: "Honest feedback from people who actually turned the page.",
  },
];

const STEPS: { number: string; title: string; description: string }[] = [
  {
    number: '01',
    title: 'Read',
    description: "Every title is read before it's shelved.",
  },
  {
    number: '02',
    title: 'Select',
    description: "If it doesn't stay with us, it doesn't stay here.",
  },
  {
    number: '03',
    title: 'Cover',
    description: 'We choose editions that feel like art.',
  },
  {
    number: '04',
    title: 'Share',
    description: 'We write what stayed, what challenged, what moved.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const { t } = useLanguage();

  return (
    <main className="bh-container py-10 sm:py-14">
      {/* ============ PAGE HEADER ============ */}
      <div className="mb-10 border-b border-bookhaven-line pb-8">
        <p className="bh-eyebrow">{t.nav.aboutUs}</p>
        <h1 className="bh-section-heading mt-2 max-w-3xl">
          A gallery for readers.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-bookhaven-muted">
          Not a bookstore — a curated space for stories worth keeping. From
          Pansodan Street, Yangon.
        </p>
      </div>

      {/* ============ STORY CARD ============ */}
      <section className="mx-auto max-w-3xl">
        <article className="glass-card glass-card-rim glass-card-sheen relative overflow-hidden px-6 py-10 sm:px-10 sm:py-14">
          <Quote
            aria-hidden="true"
            className="mb-6 h-10 w-10 text-bookhaven-accent/60"
            strokeWidth={1.2}
          />
          <p className="bh-eyebrow">The Story</p>
          <div className="mt-6 space-y-6 font-display text-lg leading-[1.75] text-bookhaven-ink sm:text-xl sm:leading-[1.8]">
            <p>
              Pansodan Street has been Yangon&rsquo;s literary artery for
              decades — a street where books, ideas, and strangers still meet
              in quiet corners.
            </p>
            <p>
              BookHaven began there — not as a business plan, but as a belief:
              that Myanmar readers deserve a bookstore that treats books like
              art, not inventory.
            </p>
            <p>
              We started with six books. Today, we curate every title by hand —
              from timeless classics to the voices that are shaping the future.
              Every book on our shelves is chosen for a reason. Every cover
              tells a story before you open it.
            </p>
          </div>
          <footer className="mt-10 flex items-center gap-3 border-t border-bookhaven-line pt-6">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent"
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <p className="font-display text-base text-bookhaven-muted sm:text-lg">
              — Modern Literary Gallery
            </p>
          </footer>
        </article>
      </section>

      {/* ============ VALUES GRID ============ */}
      <section className="mx-auto mt-16 max-w-5xl sm:mt-20">
        <div className="mb-8">
          <p className="bh-eyebrow">What we believe in</p>
          <h2 className="bh-section-heading mt-2">
            Four things we never compromise.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, description }, index) => (
            <article
              key={title}
              style={{ animationDelay: `${index * 80}ms` }}
              className="glass-card glass-card-rim glass-card-sheen category-card-in group relative flex flex-col p-6"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent transition-all duration-300 group-hover:scale-110 group-hover:bg-bookhaven-accent group-hover:text-white">
                <Icon className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <h3 className="font-display text-xl font-semibold leading-tight text-bookhaven-ink transition-colors duration-300 group-hover:text-bookhaven-accent">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-bookhaven-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ============ HOW WE CURATE ============ */}
      <section className="mx-auto mt-16 max-w-5xl sm:mt-20">
        <div className="mb-8">
          <p className="bh-eyebrow">How we curate</p>
          <h2 className="bh-section-heading mt-2">
            Four steps behind every shelf.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ number, title, description }, index) => (
            <article
              key={number}
              style={{ animationDelay: `${index * 80}ms` }}
              className="glass-card glass-card-rim glass-card-sheen category-card-in relative flex flex-col p-6"
            >
              <span className="font-display text-4xl font-light text-bookhaven-accent/70">
                {number}
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold text-bookhaven-ink">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-bookhaven-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-center text-sm italic text-bookhaven-muted">
          No algorithms. No pressure. Just books we love.
        </p>
      </section>

      {/* ============ VISIT US ============ */}
      <section className="mx-auto mt-16 max-w-5xl sm:mt-20">
        <div className="mb-8">
          <p className="bh-eyebrow">Visit us</p>
          <h2 className="bh-section-heading mt-2">On Pansodan Street.</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Location card */}
          <article className="glass-card glass-card-rim glass-card-sheen relative flex flex-col p-6 sm:p-8">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent">
              <MapPin className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h3 className="font-display text-xl font-semibold text-bookhaven-ink">
              Modern Literary Gallery
            </h3>
            <p className="mt-2 text-sm leading-6 text-bookhaven-muted">
              Pansodan Street, Kyauktada Township,
              <br />
              Yangon, Myanmar
            </p>
            <div className="mt-6 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-bookhaven-muted">
                <Clock className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
                <span>Mon–Sat · 9:00 AM – 8:00 PM</span>
              </div>
              <div className="flex items-center gap-2 text-bookhaven-muted">
                <Clock className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
                <span>Sun · 10:00 AM – 6:00 PM</span>
              </div>
            </div>
          </article>

          {/* Contact card */}
          <article className="glass-card glass-card-rim glass-card-sheen relative flex flex-col p-6 sm:p-8">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent">
              <Phone className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h3 className="font-display text-xl font-semibold text-bookhaven-ink">
              Get in touch
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 text-bookhaven-muted">
                <Phone className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
                <span className="font-mono">09 795 441 200</span>
              </div>
              <div className="flex items-center gap-2 text-bookhaven-muted">
                <Mail className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
                <span>hello@bookhaven.mm</span>
              </div>
              <div className="flex items-center gap-2 text-bookhaven-muted">
                <Package className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
                <span>Yangon 24hrs · Nationwide 3 days</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ============ CTA CARD ============ */}
      {onNavigate && (
        <section className="mx-auto mt-16 max-w-3xl sm:mt-20">
          <article className="glass-card glass-card-rim glass-card-sheen relative px-6 py-12 text-center sm:px-10 sm:py-16">
            <Sparkles
              aria-hidden="true"
              className="mx-auto mb-4 h-8 w-8 text-bookhaven-accent"
              strokeWidth={1.2}
            />
            <p className="bh-eyebrow">Start your story</p>
            <h2 className="mt-3 font-display text-3xl font-light leading-tight text-bookhaven-ink sm:text-4xl">
              Every great book starts with a visit.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-bookhaven-muted">
              Browse our curated collection — or come see us on Pansodan
              Street.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="gallery-button px-6"
              >
                Browse Collection
                <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="glass-button px-6"
              >
                Contact us
              </button>
            </div>
          </article>
        </section>
      )}
    </main>
  );
}