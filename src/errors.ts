const keys: Record<string, string> = {
  too_short: 'addBeer.err.length',
  too_long: 'addBeer.err.length',
  bad_characters: 'addBeer.err.format',
  repeated_characters: 'addBeer.err.format',
  not_allowed: 'addBeer.err.notAllowed',
  rate_limited: 'addBeer.err.limit',
  already_exists: 'addBeer.err.exists',
  beer_exists: 'addBeer.err.exists',
  brewery_invalid: 'addBeer.err.gone',
  style_invalid: 'addBeer.err.gone',
  image_missing: 'addBeer.err.image',
  country_required: 'addBeer.err.country',
  unauthorized: 'common.sessionExpired',
  network: 'common.serverError',
};

export function errorKey(code?: string): string {
  return (code && keys[code]) || 'common.somethingWrong';
}