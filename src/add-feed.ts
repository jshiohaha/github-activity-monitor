import { db } from "./db";
import { feeds } from "./db/schema";

async function addFeed() {
  const url = process.argv[2];
  const name = process.argv[3] || "Unnamed Feed";

  if (!url) {
    console.error("Please provide a feed URL. Usage: bun run src/add-feed.ts <url> [name]");
    process.exit(1);
  }

  try {
    const result = await db.insert(feeds).values({ url, name }).returning();
    console.log("Feed added successfully:", result[0]);
  } catch (error: any) {
    console.error("Error adding feed:", error.message);
  }
  process.exit(0);
}

addFeed();
