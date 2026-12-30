// The production build with its API, the way visitors get them, on a new database.
import { startApi } from '../../tools/api.mjs';

await startApi({
  port: Number(process.env.PORT ?? 4300),
  folder: '.wrangler/e2e',
  fresh: true,
});
