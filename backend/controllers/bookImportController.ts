import { Response } from 'express';
import { isMongoPersistenceEnabled } from '../config/db.ts';
import {
  generateObjectId,
  loadStore,
  runStoreTransaction,
  StoreBook,
  StoreDatabase,
} from '../config/store.ts';
import { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { BookModel } from '../models/Book.ts';
import {
  BookCatalogError,
  CatalogBook,
  getGoogleBookById,
  isValidIsbn,
  normalizeIsbn,
  searchGoogleBooks,
} from '../services/bookCatalogService.ts';

const PLACEHOLDER_COVER = 'bookhaven:placeholder';

interface DuplicateBook {
  title: string;
  author: string;
  isbn: string;
}

interface CatalogDuplicate {
  by: 'isbn' | 'title-author';
  book: DuplicateBook;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizedStoredIsbn(value: string): string {
  return value.replace(/[^0-9X]/gi, '').toUpperCase();
}

function normalizedText(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function candidateIsbns(book: CatalogBook): string[] {
  return [book.isbn13, book.isbn10].filter((isbn): isbn is string => Boolean(isbn));
}

function duplicateResponse(book: DuplicateBook, by: CatalogDuplicate['by']): CatalogDuplicate {
  return { by, book };
}

async function findMongoDuplicate(book: CatalogBook): Promise<CatalogDuplicate | null> {
  const isbns = candidateIsbns(book);
  if (isbns.length > 0) {
    const existing = await BookModel.findOne({
      $expr: {
        $in: [
          {
            $regexReplace: {
              input: { $toUpper: { $ifNull: ['$isbn', ''] } },
              regex: '[^0-9X]',
              replacement: '',
            },
          },
          isbns,
        ],
      },
    })
      .select('title author isbn')
      .lean();
    return existing
      ? duplicateResponse(
          { title: existing.title, author: existing.author, isbn: existing.isbn },
          'isbn'
        )
      : null;
  }

  const authorVariants = [...new Set([book.authors.join(', '), ...book.authors])];
  const authorConditions = authorVariants.map((author) => ({ title: book.title, author }));
  const existing = await BookModel.findOne({ $or: authorConditions })
    .collation({ locale: 'en', strength: 2 })
    .select('title author isbn')
    .lean();
  return existing
    ? duplicateResponse(
        { title: existing.title, author: existing.author, isbn: existing.isbn },
        'title-author'
      )
    : null;
}

function findLocalDuplicate(book: CatalogBook, store: StoreDatabase): CatalogDuplicate | null {
  const isbns = candidateIsbns(book);
  const existing = isbns.length
    ? store.books.find((item) => isbns.includes(normalizedStoredIsbn(item.isbn)))
    : store.books.find(
        (item) =>
          normalizedText(item.title) === normalizedText(book.title) &&
          [book.authors.join(', '), ...book.authors].some(
            (author) => normalizedText(item.author) === normalizedText(author)
          )
      );
  if (!existing) return null;
  return duplicateResponse(
    { title: existing.title, author: existing.author, isbn: existing.isbn },
    isbns.length ? 'isbn' : 'title-author'
  );
}

async function findDuplicate(book: CatalogBook): Promise<CatalogDuplicate | null> {
  return isMongoPersistenceEnabled()
    ? findMongoDuplicate(book)
    : findLocalDuplicate(book, loadStore());
}

function publicError(res: Response, error: unknown): void {
  if (error instanceof BookCatalogError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  const errorRecord = isRecord(error) ? error : {};
  if (errorRecord.code === 11000) {
    res.status(409).json({ message: 'A book with this ISBN already exists.' });
    return;
  }
  if (
    typeof errorRecord.status === 'number' &&
    errorRecord.status >= 400 &&
    errorRecord.status < 500
  ) {
    res.status(errorRecord.status).json({
      message: error instanceof Error ? error.message : 'The book catalog request was rejected.',
    });
    return;
  }

  res.status(500).json({ message: 'The book catalog request could not be completed.' });
}

export async function searchBookImportCandidates(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (typeof req.query.q !== 'string') {
      throw new BookCatalogError('Enter an ISBN, book title, or author to search.', 400);
    }

    const books = await searchGoogleBooks(req.query.q);
    let duplicates: Array<CatalogDuplicate | null>;
    if (isMongoPersistenceEnabled()) {
      duplicates = await Promise.all(books.map(findMongoDuplicate));
    } else {
      const store = loadStore();
      duplicates = books.map((book) => findLocalDuplicate(book, store));
    }
    const results = books.map((book, index) => ({
      ...book,
      duplicate: duplicates[index],
      canImport: Boolean((book.isbn13 || book.isbn10) && book.description),
    }));
    res.json({ results });
  } catch (error) {
    publicError(res, error);
  }
}

export async function importCatalogBook(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!isRecord(req.body)) {
      throw new BookCatalogError('A valid import request is required.', 400);
    }
    const body = req.body;

    if (
      typeof body.volumeId !== 'string' ||
      !/^[A-Za-z0-9._-]{1,128}$/.test(body.volumeId)
    ) {
      throw new BookCatalogError('Select a valid Google Books result.', 400);
    }
    if (
      typeof body.price !== 'number' ||
      !Number.isSafeInteger(body.price) ||
      body.price < 0 ||
      body.price > 1_000_000_000
    ) {
      throw new BookCatalogError('Enter a valid non-negative book price in MMK.', 400);
    }
    if (
      typeof body.stockCount !== 'number' ||
      !Number.isSafeInteger(body.stockCount) ||
      body.stockCount < 0 ||
      body.stockCount > 10_000_000
    ) {
      throw new BookCatalogError('Enter a valid non-negative stock quantity.', 400);
    }

    const price = body.price;
    const stockCount = body.stockCount;
    const book = await getGoogleBookById(body.volumeId);
    const duplicate = await findDuplicate(book);
    if (duplicate) {
      res.status(409).json({
        message: `This book is already in the catalog: ${duplicate.book.title} (${duplicate.book.isbn}).`,
        duplicate,
      });
      return;
    }

    const isbn = book.isbn13 || book.isbn10;
    if (!isbn || !isValidIsbn(isbn)) {
      throw new BookCatalogError(
        'This Google Books record has no valid ISBN. The existing catalog requires an ISBN to import it.',
        422
      );
    }
    const description = book.description;
    if (!description) {
      throw new BookCatalogError(
        'This book has no publisher description. It cannot be imported without adding book information.',
        422
      );
    }

    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const finalCategory = category || book.categories[0] || '';
    if (
      !finalCategory ||
      finalCategory.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(finalCategory)
    ) {
      throw new BookCatalogError('Enter a valid category for this book.', 400);
    }
    if (book.title.length > 160) {
      throw new BookCatalogError(
        'This title exceeds the existing catalog limit of 160 characters.',
        422
      );
    }
    const author = book.authors.join(', ');
    if (!author || author.length > 100) {
      throw new BookCatalogError('The author information exceeds the existing catalog limit.', 422);
    }

    const language = book.language?.toLowerCase().startsWith('en')
      ? 'English'
      : book.language?.toLowerCase().startsWith('my') ||
        book.language?.toLowerCase().includes('burmese')
      ? 'Myanmar'
      : 'none';
    const coverImageUrl = book.coverImageUrl || PLACEHOLDER_COVER;

    if (isMongoPersistenceEnabled()) {
      const imported = await BookModel.create({
        title: book.title,
        author,
        isbn: normalizeIsbn(isbn),
        description,
        price,
        stockCount,
        category: finalCategory,
        coverImageUrl,
        publisher: book.publisher || '',
        language,
        pages: book.pageCount ?? null,
        reviews: [],
        rating: 0,
        numReviews: 0,
      });
      res.status(201).json({ book: imported });
      return;
    }

    const imported = await runStoreTransaction((store) => {
      const duplicateInTransaction = store.books.find(
        (item) => normalizedStoredIsbn(item.isbn) === normalizeIsbn(isbn)
      );
      if (duplicateInTransaction) {
        throw Object.assign(new Error('A book with this ISBN already exists.'), { status: 409 });
      }

      const now = new Date().toISOString();
      const newBook: StoreBook = {
        _id: generateObjectId(),
        title: book.title,
        author,
        isbn: normalizeIsbn(isbn),
        description,
        price,
        stockCount,
        category: finalCategory,
        coverImageUrl,
        publisher: book.publisher || '',
        language,
        pages: book.pageCount ?? null,
        reviews: [],
        rating: 0,
        numReviews: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.books.unshift(newBook);
      return newBook;
    });

    res.status(201).json({ book: imported });
  } catch (error) {
    publicError(res, error);
  }
}
