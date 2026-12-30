import { CouponRule } from '../domain/pricing';
import { couponsView } from './views';

export function findCoupon(
  db: D1Database,
  workspace: string,
  code: string,
): Promise<CouponRule | null> {
  return db
    .prepare(`SELECT * FROM ${couponsView('?1')} WHERE code = ?2`)
    .bind(workspace, code)
    .first<CouponRule>();
}
