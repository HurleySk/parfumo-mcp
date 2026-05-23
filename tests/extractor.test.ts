import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  extractSearchResults,
  extractPerfumeDetails,
  extractSimilarFragrances,
  extractProductionStatus,
} from '../src/extractor.js';
import * as cheerio from 'cheerio';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadFixture(name: string): cheerio.CheerioAPI {
  const html = readFileSync(join(__dirname, 'fixtures', name), 'utf-8');
  return cheerio.load(html);
}

describe('extractSearchResults', () => {
  it('should extract fragrances from search grid', () => {
    const $ = loadFixture('search-page.html');
    const results = extractSearchResults($);
    expect(results.length).toBe(3);
    expect(results[0]).toEqual({
      name: 'Aventus',
      brand: 'Creed',
      url: '/Perfumes/Creed/Aventus',
    });
  });

  it('should handle missing brand gracefully', () => {
    const $ = loadFixture('search-page.html');
    const results = extractSearchResults($);
    const noBrand = results.find(r => r.name === 'Bleu de Chanel');
    expect(noBrand).toBeDefined();
    expect(noBrand!.brand).toBe('');
  });
});

describe('extractPerfumeDetails', () => {
  it('should extract ratings from structured data', () => {
    const $ = loadFixture('detail-page.html');
    const details = extractPerfumeDetails($);
    expect(details.rating).toBe(8.6);
    expect(details.votes).toBe(3052);
  });

  it('should extract sub-ratings from data-type containers', () => {
    const $ = loadFixture('detail-page.html');
    const details = extractPerfumeDetails($);
    expect(details.ratings?.longevity).toBe(7.8);
    expect(details.ratings?.sillage).toBe(6.5);
    expect(details.ratings?.bottle).toBe(8.2);
    expect(details.ratings?.priceValue).toBe(5.4);
  });

  it('should extract notes by category', () => {
    const $ = loadFixture('detail-page.html');
    const details = extractPerfumeDetails($);
    expect(details.notes?.top).toEqual(['Bergamot', 'Pineapple']);
    expect(details.notes?.middle).toEqual(['Birch', 'Rose']);
    expect(details.notes?.base).toEqual(['Musk', 'Vanilla']);
  });

  it('should extract accords', () => {
    const $ = loadFixture('detail-page.html');
    const details = extractPerfumeDetails($);
    expect(details.accords).toEqual(['Woody', 'Fresh', 'Fruity']);
  });

  it('should extract image URL', () => {
    const $ = loadFixture('detail-page.html');
    const details = extractPerfumeDetails($);
    expect(details.imageUrl).toBe('https://media.parfumo.com/perfumes/creed-aventus.jpg');
  });
});

describe('extractSimilarFragrances', () => {
  it('should extract similar fragrances with similarity scores', () => {
    const $ = loadFixture('detail-page.html');
    const similar = extractSimilarFragrances($);
    expect(similar.length).toBe(2);
    expect(similar[0]).toEqual({
      name: 'Sauvage',
      brand: 'Dior',
      similarity: 72,
    });
    expect(similar[1]).toEqual({
      name: 'Explorer',
      brand: 'Montblanc',
      similarity: 65,
    });
  });
});

describe('extractProductionStatus', () => {
  it('should detect in-production status', () => {
    const $ = loadFixture('detail-page.html');
    expect(extractProductionStatus($)).toBe('in-production');
  });

  it('should detect discontinued status', () => {
    const $ = cheerio.load('<div class="p_details_desc">The production was apparently discontinued.</div>');
    expect(extractProductionStatus($)).toBe('discontinued');
  });

  it('should return unknown when no status text found', () => {
    const $ = cheerio.load('<div class="p_details_desc">A nice fragrance.</div>');
    expect(extractProductionStatus($)).toBe('unknown');
  });
});
