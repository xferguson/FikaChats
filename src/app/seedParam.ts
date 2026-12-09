import { twistFromValue, type Twists } from '../engine/branches/branches';

/**
 * Optional `?seed=XXXX` URL parameter: replays a specific round (shared seeds, e2e tests).
 * Pure: takes the query string, returns the seed or undefined. Only a short alphanumeric seed is
 * accepted so arbitrary input never reaches the RNG.
 */
const SEED_PATTERN = /^[A-Za-z0-9]{1,16}$/;

export const seedFromSearch = (search: string): string | undefined => {
  const value = new URLSearchParams(search).get('seed');
  return value !== null && SEED_PATTERN.test(value) ? value : undefined;
};

/** Optional `?twists=off|<branch id>` (e2e determinism); unknown values count as not set. */
export const twistsFromSearch = (search: string): Twists | undefined =>
  twistFromValue(new URLSearchParams(search).get('twists'));
