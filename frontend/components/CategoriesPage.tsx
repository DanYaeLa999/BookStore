import {
  ArrowRight,
  BookOpen,
  BookMarked,
  Cpu,
  Atom,
  Search,
  Landmark,
  Feather,
  Sparkles,
  User,
  Briefcase,
  Compass,
  Brain,
  Palette,
  Utensils,
  Map,
  Leaf,
  Heart,
  GraduationCap,
  type LucideIcon,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCategory } from '../i18n/translations';
import { CategorySummary } from '../types';

interface CategoriesPageProps {
  categories: string[];
  categorySummaries: CategorySummary[];
  onSelectCategory: (category: string) => void;
}

// Map categories → icon. Fallback: BookOpen.
// Note: horror / religion categories are intentionally not included.
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'literary fiction': BookOpen,
  'literature': BookOpen,
  'fiction': BookOpen,
  'classic literature': BookMarked,
  'classics': BookMarked,
  'classic fiction': BookMarked,
  'gothic fiction': BookMarked,
  'english literature': BookMarked,
  'technology & systems': Cpu,
  'technology and systems': Cpu,
  'technology': Cpu,
  'systems': Cpu,
  'science fiction': Atom,
  'sci-fi': Atom,
  'mystery': Search,
  'thriller': Search,
  'crime': Search,
  'mystery & crime': Search,
  'history': Landmark,
  'poetry': Feather,
  'children': Sparkles,
  "children's fiction": Sparkles,
  'young adult': Sparkles,
  'ya': Sparkles,
  'biography': User,
  'memoir': User,
  'business': Briefcase,
  'self-help': Compass,
  'self help': Compass,
  'philosophy': Brain,
  'art & design': Palette,
  'art': Palette,
  'design': Palette,
  'cooking': Utensils,
  'food': Utensils,
  'travel': Map,
  'science': Leaf,
  'nature': Leaf,
  'romance': Heart,
  'education': GraduationCap,
  'academic': GraduationCap,
};

function getCategoryIcon(category: string): LucideIcon {
  const key = category.toLowerCase().trim();
  if (CATEGORY_ICONS[key]) return CATEGORY_ICONS[key];
  for (const [k, icon] of Object.entries(CATEGORY_ICONS)) {
    if (key.includes(k) || k.includes(key)) return icon;
  }
  return BookOpen;
}

export function CategoriesPage({
  categories,
  categorySummaries,
  onSelectCategory,
}: CategoriesPageProps) {
  const { lang, t } = useLanguage();
  const totalBooks = categorySummaries.reduce((sum, c) => sum + c.count, 0);

  return (
    <main className="bh-container py-10 sm:py-14">
      {/* ============ HERO ============ */}
      <div className="mb-10 border-b border-bookhaven-line pb-8">
        <p className="bh-eyebrow">{t.storefront.catalogEyebrow}</p>
        <h1 className="bh-section-heading mt-2">{t.storefront.categoriesHeading}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-bookhaven-muted">
          {t.storefront.catalogSub}
        </p>

        {totalBooks > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-bookhaven-muted">
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-bookhaven-accent" strokeWidth={1.8} />
              <span className="tabular-nums">
                {t.storefront.categoryBooks(totalBooks)}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* ============ GRID ============ */}
      {categories.length === 0 ? (
        <div className="glass-card glass-card-sheen relative flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <BookOpen className="h-10 w-10 text-bookhaven-muted" strokeWidth={1.2} />
          <p className="font-display text-xl font-semibold text-bookhaven-ink">
            {t.storefront.noBooksTitle}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const summary = categorySummaries.find((item) => item.name === category);
            const Icon = getCategoryIcon(category);

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                style={{ animationDelay: `${index * 60}ms` }}
                className="glass-card glass-card-rim glass-card-sheen category-card-in group relative flex flex-col p-6 text-left"
              >
                {/* Icon — accent circle */}
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bookhaven-accent/10 text-bookhaven-accent transition-all duration-300 group-hover:scale-110 group-hover:bg-bookhaven-accent group-hover:text-white">
                  <Icon className="h-7 w-7" strokeWidth={1.5} />
                </div>

                {/* Title + count */}
                <div className="flex-1">
                  <h2 className="font-display text-2xl font-semibold leading-tight text-bookhaven-ink transition-colors duration-300 group-hover:text-bookhaven-accent">
                    {translateCategory(category, lang)}
                  </h2>
                  {summary && (
                    <p className="mt-2 text-sm text-bookhaven-muted">
                      {t.storefront.categoryBooks(summary.count)}
                    </p>
                  )}
                </div>

                {/* CTA */}
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-bookhaven-accent">
                  <span>{t.storefront.browseCollection}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.8}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}