import { API_URL } from './config';
import type { BeerStyle, Brewery } from './types';

export type CreateResult<T> =
  | { kind: 'created'; item: T }
  | { kind: 'existing'; item: T }
  | { kind: 'similar'; suggestions: T[] }
  | { kind: 'error'; code: string };

export async function searchBreweries(search: string, country?: string): Promise<Brewery[]> {
  const params = new URLSearchParams({ limit: '8' });
  if (search) params.set('search', search);
  if (country) params.set('country', country);

  const res = await fetch(`${API_URL}/api/breweries?${params}`);
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export async function searchStyles(search: string): Promise<BeerStyle[]> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);

  const res = await fetch(`${API_URL}/api/beerstyles?${params}`);
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

async function postNew<T>(
  path: string,
  token: string,
  body: object,
  key: 'brewery' | 'style',
): Promise<CreateResult<T>> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);

    if (res.status === 201) return { kind: 'created', item: data[key] };
    if (res.status === 200) return { kind: 'existing', item: data[key] };
    if (res.status === 409 && data?.code === 'similar_exists') {
      return { kind: 'similar', suggestions: data.suggestions };
    }
    if (res.status === 401) return { kind: 'error', code: 'unauthorized' };

    return { kind: 'error', code: data?.code ?? 'unknown' };
  } catch {
    return { kind: 'error', code: 'network' };
  }
}

export const createBrewery = (token: string, name: string, country: string, confirmNew: boolean) =>
  postNew<Brewery>('/api/breweries', token, { name, country, confirmNew }, 'brewery');

export const createStyle = (token: string, name: string, confirmNew: boolean) =>
  postNew<BeerStyle>('/api/beerstyles', token, { name, confirmNew }, 'style');