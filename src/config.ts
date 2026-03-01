import { config } from "dotenv";

config();

export const ENV = {
  DATABASE_URL:
    process.env.DATABASE_URL || "postgres://rss_user:rss_password@localhost:5433/rss_monitor",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "",
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || "",
  CHECK_INTERVAL_CRON: process.env.CHECK_INTERVAL_CRON || "*/5 * * * *",
};
