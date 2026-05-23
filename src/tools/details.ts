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

  // Parse brand and name from the URL pathname segments.
  // Typical path: /Perfumes/Brand_Name/Perfume_Name/...
  const parsedUrl = new URL(targetUrl, BASE_URL);
  const pathSegments = parsedUrl.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const brand =
    pathSegments.length >= 2
      ? decodeURIComponent(pathSegments[1]).replace(/_/g, ' ')
      : params.brand || 'Unknown';
  const rawName =
    pathSegments.length >= 3
      ? decodeURIComponent(pathSegments[2])
      : params.name || 'Unknown';
  const name = rawName.replace(/_/g, ' ');

  const extracted = extractPerfumeDetails($);

  return { name, brand, url: targetUrl, ...extracted };
}
