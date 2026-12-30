import { z } from 'zod';

/** Free and without a key, in return for a link to the source wherever the rates are shown. */
const SOURCE = 'https://open.er-api.com/v6/latest/USD';
const CURRENCIES = ['EGP', 'SAR', 'AED', 'EUR'] as const;

const response = z.object({
  result: z.literal('success'),
  rates: z.object(
    Object.fromEntries(CURRENCIES.map((currency) => [currency, z.number().positive()])),
  ),
});

/** On any failure the last known rates stay. */
export async function refreshRates(db: D1Database): Promise<void> {
  const answer = await fetch(SOURCE);
  if (!answer.ok) throw new Error(`The exchange rate service answered ${answer.status}`);
  const { rates } = response.parse(await answer.json());
  await db.batch(
    CURRENCIES.map((currency) =>
      db
        .prepare('UPDATE exchange_rates SET rate = ?, updated_at = ? WHERE currency = ?')
        .bind(rates[currency], Date.now(), currency),
    ),
  );
}
