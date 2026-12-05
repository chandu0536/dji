import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'erp-db.json');

export function getEmptyStore() {
  return {
    clients: [],
    creators: [],
    campaigns: [],
    pendingOnboarding: [],
    clientRequests: [],
    settings: {
      bufferDays: 25,
      hideInBufferByDefault: true,
      metaAccessToken: '',
      youtubeApiKey: '',
    },
  };
}

let mongoClientPromise = null;
async function getMongoCollection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  if (!mongoClientPromise) {
    const client = new MongoClient(uri);
    mongoClientPromise = client.connect();
  }
  const connected = await mongoClientPromise;
  return connected
    .db(process.env.MONGODB_DB || 'digitweets')
    .collection('erp_state');
}

export function sanitizeStoreForClient(store) {
  return {
    ...store,
    clients: (store.clients || []).map((cl) => {
      const { password: _pwd, ...rest } = cl;
      return { ...rest, hasPassword: Boolean(cl.password) };
    }),
  };
}

export async function readErpStoreAsync() {
  try {
    const col = await getMongoCollection();
    if (col) {
      const doc = await col.findOne({ _id: 'primary' });
      if (doc) {
        return {
          clients: doc.clients || [],
          creators: doc.creators || [],
          campaigns: doc.campaigns || [],
          pendingOnboarding: doc.pendingOnboarding || [],
          clientRequests: doc.clientRequests || [],
          settings: {
            ...getEmptyStore().settings,
            ...(doc.settings || {}),
          },
        };
      }
      // Initialize MongoDB from local file if present, otherwise empty dynamic store
      const local = readErpStore();
      await col.updateOne(
        { _id: 'primary' },
        { $set: { ...local, updatedAt: new Date() } },
        { upsert: true }
      );
      return local;
    }
  } catch {
    // Fallback to local JSON if MongoDB temporarily unreachable
  }
  return readErpStore();
}

function writeLocalFileSafe(nextStore) {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(nextStore, null, 2), 'utf-8');
  } catch {
    // Ignore read-only filesystem errors (e.g., Vercel serverless)
  }
}

export async function writeErpStoreAsync(nextStore) {
  writeLocalFileSafe(nextStore);
  try {
    const col = await getMongoCollection();
    if (col) {
      await col.updateOne(
        { _id: 'primary' },
        { $set: { ...nextStore, updatedAt: new Date() } },
        { upsert: true }
      );
    }
  } catch {
    // Local file written; MongoDB sync skipped on error
  }
  return nextStore;
}

export function readErpStore() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const empty = getEmptyStore();
      writeErpStore(empty);
      return empty;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      clients: parsed.clients || [],
      creators: parsed.creators || [],
      campaigns: parsed.campaigns || [],
      pendingOnboarding: parsed.pendingOnboarding || [],
      clientRequests: parsed.clientRequests || [],
      settings: {
        ...getEmptyStore().settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return getEmptyStore();
  }
}

export function writeErpStore(nextStore) {
  writeLocalFileSafe(nextStore);
  getMongoCollection()
    .then((col) =>
      col?.updateOne(
        { _id: 'primary' },
        { $set: { ...nextStore, updatedAt: new Date() } },
        { upsert: true }
      )
    )
    .catch(() => {});
  return nextStore;
}

export async function clearErpStoreAsync() {
  const empty = getEmptyStore();
  return writeErpStoreAsync(empty);
}
