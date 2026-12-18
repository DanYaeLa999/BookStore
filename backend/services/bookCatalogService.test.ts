import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BookCatalogError,
  isValidIsbn,
  searchGoogleBooks,
} from './bookCatalogService.ts';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function googleResponse(
  options: {
    isbn?: string;
    cover?: string;
    title?: string;
    authors?: string[];
  } = {}
): Response {
  const identifier = options.isbn || '9780141439518';
  return new Response(
    JSON.stringify({
      items: [
        {
          id: 'volume_test',
          volumeInfo: {
            title: options.title || 'A Test Book',
            authors: options.authors || ['Test Author'],
            industryIdentifiers: [{ type: 'ISBN_13', identifier }],
            description: 'Publisher description for the test book.',
            imageLinks: options.cover ? { thumbnail: options.cover } : undefined,
          },
        },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
}

test('validates ISBN-10 and ISBN-13 check digits', () => {
  assert.equal(isValidIsbn('978-0-14-143951-8'), true);
  assert.equal(isValidIsbn('0141439513'), true);
  assert.equal(isValidIsbn('9780141439519'), false);
});

test('uses Google Books cover when its HTTPS image is verified', async () => {
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.startsWith('https://www.googleapis.com/')) {
      assert.equal(new URL(url).searchParams.get('q'), 'editorial cover test');
      assert.equal(init?.redirect, 'error');
      return googleResponse({
        cover: 'http://books.google.com/books/content?id=test&printsec=frontcover',
      });
    }

    assert.equal(url, 'https://books.google.com/books/content?id=test&printsec=frontcover');
    assert.equal(init?.method, 'HEAD');
    return new Response(null, {
      status: 200,
      headers: { 'content-type': 'image/jpeg' },
    });
  };

  const [book] = await searchGoogleBooks('editorial cover test');
  assert.equal(book.coverImageUrl, 'https://books.google.com/books/content?id=test&printsec=frontcover');
  assert.deepEqual(book.authors, ['Test Author']);
});

test('searches ISBNs with an ISBN query and excludes non-matching editions', async () => {
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (!url.startsWith('https://www.googleapis.com/')) {
      return new Response(null, { status: 404 });
    }

    assert.equal(new URL(url).searchParams.get('q'), 'isbn:9780141439518');
    const matching = JSON.parse(await googleResponse().text()) as {
      items: Array<Record<string, unknown>>;
    };
    const other = JSON.parse(
      JSON.stringify(matching.items[0]).replace('9780141439518', '9780131103627')
    ) as Record<string, unknown>;
    return new Response(JSON.stringify({ items: [...matching.items, other] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const results = await searchGoogleBooks('9780141439518');
  assert.equal(results.length, 1);
  assert.equal(results[0].isbn13, '9780141439518');
});

test('falls back to Open Library when Google cover is unavailable', async () => {
  const requested: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requested.push(url);
    if (url.startsWith('https://www.googleapis.com/')) {
      return googleResponse({
        isbn: '9780201633610',
        cover: 'https://books.google.com/unavailable.jpg',
      });
    }
    if (url === 'https://books.google.com/unavailable.jpg') {
      return new Response(null, { status: 404 });
    }
    assert.match(url, /^https:\/\/covers\.openlibrary\.org\/b\/isbn\/9780201633610-L\.jpg\?default=false$/);
    return new Response(null, {
      status: 200,
      headers: { 'content-type': 'image/jpeg' },
    });
  };

  const [book] = await searchGoogleBooks('open library fallback test');
  assert.equal(
    book.coverImageUrl,
    'https://covers.openlibrary.org/b/isbn/9780201633610-L.jpg?default=false',
    `Unexpected cover resolution. Requests: ${requested.join(', ')}`
  );
  assert.equal(requested.length, 3);
});

test('rejects unsafe cover redirects and returns no cover when no safe image exists', async () => {
  const requested: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requested.push(url);
    if (url.startsWith('https://www.googleapis.com/')) {
      return googleResponse({
        isbn: '9780131103627',
        cover: 'https://books.google.com/redirect.jpg',
      });
    }
    if (url === 'https://books.google.com/redirect.jpg') {
      return new Response(null, {
        status: 302,
        headers: { location: 'http://127.0.0.1/private' },
      });
    }
    return new Response(null, { status: 404 });
  };

  const [book] = await searchGoogleBooks('unsafe redirect cover test');
  assert.equal(book.coverImageUrl, null);
  assert.equal(requested.includes('http://127.0.0.1/private'), false);
});

test('returns validation and rate-limit errors from Google Books', async () => {
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response('quota', { status: 429 });
  };

  await assert.rejects(searchGoogleBooks('x'), (error: unknown) =>
    error instanceof BookCatalogError && error.statusCode === 400
  );
  await assert.rejects(searchGoogleBooks('rate limit test'), (error: unknown) =>
    error instanceof BookCatalogError && error.statusCode === 503
  );
  assert.equal(fetchCount, 1);
});
