import { app } from './app';
import { refreshRates } from './domain/exchange-rates';
import { Env } from './env';

export default {
  fetch: app.fetch,

  /** Every day: new exchange rates, and visitors who have been away too long are forgotten. */
  async scheduled(_controller, env) {
    const now = Date.now();
    const results = await Promise.allSettled([
      refreshRates(env.DB),
      env.DB.batch([
        env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now),
        // Everything they saved goes with the workspace.
        env.DB.prepare('DELETE FROM workspaces WHERE expires_at <= ?').bind(now),
      ]),
    ]);
    for (const result of results) {
      if (result.status === 'rejected') console.error('Daily task failed', result.reason);
    }
  },
} satisfies ExportedHandler<Env>;
