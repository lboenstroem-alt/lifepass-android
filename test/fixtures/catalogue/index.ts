/**
 * The real answers of `GET /api/v1/catalog/plans` on 22 Dec 2026 18:35 UTC,
 * the day after the new packages went on sale, for any test that needs the
 * catalogue (the plans screen, Plan & usage, the account lines). The `data`
 * of the `{ ok, data }` envelope, as the app's decoder reads it.
 *
 * - PRODUCTION: `tiers: []`; LifePass 6, Daily (popular) and Black (slug
 *   `all-access`), Black's guest pass on (1 a week), `trialAvailable` on all
 *   nine options. English and Icelandic requests answer the same body.
 * - STAGING: the legacy tiers (Base, Plus, Max) AND the new plans, the third
 *   named "All Access" (staging data was never renamed), the guest pass off,
 *   `trialAvailable` on month to month only.
 */
import productionAnswer from './production-2026-12-22.json';
import stagingAnswer from './staging-2026-12-22.json';

export const PRODUCTION_CATALOGUE_JSON: Record<string, unknown> = productionAnswer.data;
export const STAGING_CATALOGUE_JSON: Record<string, unknown> = stagingAnswer.data;
