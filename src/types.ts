export interface SearchResult {
  name: string;
  brand: string;
  url: string;
  year?: number;
  rating?: number;
  imageUrl?: string;
}

export interface RankedFragrance {
  rank: number;
  name: string;
  brand: string;
  url: string;
  year?: number;
}

export interface PerfumeDetails {
  name: string;
  brand: string;
  url: string;
  year?: number;
  concentration?: string;
  gender?: string;
  description?: string;
  rating?: number;
  votes?: number;
  ratings?: {
    scent?: number;
    longevity?: number;
    sillage?: number;
    bottle?: number;
    priceValue?: number;
  };
  notes?: {
    top?: string[];
    middle?: string[];
    base?: string[];
  };
  accords?: string[];
  perfumer?: string;
  productionStatus?: 'in-production' | 'discontinued' | 'unknown';
  similarFragrances?: SimilarFragrance[];
  imageUrl?: string;
}

export interface SimilarFragrance {
  name: string;
  brand?: string;
  url?: string;
  similarity: number;
}

export interface RankingFilters {
  gender: 'mens' | 'womens' | 'unisex';
  page?: number;
  limit?: number;
  production?: 'in-production' | 'discontinued' | 'all';
  edition?: 'regular' | 'limited' | 'collectors' | 'all';
}
