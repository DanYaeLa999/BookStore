import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  Send,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';

const CONTACT_ITEMS: {
  icon: LucideIcon;
  label: string;
  value: string;
  sublabel: string;
}[] = [
  {
    icon: Phone,
    label: 'Call us',
    value: '09 795 441 200',
    sublabel: 'Mon–Sat · 9 AM – 8 PM',
  },
  {
    icon: Mail,
    label: 'Email us',
    value: 'hello@bookhaven.mm',
    sublabel: 'We reply within 24 hrs',
  },
  {
    icon: MapPin,
    label: 'Visit us',
    value: 'Pansodan Street',
    sublabel: 'Kyauktada Township, Yangon',
  },
  {
    icon: Clock,
    label: 'Store hours',
    value: 'Mon–Sat · 9–8',
    sublabel: 'Sun · 10 AM – 6 PM',
  },
];

const DELIVERY_ITEMS: {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    icon: Truck,
    title: 'Yangon — 24 hours',
    description: 'Same-day courier across the city. Free over 35,000 MMK.',
  },
  {
    icon: Package,
    title: 'Myanmar — 3 days',
    description: 'Nationwide delivery via trusted couriers. Free over 35,000 MMK.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure payment',
    description: 'KBZPay, WaveMoney, AYAPay, or cash on delivery — your choice.',
  },
];

export function ContactPage() {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // ✅ Client-side validation — backend — ကို — မခေါ်ခင် — စစ်
    if (form.name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.subject.trim().length < 2) {
      setError('Please enter a subject (at least 2 characters).');
      return;
    }
    if (form.message.trim().length < 10) {
      setError('Message must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      window.setTimeout(() => setSubmitted(false), 6000);
    } catch (err) {
      const e = err as Error & { status?: number };
      // ✅ Status code — ပါ — ပြ — debug — ရလွယ်
      const status = e.status ? ` [${e.status}]` : '';
      setError(`${e.message}${status}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bh-container py-10 sm:py-14">
      {/* ============ HEADER ============ */}
      <div className="mb-10 border-b border-bookhaven-line pb-8">
        <p className="bh-eyebrow">{t.nav.contact}</p>
        <h1 className="bh-section-heading mt-2 max-w-3xl">
          We&rsquo;d love to hear from you.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-bookhaven-muted">
          Questions about an order? Looking for a book? Or just want to say
          hello — we&rsquo;re here.
        </p>
      </div>

      {/* ============ QUICK CONTACT CARDS ============ */}
      <section className="mb-16">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_ITEMS.map(({ icon: Icon, label, value, sublabel }, index) => (
            <article
              key={label}
              style={{ animationDelay: `${index * 80}ms` }}
              className="glass-card glass-card-rim glass-card-sheen category-card-in group relative flex flex-col p-6"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent transition-all duration-300 group-hover:scale-110 group-hover:bg-bookhaven-accent group-hover:text-white">
                <Icon className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <p className="bh-eyebrow">{label}</p>
              <h3 className="mt-2 font-display text-xl font-semibold leading-tight text-bookhaven-ink transition-colors duration-300 group-hover:text-bookhaven-accent">
                {value}
              </h3>
              <p className="mt-1 text-sm text-bookhaven-muted">{sublabel}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ============ FORM + FIND US ============ */}
      <section className="mb-16 grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Contact form */}
        <article className="glass-card glass-card-rim glass-card-sheen relative p-6 sm:p-10 lg:col-span-3">
          <p className="bh-eyebrow">Send a message</p>
          <h2 className="bh-section-heading mt-2 text-2xl sm:text-3xl">
            How can we help?
          </h2>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-3 rounded-2xl border border-bookhaven-rust/30 bg-bookhaven-rust/10 px-5 py-4 text-sm text-bookhaven-rust"
            >
              {error}
            </div>
          )}

          {submitted ? (
            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-bookhaven-accent/30 bg-bookhaven-accent/10 px-5 py-4 text-sm">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-bookhaven-accent"
                strokeWidth={1.8}
              />
              <span className="text-bookhaven-ink">
                Thanks — we&rsquo;ll be in touch within 24 hours.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block text-xs font-semibold text-bookhaven-muted"
                  >
                    Your name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="gallery-field text-sm"
                    placeholder="Aye Chan"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block text-xs font-semibold text-bookhaven-muted"
                  >
                    Email address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="gallery-field text-sm"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-1.5 block text-xs font-semibold text-bookhaven-muted"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  minLength={2}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="gallery-field text-sm"
                  placeholder="Question about my order"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block text-xs font-semibold text-bookhaven-muted"
                >
                  Message <span className="text-bookhaven-muted">(min 10 characters)</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="gallery-field text-sm"
                  placeholder="Tell us what you're looking for…"
                />
                <p className="mt-1 text-[11px] text-bookhaven-muted">
                  {form.message.trim().length} / 10 characters minimum
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="gallery-button w-full sm:w-auto disabled:opacity-60"
              >
                <Send className="h-4 w-4" strokeWidth={1.8} />
                {submitting ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </article>

        {/* Find us */}
        <aside className="glass-card glass-card-rim glass-card-sheen relative flex flex-col p-6 sm:p-8 lg:col-span-2">
          <p className="bh-eyebrow">Find us</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-bookhaven-ink">
            Pansodan Street
          </h2>

          <div className="mt-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-bookhaven-accent"
                strokeWidth={1.8}
              />
              <div>
                <p className="font-semibold text-bookhaven-ink">
                  Modern Literary Gallery
                </p>
                <p className="mt-1 leading-6 text-bookhaven-muted">
                  Pansodan Street, Kyauktada Township,
                  <br />
                  Yangon, Myanmar
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-bookhaven-accent"
                strokeWidth={1.8}
              />
              <div>
                <p className="font-semibold text-bookhaven-ink">Store hours</p>
                <p className="mt-1 leading-6 text-bookhaven-muted">
                  Mon–Sat · 9:00 AM – 8:00 PM
                  <br />
                  Sun · 10:00 AM – 6:00 PM
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone
                className="mt-0.5 h-4 w-4 shrink-0 text-bookhaven-accent"
                strokeWidth={1.8}
              />
              <div>
                <p className="font-semibold text-bookhaven-ink">Call us</p>
                <p className="mt-1 font-mono leading-6 text-bookhaven-muted">
                  09 795 441 200
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail
                className="mt-0.5 h-4 w-4 shrink-0 text-bookhaven-accent"
                strokeWidth={1.8}
              />
              <div>
                <p className="font-semibold text-bookhaven-ink">Email</p>
                <p className="mt-1 leading-6 text-bookhaven-muted">
                  hello@bookhaven.mm
                </p>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* ============ DELIVERY INFO ============ */}
      <section>
        <div className="mb-8">
          <p className="bh-eyebrow">Delivery &amp; returns</p>
          <h2 className="bh-section-heading mt-2">
            How we get books to you.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {DELIVERY_ITEMS.map(({ icon: Icon, title, description }, index) => (
            <article
              key={title}
              style={{ animationDelay: `${index * 80}ms` }}
              className="glass-card glass-card-rim glass-card-sheen category-card-in group relative flex flex-col p-6"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent transition-all duration-300 group-hover:scale-110 group-hover:bg-bookhaven-accent group-hover:text-white">
                <Icon className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <h3 className="font-display text-xl font-semibold leading-tight text-bookhaven-ink">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-bookhaven-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}