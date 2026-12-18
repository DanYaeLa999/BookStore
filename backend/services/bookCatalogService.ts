export interface CatalogBook {
  providerId: string;
  title: string;
  authors: string[];
  isbn10?: string;
  isbn13?: string;
  publisher?: string;
  publishedDate?: string;
  description?: string;
  pageCount?: number;
  language?: string;
  categories: string[];
  coverImageUrl: string | null;
}

export class BookCatalogError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = 'BookCatalogError';
  }
}

const GOOGLE_BOOKS_URL = 'https://www.googleapis.com/books/v1/volumes';
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const IMAGE_CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const REQUEST_TIMEOUT_MS = 5000;
const SEARCH_RESULT_LIMIT = 12;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface GoogleVolumesResponse {
  items?: unknown;
}

interface NormalizedCatalogBook extends CatalogBook {
  googleCoverCandidate?: string;
}

const searchCache = new Map<string, CacheEntry<CatalogBook[]>>();
const imageCache = new Map<string, CacheEntry<boolean>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function writeCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number
): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function normalizeIsbn(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase();
}

export function isValidIsbn(value: string): boolean {
  const isbn = normalizeIsbn(value);
  if (/^97[89]\d{10}$/.test(isbn)) {
    const sum = Array.from(isbn.slice(0, 12)).reduce(
      (total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3),
      0
    );
    return (10 - (sum % 10)) % 10 === Number(isbn[12]);
  }

  if (/^\d{9}[\dX]$/.test(isbn)) {
    const sum = Array.from(isbn.slice(0, 9)).reduce(
      (total, digit, index) => total + Number(digit) * (10 - index),
      0
    );
    const checkDigit = isbn[9] === 'X' ? 10 : Number(isbn[9]);
    return (sum + checkDigit) % 11 === 0;
  }

  return false;
}

function validateSearchQuery(value: string): { query: string; isbn?: string } {
  const query = value.trim().replace(/\s+/g, ' ');
  if (
    query.length < 2 ||
    query.length > 120 ||
    /[\u0000-\u001f\u007f]/.test(query)
  ) {
    throw new BookCatalogError('Search must be 2–120 characters.', 400);
  }

  const compact = normalizeIsbn(query);
  if (/^(?:\d{9}[\dX]|\d{13})$/.test(compact)) {
    if (!isValidIsbn(compact)) {
      throw new BookCatalogError('Enter a valid ISBN-10 or ISBN-13.', 400);
    }
    return { query: `isbn:${compact}`, isbn: compact };
  }

  return { query, isbn: undefined };
}

function cleanText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, maxLength) : undefined;
}

function validStringArray(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, maxLength))
    .filter((item): item is string => Boolean(item))
    .slice(0, maxItems);
}

function normalizeGoogleImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isGoogleBooksHost =
      hostname === 'books.google.com' ||
      hostname === 'books.googleusercontent.com' ||
      hostname.endsWith('.googleusercontent.com');
    if (!isGoogleBooksHost || !['http:', 'https:'].includes(url.protocol)) return undefined;
    url.protocol = 'https:';
    return url.toString();
  } catch {
    return undefined;
  }
}

function getGoogleCoverCandidate(imageLinks: unknown): string | undefined {
  if (!isRecord(imageLinks)) return undefined;
  for (const key of ['extraLarge', 'large', 'medium', 'small', 'thumbnail', 'smallThumbnail']) {
    const candidate = normalizeGoogleImageUrl(imageLinks[key]);
    if (candidate) return candidate;
  }
  return undefined;
}

function getValidIdentifiers(value: unknown): { isbn10?: string; isbn13?: string } {
  const identifiers = Array.isArray(value) ? value : [];
  let isbn10: string | undefined;
  let isbn13: string | undefined;

  for (const entry of identifiers) {
    if (!isRecord(entry) || typeof entry.identifier !== 'string') continue;
    const identifier = normalizeIsbn(entry.identifier);
    if (!isValidIsbn(identifier)) continue;
    if (entry.type === 'ISBN_10' && !isbn10) isbn10 = identifier;
    if (entry.type === 'ISBN_13' && !isbn13) isbn13 = identifier;
  }

  return { isbn10, isbn13 };
}

function normalizeVolume(value: unknown): NormalizedCatalogBook | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || !isRecord(value.volumeInfo)) {
    return undefined;
  }

  const info = value.volumeInfo;
  const title = cleanText(info.title, 500);
  const authors = validStringArray(info.authors, 10, 300);
  if (!title || authors.length === 0) return undefined;

  const pageCount =
    typeof info.pageCount === 'number' && Number.isInteger(info.pageCount) && info.pageCount > 0
      ? info.pageCount
      : undefined;

  return {
    providerId: value.id.slice(0, 128),
    title,
    authors,
    ...getValidIdentifiers(info.industryIdentifiers),
    publisher: cleanText(info.publisher, 200),
    publishedDate: cleanText(info.publishedDate, 40),
    description: cleanText(info.description, 3000),
    pageCount,
    language: cleanText(info.language, 40),
    categories: validStringArray(info.categories, 8, 160),
    coverImageUrl: null,
    googleCoverCandidate: getGoogleCoverCandidate(info.imageLinks),
  };
}

async function request(
  url: string,
  init: RequestInit,
  purpose: 'Google Books' | 'cover image'
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      redirect: init.redirect ?? 'follow',
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new BookCatalogError(`${purpose} request timed out. Please try again.`, 504);
    }
    throw new BookCatalogError(`${purpose} service is temporarily unavailable.`, 502);
  } finally {
    clearTimeout(timer);
  }
}

async function readGoogleJson(url: URL): Promise<Record<string, unknown>> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim();
  if (apiKey) url.searchParams.set('key', apiKey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      signal: controller.signal,
    });
    if (response.status === 429) {
      throw new BookCatalogError('Google Books is rate-limiting requests. Try again shortly.', 503);
    }
    if (response.status === 403) {
      throw new BookCatalogError(
        'Google Books rejected the request. Check the server API configuration or quota.',
        503
      );
    }
    if (!response.ok) {
      throw new BookCatalogError('Google Books could not complete the search.', 502);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new BookCatalogError('Google Books request timed out. Please try again.', 504);
      }
      throw new BookCatalogError('Google Books returned an invalid response.', 502);
    }
    if (!isRecord(payload)) {
      throw new BookCatalogError('Google Books returned an invalid response.', 502);
    }
    return payload;
  } catch (error) {
    if (error instanceof BookCatalogError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new BookCatalogError('Google Books request timed out. Please try again.', 504);
    }
    throw new BookCatalogError('Google Books service is temporarily unavailable.', 502);
  } finally {
    clearTimeout(timer);
  }
}

function isAllowedFinalCoverUrl(value: string, provider: 'google' | 'openlibrary'): boolean {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      (url.port && url.port !== '443')
    ) {
      return false;
    }
    if (provider === 'openlibrary') return url.hostname === 'covers.openlibrary.org';
    return (
      url.hostname === 'books.google.com' ||
      url.hostname === 'books.googleusercontent.com' ||
      url.hostname.endsWith('.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

async function isUsableCover(
  url: string,
  provider: 'google' | 'openlibrary'
): Promise<boolean> {
  const cached = readCache(imageCache, url);
  if (cached !== undefined) return cached;

  try {
    if (!isAllowedFinalCoverUrl(url, provider)) return false;
    let requestUrl = url;
    for (let redirects = 0; redirects <= 4; redirects += 1) {
      const response = await request(
        requestUrl,
        { method: 'HEAD', headers: { Accept: 'image/*' }, redirect: 'manual' },
        'cover image'
      );
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || redirects === 4) return false;
        let redirectUrl: string;
        try {
          redirectUrl = new URL(location, requestUrl).toString();
        } catch {
          return false;
        }
        if (!isAllowedFinalCoverUrl(redirectUrl, provider)) return false;
        requestUrl = redirectUrl;
        continue;
      }

      const contentType = response.headers
        .get('content-type')
        ?.split(';', 1)[0]
        .trim()
        .toLowerCase();
      const usable =
        response.ok &&
        Boolean(contentType?.startsWith('image/')) &&
        isAllowedFinalCoverUrl(response.url || requestUrl, provider);
      writeCache(imageCache, url, usable, IMAGE_CACHE_TTL_MS);
      return usable;
    }

    return false;
  } catch (error) {
    if (!(error instanceof BookCatalogError)) throw error;
    writeCache(imageCache, url, false, 60 * 1000);
    return false;
  }
}

async function resolveCover(book: NormalizedCatalogBook): Promise<string | null> {
  if (
    book.googleCoverCandidate &&
    (await isUsableCover(book.googleCoverCandidate, 'google'))
  ) {
    return book.googleCoverCandidate;
  }

  const isbn = book.isbn13 || book.isbn10;
  if (!isbn) return null;

  const openLibraryUrl = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg?default=false`;
  if (await isUsableCover(openLibraryUrl, 'openlibrary')) return openLibraryUrl;
  return null;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapItem: (item: T) => Promise<R>
): Promise<R[]> {
  const output = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(limit, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        output[index] = await mapItem(items[index]);
      }
    })
  );
  return output;
}

async function addVerifiedCovers(books: NormalizedCatalogBook[]): Promise<CatalogBook[]> {
  return mapWithConcurrency(books, 4, async (book) => ({
    providerId: book.providerId,
    title: book.title,
    authors: book.authors,
    isbn10: book.isbn10,
    isbn13: book.isbn13,
    publisher: book.publisher,
    publishedDate: book.publishedDate,
    description: book.description,
    pageCount: book.pageCount,
    language: book.language,
    categories: book.categories,
    coverImageUrl: await resolveCover(book),
  }));
}

export async function searchGoogleBooks(value: string): Promise<CatalogBook[]> {
  const { query, isbn } = validateSearchQuery(value);
  const cacheKey = query.normalize('NFKC').toLocaleLowerCase();
  const cached = readCache(searchCache, cacheKey);
  if (cached) return cached;

  const url = new URL(GOOGLE_BOOKS_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('maxResults', String(SEARCH_RESULT_LIMIT));
  url.searchParams.set('printType', 'books');
  url.searchParams.set('orderBy', 'relevance');

  const payload = (await readGoogleJson(url)) as GoogleVolumesResponse;
  const volumes = Array.isArray(payload.items) ? payload.items : [];
  const normalized = volumes
    .map(normalizeVolume)
    .filter((book): book is NormalizedCatalogBook => Boolean(book));
  const matching = isbn
    ? normalized.filter((book) => book.isbn10 === isbn || book.isbn13 === isbn)
    : normalized;
  const results = await addVerifiedCovers(matching);
  writeCache(searchCache, cacheKey, results, SEARCH_CACHE_TTL_MS);
  return results;
}

export async function getGoogleBookById(volumeId: string): Promise<CatalogBook> {
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(volumeId)) {
    throw new BookCatalogError('The selected book reference is invalid.', 400);
  }

  const url = new URL(`${GOOGLE_BOOKS_URL}/${encodeURIComponent(volumeId)}`);
  const payload = await readGoogleJson(url);
  const book = normalizeVolume(payload);
  if (!book || book.providerId !== volumeId) {
    throw new BookCatalogError('Google Books no longer has this book record.', 404);
  }
  const [bookWithCover] = await addVerifiedCovers([book]);
  return bookWithCover;
}
