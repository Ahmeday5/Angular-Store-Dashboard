import { Page } from '@playwright/test';

/** Public on purpose: see `server/src/domain/demo-staff.ts`. */
export const STAFF = { username: 'staff', password: 'demo-staff' };

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle cx="4" cy="4" r="4"/></svg>';

/** The photos are the only thing the pages load from another host. */
export async function mockPhotos(page: Page): Promise<void> {
  await page.route('https://cdn.dummyjson.com/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: PICTURE }),
  );
}
