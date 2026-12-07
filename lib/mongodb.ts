import { Db, MongoClient } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export function getMongoConfig() {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'talentojrz';

  return {
    uri,
    dbName,
    configured: Boolean(
      uri &&
        (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://')) &&
        !uri.includes('usuario:password@cluster0.xxxxx')
    ),
  };
}

export async function getMongoClient(): Promise<MongoClient> {
  const { uri, configured } = getMongoConfig();

  if (!configured || !uri) {
    throw new Error(
      'MongoDB Atlas no está configurado. Define MONGODB_URI en .env.local.'
    );
  }

  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 7000,
    });
    globalThis._mongoClientPromise = client.connect().catch((err) => {
      globalThis._mongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const { dbName } = getMongoConfig();
  const client = await getMongoClient();
  return client.db(dbName);
}
