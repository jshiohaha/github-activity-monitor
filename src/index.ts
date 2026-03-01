import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import cron from "node-cron";

import { ENV } from "./config";
import { db } from "./db";
import { feedItems, feeds } from "./db/schema";
import { generateSummary } from "./services/ai";
import { fetchFeedItems } from "./services/rss";
import { sendNotification } from "./services/telegram";
import { logger } from "./utils/logger";

export async function fetchFeedsJob() {
  logger.info("Starting fetch feeds job...");
  try {
    const allFeeds = await db.select().from(feeds);
    if (allFeeds.length === 0) return;

    for (const feed of allFeeds) {
      logger.info({ feedUrl: feed.url }, `Fetching items for feed: ${feed.name}`);
      const items = await fetchFeedItems(feed.url);

      if (items.length === 0) continue;

      const guids = items.map((item) => item.guid);
      const existingItems = await db
        .select({ guid: feedItems.guid })
        .from(feedItems)
        .where(inArray(feedItems.guid, guids));

      const existingGuids = new Set(existingItems.map((i) => i.guid));
      const newItems = items.filter((item) => !existingGuids.has(item.guid));

      logger.info({ newItemsCount: newItems.length }, `Found new items for ${feed.name}`);

      if (newItems.length > 0) {
        await db.insert(feedItems).values(
          newItems.map((item) => ({
            feedId: feed.id,
            guid: item.guid,
            title: item.title,
            link: item.link,
            pubDate: new Date(item.pubDate),
            contentSnippet: item.contentSnippet,
          })),
        );
      }

      await db.update(feeds).set({ lastCheckedAt: new Date() }).where(eq(feeds.id, feed.id));
    }
  } catch (error) {
    logger.error({ err: error }, "Error in fetchFeedsJob");
  }
}

export async function generateSummariesJob() {
  logger.info("Starting generate summaries job...");
  try {
    if (ENV.OPENAI_API_KEY) {
      const itemsWithoutSummary = await db
        .select()
        .from(feedItems)
        .where(isNull(feedItems.summary));

      if (itemsWithoutSummary.length > 0) {
        logger.info({ count: itemsWithoutSummary.length }, "Generating summaries for items...");
        for (const item of itemsWithoutSummary) {
          try {
            logger.info({ itemId: item.id }, `Summarizing: ${item.title}`);
            const textToSummarize = `Title: ${item.title}\nLink: ${item.link}\nContent: ${item.contentSnippet || ""}`;
            const summary = await generateSummary(textToSummarize);

            await db.update(feedItems).set({ summary }).where(eq(feedItems.id, item.id));
          } catch (error) {
            logger.error({ err: error, itemId: item.id }, "Failed to generate summary for item");
          }
        }
      }
    } else {
      logger.warn("No OpenAI API key configured. Skipping summary generation.");
    }
  } catch (error) {
    logger.error({ err: error }, "Error in generateSummariesJob");
  }
}

export async function sendNotificationsJob() {
  logger.info("Starting send notifications job...");
  try {
    const isSummaryEnabled = !!ENV.OPENAI_API_KEY;
    const summaryQueryComponent = isSummaryEnabled ? isNotNull(feedItems.summary) : undefined;
    const unnotifiedItems = await db
      .select({
        item: feedItems,
        feedName: feeds.name,
      })
      .from(feedItems)
      .innerJoin(feeds, eq(feedItems.feedId, feeds.id))
      .where(and(eq(feedItems.notified, false), summaryQueryComponent));

    if (unnotifiedItems.length > 0) {
      logger.info({ count: unnotifiedItems.length }, "Sending notifications...");

      const groupedByFeed = unnotifiedItems.reduce((acc, curr) => {
        if (!acc[curr.feedName]) {
          acc[curr.feedName] = [];
        }
        acc[curr.feedName].push(curr.item);
        return acc;
      }, {} as Record<string, typeof unnotifiedItems[0]["item"][]>);

      for (const [feedName, items] of Object.entries(groupedByFeed)) {
        try {
          const messagesToSend: { text: string; itemIds: (typeof items)[0]["id"][] }[] = [];
          let currentChunk = `<b>New GitHub Activity: ${feedName}</b>\n\n`;
          let currentItemIds: (typeof items)[0]["id"][] = [];

          for (const item of items) {
            const itemText = `• <a href="${item.link}">${item.title}</a>\n  ${item.summary}\n\n`;

            // Telegram has a 4096 char limit, safe chunking size is ~4000
            if (currentChunk.length + itemText.length > 4000 && currentItemIds.length > 0) {
              messagesToSend.push({ text: currentChunk, itemIds: currentItemIds });

              currentChunk = `<b>New GitHub Activity: ${feedName} (cont.)</b>\n\n` + itemText;
              currentItemIds = [item.id];
            } else {
              currentChunk += itemText;
              currentItemIds.push(item.id);
            }
          }

          if (currentItemIds.length > 0) {
            messagesToSend.push({ text: currentChunk, itemIds: currentItemIds });
          }

          for (const message of messagesToSend) {
            await sendNotification(message.text);
            await db.update(feedItems).set({ notified: true }).where(inArray(feedItems.id, message.itemIds));
          }
        } catch (error) {
          logger.error({ err: error, feedName }, "Failed to notify for feed");
        }
      }
    }
  } catch (error) {
    logger.error({ err: error }, "Error in sendNotificationsJob");
  }
}

// Start cron jobs
logger.info("Starting RSS Monitor...");
logger.info({ cron: ENV.CHECK_INTERVAL_CRON }, "Fetch job schedule");
cron.schedule(ENV.CHECK_INTERVAL_CRON, fetchFeedsJob);

// // The downstream jobs can run more frequently to ensure quick processing
// logger.info({ cron: "* * * * *" }, "Summary job schedule");
// cron.schedule("* * * * *", generateSummariesJob);

logger.info({ cron: "* * * * *" }, "Notification job schedule");
cron.schedule("* * * * *", sendNotificationsJob);

// Run once immediately on start
(async () => {
  await fetchFeedsJob();
  await generateSummariesJob();
  await sendNotificationsJob();
})();
