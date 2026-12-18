
import cors from 'cors';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import {
  connectDatabase,
  isLocalStoreInUse,
  isMongoConnected,
  isMongoPersistenceEnabled,
} from './backend/config/db.ts';

import {
  buildSeedData,
  LEGACY_SAMPLE_ISBN_BY_ISBN,
  loadStore,
} from './backend/config/store.ts';

import { BookModel } from './backend/models/Book.ts';
import { CouponModel } from './backend/models/Coupon.ts';
import { UserModel } from './backend/models/User.ts';

import { getJwtSecret } from './backend/middleware/authMiddleware.ts';

import adminRoutes from './backend/routes/adminRoutes.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import bookRoutes from './backend/routes/bookRoutes.ts';
import orderRoutes from './backend/routes/orderRoutes.ts';
import contactRoutes from './backend/routes/contactRoutes.ts';

dotenv.config();

function getAllowedOrigins(): Set<string> {
  const configuredOrigins = [
    process.env.APP_URL,
    ...(process.env.CORS_ORIGINS || '').split(','),
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];

  const origins = new Set<string>();

  for (const value of configuredOrigins) {
    const trimmed = value?.trim();
    if (!trimmed) continue;

    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      throw new Error(`Invalid CORS origin configuration: ${trimmed}`);
    }
  }

  return origins;
}

async function seedMongoIfEmpty(): Promise<void> {
  if (process.env.NODE_ENV === 'production' || !isMongoConnected()) {
    return;
  }

  const seed = buildSeedData();
  const bookCount = await BookModel.countDocuments();

  try {
    for (const book of seed.books) {
      const existingBook = await BookModel.findOne({
        isbn: book.isbn,
      }).lean();

      if (existingBook) continue;

      const legacyIsbn = LEGACY_SAMPLE_ISBN_BY_ISBN[book.isbn];

      if (legacyIsbn) {
        const legacyBook = await BookModel.findOne({
          isbn: legacyIsbn,
        }).lean();

        if (legacyBook) {
          await BookModel.updateOne(
            { _id: legacyBook._id, isbn: legacyIsbn },
            {
              $set: {
                title: book.title,
                author: book.author,
                isbn: book.isbn,
                description: book.description,
                category: book.category,
                coverImageUrl: book.coverImageUrl,
                publisher: book.publisher,
                language: book.language,
                pages: book.pages,
              },
            }
          );

          continue;
        }
      }

      await BookModel.create({
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        description: book.description,
        price: book.price,
        stockCount: book.stockCount,
        category: book.category,
        coverImageUrl: book.coverImageUrl,
        publisher: book.publisher,
        language: book.language,
        pages: book.pages,
      });
    }
  } catch (err) {
    const writeError = err as Error & {
      code?: number;
      writeErrors?: unknown[];
    };

    if (writeError.code !== 11000 && !writeError.writeErrors) {
      throw err;
    }
  }

  if (bookCount === 0) {
    if (seed.users.length > 0) {
      await UserModel.insertMany(
        seed.users.map((u) => ({
          name: u.name,
          email: u.email,
          password: u.password,
          role: u.role,
          isVerified: u.isVerified,
          shippingAddress: u.shippingAddress,
        }))
      );
    }

    await CouponModel.insertMany(
      seed.coupons.map((c) => ({
        code: c.code,
        discountPercentage: c.discountPercentage,
        expiryDate: new Date(c.expiryDate),
        isActive: c.isActive,
      }))
    );
  }

  console.log('[BookHaven DB] Seeded missing MongoDB books.');
}

export async function createApp() {
  const app = express();

  getJwtSecret();
  await connectDatabase();

  if (isMongoPersistenceEnabled()) {
    if (process.env.NODE_ENV !== 'production') {
      await seedMongoIfEmpty();
    }
  } else {
    loadStore();
  }

  // Trust one reverse proxy: Nginx in the split Docker architecture.
  app.set(
    'trust proxy',
    process.env.NODE_ENV === 'production' ? 1 : false
  );

  // Restrict browser access to configured origins.
  const allowedOrigins = getAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }

        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({
    extended: true,
    limit: '10mb',
    parameterLimit: 1000,
  }));

  // Keep existing upload behavior unchanged.
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'))
  );

  app.use(
    '/src/assets',
    express.static(path.resolve(process.cwd(), 'frontend/assets'))
  );

  // Health check
  app.get('/api/health', (_req, res) => {
    const mongoConnected = isMongoConnected();
    const localStoreInUse = isLocalStoreInUse();
    const healthy = mongoConnected || localStoreInUse;

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'error',
      database: mongoConnected
        ? 'mongodb'
        : localStoreInUse
          ? 'transactional-local'
          : 'disconnected',
    });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/books', bookRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/contact', contactRoutes);

  // Backend root route
  app.get('/', (_req, res) => {
    res.status(200).json({
      message: 'Welcome to Bookhaven Backend API',
      status: 'OK',
      health: '/api/health',
      endpoints: {
        auth: '/api/auth',
        books: '/api/books',
        orders: '/api/orders',
        admin: '/api/admin',
        contact: '/api/contact',
      },
    });
  });

  // Error handler must be registered after routes.
  app.use((
    err: Error & { status?: number; statusCode?: number },
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    const status = err.statusCode || err.status || 500;
    const safeStatus =
      Number.isInteger(status) && status >= 400 && status <= 599
        ? status
        : 500;

    const message =
      safeStatus < 500
        ? err.message
        : 'An unexpected server error occurred.';

    res.status(safeStatus).json({ message });
  });

  return app;
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  createApp()
    .then((app) => {
      const server = app.listen(PORT, HOST, () => {
        console.log(
          `[BookHaven Server] Running on http://localhost:${PORT}`
        );
      });

      server.on('error', (err) => {
        console.error('[BookHaven Server] Listen error:', err);
        process.exit(1);
      });
    })
    .catch((err) => {
      console.error('[BookHaven Server] Fatal startup error:', err);
      process.exit(1);
    });
}

export default createApp;
