import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import type { SearchResult, PerfumeDetails, SimilarFragrance } from './types.js';

/**
 * Extract search/ranking results from a Parfumo grid page.
 */
export function extractSearchResults(
  $: cheerio.CheerioAPI,
  limit?: number,
): SearchResult[] {
  const results: SearchResult[] = [];

  // Try selectors in order of specificity
  const selectors = [
    '.pgrid .col',
    '.pgrid-small .col',
    '.col:has(.name a[href*="/Perfumes/"])',
    '.name:has(a[href*="/Perfumes/"])',
  ];

  let items: cheerio.Cheerio<AnyNode> | null = null;

  for (const sel of selectors) {
    try {
      const found = $(sel);
      if (found.length > 0) {
        items = found;
        break;
      }
    } catch {
      // selector may not be supported in all cheerio versions; skip
    }
  }

  if (!items || items.length === 0) return results;

  items.each((_i, el) => {
    if (limit !== undefined && results.length >= limit) return false;

    const container = $(el);

    // Find the fragrance link
    let link = container.find('.name > a[href*="/Perfumes/"]').first();
    if (!link.length) {
      link = container.find('a[href*="/Perfumes/"]').first();
    }

    const url = link.attr('href');
    const name = link.text().trim();

    if (!url || !name) return;

    const brandLink = container.find('.brand a').first();
    const brand = brandLink.text().trim();

    results.push({ name, brand, url });
  });

  return results;
}

/**
 * Extract detailed perfume data from a Parfumo detail page.
 * Returns everything except name, brand, and url (caller fills those in).
 */
export function extractPerfumeDetails(
  $: cheerio.CheerioAPI,
): Omit<PerfumeDetails, 'name' | 'brand' | 'url'> {
  // --- Main rating ---
  let rating: number | undefined;
  let votes: number | undefined;

  // There may be multiple AggregateRating blocks; pick the one with most votes
  $('[itemtype="https://schema.org/AggregateRating"]').each((_i, el) => {
    const ratingText = $(el).find('[itemprop="ratingValue"]').first().text().trim();
    const countText = $(el).find('[itemprop="ratingCount"]').first().text().trim();

    const parsedRating = parseFloat(ratingText);
    const parsedVotes = parseInt(countText.replace(/\D/g, ''), 10);

    if (!isNaN(parsedRating) && !isNaN(parsedVotes)) {
      if (votes === undefined || parsedVotes > votes) {
        rating = parsedRating;
        votes = parsedVotes;
      }
    }
  });

  // --- Sub-ratings ---
  const subRatings: PerfumeDetails['ratings'] = {};

  const subRatingMap: Record<string, keyof NonNullable<PerfumeDetails['ratings']>> = {
    durability: 'longevity',
    sillage: 'sillage',
    bottle: 'bottle',
    pricing: 'priceValue',
  };

  for (const [dataType, key] of Object.entries(subRatingMap)) {
    const container = $(`[data-type="${dataType}"]`).first();
    if (container.length) {
      const val = parseFloat(container.find('.text-lg.bold').first().text().trim());
      if (!isNaN(val)) {
        subRatings[key] = val;
      }
    }
  }

  const hasSubRatings = Object.keys(subRatings).length > 0;

  // --- Notes ---
  const top: string[] = [];
  const middle: string[] = [];
  const base: string[] = [];

  $('.notes_list .clickable_note_img').each((_i, el) => {
    const nt = $(el).attr('data-nt');
    const noteName = $(el).text().trim();
    if (!noteName) return;

    if (nt === 't') {
      top.push(noteName);
    } else if (nt === 'm' || nt === 'h') {
      middle.push(noteName);
    } else if (nt === 'b') {
      base.push(noteName);
    } else if (nt === 'n') {
      // Prominence-based: determine category from font size classes
      const parent = $(el).parent();
      if (parent.hasClass('notefont_1') || $(el).hasClass('notefont_1')) {
        top.push(noteName);
      } else if (parent.hasClass('notefont_3') || $(el).hasClass('notefont_3')) {
        base.push(noteName);
      } else {
        // Default to middle for notefont_2 or unclassified
        middle.push(noteName);
      }
    }
  });

  const hasNotes = top.length > 0 || middle.length > 0 || base.length > 0;

  // --- Accords ---
  const accords: string[] = [];
  $('.s-circle-container .text-xs').each((_i, el) => {
    const text = $(el).text().trim();
    // Skip entries that look like percentages (e.g. "72%")
    if (text && !text.includes('%')) {
      accords.push(text);
    }
  });

  // --- Production status ---
  const productionStatus = extractProductionStatus($);

  // --- Similar fragrances ---
  const similarFragrances = extractSimilarFragrances($);

  // --- Perfumer ---
  let perfumer: string | undefined;
  const creatorEl = $('[itemprop="creator"]').first();
  if (creatorEl.length) {
    perfumer = creatorEl.text().trim() || undefined;
  }
  if (!perfumer) {
    const bodyText = $('body').text();
    const perfumerMatch = bodyText.match(/Perfumer:\s*([^,\n]+)/);
    if (perfumerMatch) {
      perfumer = perfumerMatch[1].trim() || undefined;
    }
  }

  // --- Description ---
  let description: string | undefined;
  const descEl = $('.p_details_desc').first();
  if (descEl.length) {
    description = descEl.text().trim() || undefined;
  }
  if (!description) {
    const descEl2 = $('[itemprop="description"]').first();
    if (descEl2.length) {
      description = descEl2.text().trim() || undefined;
    }
  }

  // --- Gender ---
  let gender: string | undefined;
  if (description) {
    const genderMatch = description.match(/fragrance for (men and women|women and men|men|women|unisex)/i);
    if (genderMatch) {
      const raw = genderMatch[1].toLowerCase();
      if (raw === 'men') gender = 'mens';
      else if (raw === 'women') gender = 'womens';
      else gender = 'unisex';
    }
  }

  // --- Image URL ---
  let imageUrl: string | undefined;
  const imgEl = $('img[src*="media.parfumo.com/perfumes"]').first();
  if (imgEl.length) {
    imageUrl = imgEl.attr('src');
  }

  return {
    ...(rating !== undefined && { rating }),
    ...(votes !== undefined && { votes }),
    ...(hasSubRatings && { ratings: subRatings }),
    ...(hasNotes && { notes: { top, middle, base } }),
    ...(accords.length > 0 && { accords }),
    productionStatus,
    ...(similarFragrances.length > 0 && { similarFragrances }),
    ...(perfumer && { perfumer }),
    ...(description && { description }),
    ...(gender && { gender }),
    ...(imageUrl && { imageUrl }),
  };
}

/**
 * Extract similar fragrances from a detail page.
 * The img alt attribute follows the pattern "Name by Brand".
 */
export function extractSimilarFragrances(
  $: cheerio.CheerioAPI,
  limit?: number,
): SimilarFragrance[] {
  const results: SimilarFragrance[] = [];

  $('.sim_item').each((_i, el) => {
    if (limit !== undefined && results.length >= limit) return false;

    const container = $(el);
    const alt = container.find('img').first().attr('alt') ?? '';
    const similarityText = container.find('.fill[data-percentage]').first().attr('data-percentage');

    const similarity = similarityText !== undefined ? parseInt(similarityText, 10) : NaN;
    if (isNaN(similarity)) return;

    // Parse "Name by Brand"
    const byIndex = alt.lastIndexOf(' by ');
    let name: string;
    let brand: string | undefined;

    if (byIndex !== -1) {
      name = alt.slice(0, byIndex).trim();
      brand = alt.slice(byIndex + 4).trim() || undefined;
    } else {
      name = alt.trim();
    }

    if (!name) return;

    results.push({
      name,
      ...(brand && { brand }),
      similarity,
    });
  });

  return results;
}

/**
 * Determine production status from page text.
 */
export function extractProductionStatus(
  $: cheerio.CheerioAPI,
): 'in-production' | 'discontinued' | 'unknown' {
  // Check focused containers first, then fall back to full body
  const candidates = [
    $('.p_details_desc').first().text(),
    $('[itemprop="description"]').first().text(),
    $('body').text(),
  ];

  for (const text of candidates) {
    if (!text) continue;
    if (/still in production/i.test(text)) return 'in-production';
    if (/production was.*discontinued/i.test(text)) return 'discontinued';
  }

  return 'unknown';
}
