import TelegramBot from "node-telegram-bot-api";

import { logger } from "../utils/logger";

let bot: TelegramBot | null = null;

function getBot(): TelegramBot | null {
  if (!bot && process.env.TELEGRAM_BOT_TOKEN) {
    bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
  }
  return bot;
}

export async function sendNotification(message: string) {
  const telegramBot = getBot();
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!telegramBot || !chatId) {
    logger.warn(
      "Telegram bot token or chat ID is missing. Logging instead of sending notification.",
    );
    logger.info(chatId, message);
    return;
  }

  try {
    await telegramBot.sendMessage(chatId, message, {
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to send Telegram notification");
  }
}
