import * as cheerio from 'cheerio';
import type { BrowserManager } from '../browser.js';
import type { SearchResult } from '../types.js';
import { extractSearchResults } from '../extractor.js';

const BASE_URL = 'https://www.parfumo.com';

export async function searchPerfumes(
  browser: BrowserManager,
  params: { query: string; limit?: number },
): Promise<SearchResult[]> {
  const { query, limit = 20 } = params;
  const searchUrl = `${BASE_URL}/s_perfumes_x.php?in=1&order=&filter=${encodeURIComponent(query)}`;

  const html = await browser.getPageContent(searchUrl);
  const $ = cheerio.load(html);
  const results = extractSearchResults($, limit);

  return results.map((r) => ({
    ...r,
    url: r.url.startsWith('http') ? r.url : `${BASE_URL}${r.url}`,
  }));
}
