
import mongoose from 'mongoose';

let mongoReady = false;
let persistenceMode: 'mongodb' | 'local' | null = null;

function isLocalPersistenceAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.USE_LOCAL_STORE === 'true';
}

export async function connectDatabase(): Promise<boolean> {
  mongoReady = false;
  persistenceMode = null;

  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    if (!isLocalPersistenceAllowed()) {
      throw new Error('MONGODB_URI is required unless local persistence is explicitly enabled for development.');
    }

    persistenceMode = 'local';
    console.log('[BookHaven DB] Using explicitly enabled local transactional persistence.');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    mongoReady = true;
    persistenceMode = 'mongodb';
    console.log(`[BookHaven DB] Connected to MongoDB: ${mongoose.connection.host}`);
    return true;

  } catch (err) {
    console.error('[BookHaven DB] Detailed connection error:', err);

    const reason = (err as Error & {
      reason?: {
        servers?: Map<string, { error?: Error }>;
      };
    }).reason;

    for (const [address, server] of reason?.servers ?? []) {
      console.error(
        `[MongoDB server] ${address}:`,
        server.error?.name,
        server.error?.message
      );
    }

    mongoReady = false;

    if (isLocalPersistenceAllowed()) {
      persistenceMode = 'local';
      const errorName = err instanceof Error ? err.name : 'UnknownError';
      console.warn(`[BookHaven DB] MongoDB connection failed (${errorName}); using explicitly enabled local persistence.`);
      return false;
    }

    persistenceMode = null;
    const errorName = err instanceof Error ? err.name : 'UnknownError';
    throw new Error(`MongoDB connection failed and local persistence is disabled (${errorName}).`);
  }
}

export function isMongoConnected(): boolean {
  return mongoReady && mongoose.connection.readyState === 1;
}

export function isMongoPersistenceEnabled(): boolean {
  return persistenceMode === 'mongodb';
}

export function isLocalStoreInUse(): boolean {
  return persistenceMode === 'local';
}
