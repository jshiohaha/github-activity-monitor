import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

import { logger } from "../utils/logger";

export async function generateSummary(content: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    logger.warn("OPENAI_API_KEY is not set. Returning empty summary.");
    return "";
  }

  try {
    // We use gpt-4o-mini as a fast, cost-effective default, wrapped in the AI SDK
    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt: `Please provide a concise, 1-2 sentence summary of the following GitHub activity/release content:\n\n${content}`,
    });
    return text.trim();
  } catch (error) {
    logger.error({ err: error }, "Failed to generate summary");
    return "Summary generation failed.";
  }
}
