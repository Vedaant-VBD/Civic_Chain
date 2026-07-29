import dotenv from "dotenv";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

dotenv.config({ path: resolve(projectRoot, ".env"), quiet: true });

const mongoUriKeys = ["MONGODB_URI", "MongoDB_URI", "MONGO_URI", "MONGODB_URL"];

export function getMongoUri() {
  const foundKey = mongoUriKeys.find((key) => process.env[key]?.trim());
  const mongoUri = foundKey ? process.env[foundKey].trim() : "";

  if (mongoUri && !process.env.MONGODB_URI) {
    process.env.MONGODB_URI = mongoUri;
  }

  return mongoUri;
}
