import Parser from "rss-parser";

import { logger } from "../utils/logger";

const parser = new Parser({
  customFields: {
    item: ["id"],
  },
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; GitHubRSSMonitor/1.0)",
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
  },
});

export interface ParsedFeedItem {
  guid: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet?: string;
}

export async function fetchFeedItems(feedUrl: string): Promise<ParsedFeedItem[]> {
  try {
    // Check if it's a GitHub PR URL and use API instead
    const gitHubPrMatch = feedUrl.match(/github\.com\/([^/]+)\/([^/]+)\/(pulls|pull)/);
    if (gitHubPrMatch) {
      const [, owner, repo] = gitHubPrMatch;
      return await fetchGitHubPullRequests(owner, repo);
    }

    const response = await fetch(feedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    });

    if (!response.ok) {
      throw new Error(`Status code ${response.status}`);
    }

    const xml = await response.text();
    const feed = await parser.parseString(xml);

    return feed.items.map((item: any) => ({
      guid: item.guid || item.id || item.link || "",
      title: item.title || "No title",
      link: item.link || feedUrl,
      pubDate: item.pubDate || new Date().toISOString(),
      contentSnippet: item.contentSnippet || item.content || "",
    }));
  } catch (error) {
    logger.error({ err: error, feedUrl }, "Failed to fetch feed");
    return [];
  }
}

async function fetchGitHubPullRequests(owner: string, repo: string): Promise<ParsedFeedItem[]> {
  const url = `https://api.github.com/repos/${owner}/${repo}/pulls?state=all&sort=created&direction=desc`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "GitHubRSSMonitor/1.0",
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const pulls = (await response.json()) as any[];

  return pulls.map((pr) => ({
    guid: `pr-${pr.node_id}`,
    title: `[PR] ${pr.title} (#${pr.number})`,
    link: pr.html_url,
    pubDate: pr.created_at,
    contentSnippet: pr.body || "",
  }));
}
