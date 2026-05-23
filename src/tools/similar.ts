import * as cheerio from 'cheerio';
import type { BrowserManager } from '../browser.js';
import type { SimilarFragrance } from '../types.js';
import { extractSimilarFragrances } from '../extractor.js';
import { searchPerfumes } from './search.js';

const BASE_URL = 'https://www.parfumo.com';

export async function getSimilar(
  browser: BrowserManager,
  params: { url?: string; brand?: string; name?: string },
): Promise<SimilarFragrance[]> {
  let targetUrl: string;

  if (params.url) {
    targetUrl = params.url.startsWith('http')
      ? params.url
      : `${BASE_URL}${params.url}`;
  } else if (params.brand && params.name) {
    const results = await searchPerfumes(browser, {
      query: `${params.brand} ${params.name}`,
      limit: 1,
    });
    if (results.length === 0) {
      throw new Error(`No results found for ${params.brand} ${params.name}`);
    }
    targetUrl = results[0].url;
  } else {
    throw new Error('Either url or brand+name is required');
  }

  const html = await browser.getPageContent(targetUrl, '.sim_item');
  const $ = cheerio.load(html);

  return extractSimilarFragrances($);
}
