import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL || "postgres://rss_user:rss_password@localhost:5432/rss_monitor";

const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });
