# GitHub RSS Monitor Complete

I have set up the project locally with all the requirements fulfilled! Here is a breakdown of what was created and how you can use and verify it.

## Overview of Implementation
- **Runtime:** `Bun` configuration
- **Database:** Local `PostgreSQL` instance running via `docker-compose` on port 5433 (changed from 5432 to avoid collision). We used `Drizzle ORM` to create and query the schema.
- **AI Summary Service:** Integrated Vercel AI SDK wrappers configured to use OpenAI. The service logic simply exposes `generateSummary(content: string)`, allowing easy swapping of providers (e.g. Anthropic) in `src/services/ai.ts` later if needed.
- **RSS Parsing:** Set up with `rss-parser` capable of handling different GitHub RSS feeds, from releases and tags to user activity and repo commits.
- **Telegram Notification:** Handles asynchronous unbatched pushing to Telegram via `node-telegram-bot-api`.

## Configuration
Before running the bot in production, create a `.env` file in `~/projects/github-rss-monitor/` to populate your tokens:

```env
# Optional overrides for your keys/chat ID
OPENAI_API_KEY="sk-..."
TELEGRAM_BOT_TOKEN="123456789:ABCDefgh..."
TELEGRAM_CHAT_ID="-100123456789"
CHECK_INTERVAL_CRON="*/5 * * * *" # Checks every 5 mins by default
```

## How to Verify
I've already started the Docker container and applied the database migrations. You can test the application by doing the following:

**1. Add a sample feed**
Run the helper script to add a GitHub feed to the database:
```bash
cd ~/projects/github-rss-monitor
bun run src/add-feed.ts "https://github.com/solana-labs/solana/releases.atom" "Solana Global Activity"
```

Alternative RSS Feeds
```bash
User activity (events): https://github.com/<user>.atom
Repo commits: https://github.com/<owner>/<repo>/commits/<branch>.atom
Repo pull requests: https://github.com/<owner>/<repo>/pulls.atom
Releases: https://github.com/<owner>/<repo>/releases.atom
Tags (often via releases/tags pages), issues/PRs via search feeds in some cases
```

**2. Test the parsing and notification flow**
Run the main index script to perform an immediate sync check. If there are new items, it will try to summarize and push them to Telegram.
```bash
bun src/index.ts
```

If everything is correct, you should see logs about feeds being fetched and (if your API keys are correct) receive Telegram messages!
