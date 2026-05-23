import * as cheerio from 'cheerio';
import type { BrowserManager } from '../browser.js';
import type { PerfumeDetails } from '../types.js';
import { extractPerfumeDetails } from '../extractor.js';
import { searchPerfumes } from './search.js';

const BASE_URL = 'https://www.parfumo.com';

export async function getDetails(
  browser: BrowserManager,
  params: { url?: string; brand?: string; name?: string },
): Promise<PerfumeDetails> {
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

  const html = await browser.getPageContent(
    targetUrl,
    '[itemprop="aggregateRating"]',
    ['.sim_item', '.s-circle-container', '.notes_list'],
  );
  const $ = cheerio.load(html);

  const urlParts = targetUrl.split('/');
  const brand =
    urlParts.length >= 5
      ? decodeURIComponent(urlParts[4]).replace(/_/g, ' ')
      : params.brand || '';
  const rawName =
    urlParts.length >= 6 ? decodeURIComponent(urlParts[5]) : params.name || '';
  const name = rawName.replace(/_/g, ' ');

  const extracted = extractPerfumeDetails($);

  return { name, brand, url: targetUrl, ...extracted };
}
