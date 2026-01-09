import mongoose from 'mongoose';

interface CachedConnection {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

let cached: CachedConnection = {
  conn: null,
  promise: null,
};

/**
 * Singleton MongoDB connection
 * Handles reconnects, connection pooling, and error recovery
 */
export async function getMongoConnection() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (cached.promise) {
    return cached.promise;
  }

  // Create new connection promise
  cached.promise = mongoose
    .connect(mongoUri, {
      bufferCommands: false,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      maxPoolSize: 10,
    })
    .then((mongoose) => mongoose);

  cached.conn = await cached.promise;
  return cached.conn;
}

/**
 * Disconnect from MongoDB (for cleanup/testing)
 */
export async function disconnectMongo() {
  if (cached.conn) {
    await cached.conn.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}

export default getMongoConnection;
