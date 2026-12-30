import { HttpError } from '../http/errors';

/**
 * The free Workers plan allows about 10 ms of processing per request, which is too little for the
 * usual number of rounds. The secret pepper makes up for it: without it, a stolen hash cannot be
 * guessed at any speed. The number is stored with each hash, so it can be raised later.
 */
const ITERATIONS = 20_000;

export async function hashPassword(password: string, pepper: string | undefined): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS, pepper);
  return [ITERATIONS, encode(salt), encode(hash)].join('$');
}

/** Without a stored hash it does the same work, so timing does not tell which emails exist. */
export async function verifyPassword(
  password: string,
  stored: string | null,
  pepper: string | undefined,
): Promise<boolean> {
  const [iterations, salt, hash] = stored?.split('$') ?? [
    ITERATIONS,
    encode(new Uint8Array(16)),
    encode(new Uint8Array(32)),
  ];
  const actual = await derive(password, decode(String(salt)), Number(iterations), pepper);
  const matches = crypto.subtle.timingSafeEqual(actual, decode(String(hash)));
  return matches && stored !== null;
}

async function derive(
  password: string,
  salt: Uint8Array,
  iterations: number,
  pepper: string | undefined,
): Promise<Uint8Array> {
  if (!pepper) {
    console.error('PASSWORD_PEPPER is not set, so customer accounts are switched off.');
    throw new HttpError(503, 'accounts_unavailable');
  }
  const bytes = (value: string) => new TextEncoder().encode(value);
  const pepperKey = await crypto.subtle.importKey(
    'raw',
    bytes(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const peppered = await crypto.subtle.sign('HMAC', pepperKey, bytes(password));
  const key = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

function encode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function decode(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
