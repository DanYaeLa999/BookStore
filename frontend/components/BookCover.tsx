import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

const MISSING_COVER_URLS = new Set([
  '/uploads/covers/cover-1795668925895-608318.jpg',
]);

interface BookCoverProps {
  src: string;
  title: string;
  author?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

function PlaceholderCover({
  title,
  author,
  className,
}: {
  title: string;
  author?: string;
  className: string;
}) {
  return (
    <div
      className={`relative flex flex-col justify-between border border-bookhaven-line bg-bookhaven-paper p-5 text-bookhaven-ink select-none ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] tracking-wide text-bookhaven-muted uppercase">
        <span>BookHaven</span>
        <BookOpen className="w-4 h-4 text-bookhaven-forest" />
      </div>
      <div className="my-auto py-4 border-y border-bookhaven-line">
        <p className="font-display text-lg font-semibold leading-snug text-bookhaven-ink line-clamp-3">
          {title}
        </p>
        {author && <p className="mt-2 text-xs text-bookhaven-muted truncate">{author}</p>}
      </div>
      <div aria-hidden="true" className="mt-4 h-px w-1/3 bg-bookhaven-gold/60" />
    </div>
  );
}

export function BookCover({
  src,
  title,
  author,
  className = '',
  loading = 'lazy',
}: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  if (failed || !src || src === 'bookhaven:placeholder' || MISSING_COVER_URLS.has(src)) {
    return <PlaceholderCover title={title} author={author} className={className} />;
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-bookhaven-paper ${className}`}>
      {!loaded && (
        <div aria-hidden="true" className="absolute inset-0">
          <PlaceholderCover title={title} author={author} className="h-full w-full" />
        </div>
      )}
      <img
        src={src}
        alt={`Cover of ${title}${author ? ` by ${author}` : ''}`}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`absolute inset-0 h-full w-full bg-bookhaven-paper object-contain transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
