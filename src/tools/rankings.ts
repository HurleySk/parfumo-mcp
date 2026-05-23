import * as cheerio from 'cheerio';
import type { BrowserManager } from '../browser.js';
import type { RankedFragrance, RankingFilters } from '../types.js';
import { extractSearchResults } from '../extractor.js';

const BASE_URL = 'https://www.parfumo.com';
const ITEMS_PER_PAGE = 20;

const GENDER_PARAMS: Record<string, string> = {
  mens: 'g_m',
  womens: 'g_f',
  unisex: 'g_u',
};

function buildSearchUrl(filters: RankingFilters): string {
  const params = new URLSearchParams();
  params.set('in', '1');

  const genderParam = GENDER_PARAMS[filters.gender];
  if (genderParam) params.set(genderParam, '1');

  if (filters.production === 'in-production') params.set('s_0', '1');
  else if (filters.production === 'discontinued') params.set('s_1', '1');

  if (filters.edition === 'regular') params.set('e_0', '1');
  else if (filters.edition === 'limited') params.set('e_1', '1');
  else if (filters.edition === 'collectors') params.set('e_2', '1');

  params.set('o', 'nr_desc');

  const page = filters.page ?? 1;
  if (page > 1) params.set('current_page', page.toString());

  return `${BASE_URL}/s_perfumes_x.php?${params.toString()}`;
}

export async function getRankings(
  browser: BrowserManager,
  filters: RankingFilters,
): Promise<RankedFragrance[]> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const url = buildSearchUrl(filters);

  const html = await browser.getPageContent(url);
  const $ = cheerio.load(html);
  // limit is a post-extraction filter; rank reflects true Parfumo page position
  const searchResults = extractSearchResults($, limit);
  const baseRank = (page - 1) * ITEMS_PER_PAGE;

  return searchResults.map((r, i) => ({
    rank: baseRank + i + 1,
    name: r.name,
    brand: r.brand,
    url: r.url.startsWith('http') ? r.url : `${BASE_URL}${r.url}`,
  }));
}
