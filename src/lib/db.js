import { MongoClient } from 'mongodb';

let mongoClientPromise = null;

export async function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  if (!mongoClientPromise) {
    const client = new MongoClient(uri);
    mongoClientPromise = client.connect();
  }
  return mongoClientPromise;
}

export async function getMongoCollection(collectionName = 'erp_state') {
  const connected = await getMongoClient();
  if (!connected) return null;
  return connected
    .db(process.env.MONGODB_DB || 'digitweets')
    .collection(collectionName);
}
