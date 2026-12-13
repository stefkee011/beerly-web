export interface Beer {
  id: number;
  name: string;
  brewery: string;
  style: string;
  country: string;
  abvPercentage: number;
  imageUrl: string;
}

export interface Review {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  username: string;
}

export interface RankingEntry {
  username: string;
  uniqueBeerCount: number;
}

export interface Brewery {
  id: number;
  name: string;
  country: string;
  verified: boolean;
}

export interface BeerStyle {
  id: number;
  name: string;
  family: string | null;
  verified: boolean;
}