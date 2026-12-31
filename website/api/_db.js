// Connects to MongoDB. Files that start with an underscore are not turned into web addresses
// by Vercel, so this one is only a helper.
import { MongoClient } from "mongodb";

const DATABASE = "recruit_ai";

// The client is kept between calls. On Vercel one running copy of the function handles many
// calls, and this way each call does not open a new connection.
let client;

export async function database() {
  // The address comes from the MONGODB_URI setting. On our own computer we use the local server.
  // On Vercel there is no local server, so a missing setting is a mistake we want to see.
  const uri = process.env.MONGODB_URI || (process.env.VERCEL ? "" : "mongodb://localhost:27017");
  if (!uri) throw new Error("MONGODB_URI is not set");
  client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 }).connect();
  return (await client).db(DATABASE);
}

export async function posters() {
  return (await database()).collection("posters");
}
