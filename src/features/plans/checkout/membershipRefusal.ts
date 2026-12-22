/* eslint lifepass/no-literal-copy: "error" */
/**
 * What a refused MEMBERSHIP checkout says (the new packages' refusals, since
 * API 0.64.0), in the website's words (plans-copy.ts `newPackages.errors` and
 * the checkout errors), ahead of the general refusal table.
 *
 * WHY IT RUNS FIRST. The general table words `product_not_on_sale` as a PASS
 * ("This pass isn't on sale right now"), and shows a plain fallback for the
 * codes it does not know: a member buying Daily who is 17, or whose package
 * the server could not price, would read nothing true. So a membership's
 * refusal is answered here first; a pass, and anything not listed here,
 * keeps the table's words.
 *
 *   403 membership_requires_adult        "only someone aged 18 or over": never
 *                                        eID (only kennitala_verification_required
 *                                        asks for that), never retried
 *   404 product_not_on_sale              by `reason`: plan_closed, paused, or
 *                                        not yet on sale; the catalogue is read again
 *   400 immediate_start_request_required the sheet stays, with "Tick the box"
 *   409 kling_price_mismatch             can't be bought now, nothing charged
 *   503 package_launch_unavailable       couldn't check, nothing charged, try again
 *   409 subscription_already_exists_for_profile
 *                                        no reason: write to us (Manage membership);
 *                                        company_free_month: when it ends;
 *                                        payment_being_checked: as soon as we know
 *
 * The two that only the new packages' checkout raises (the start-today
 * request, and a membership already held: Base, Plus and Max keep their
 * own sentence while they are sold) are read for a new package only, as
 * iOS 3.4.0 reads them (`NewPackageRefusal`).
 *
 * The code refusals (`promotion_code_*`) are answered under the code box
 * (./discountCode.ts), like every code refusal.
 */
import { ProblemError, type RefusalCta } from '../../../api';
import { MerchantInfo } from '../../../config/merchantInfo';
import { translate, type Lang } from '../../../i18n';
import { formatDateTemplate } from '../../../i18n/format';

/** What the screen does with a membership's refusal. */
export type MembershipRefusal =
  /** The payment alert, its next step, and whether the catalogue is read again. */
  | { readonly kind: 'alert'; readonly message: string; readonly cta: RefusalCta | null; readonly reloadCatalogue: boolean }
  /** The "start today" box was not ticked: the sheet stays open and says so. */
  | { readonly kind: 'startToday' };

const alert = (message: string, cta: RefusalCta | null = null, reloadCatalogue = false): MembershipRefusal => ({
  kind: 'alert',
  message,
  cta,
  reloadCatalogue,
});

/**
 * The answer to a refused membership checkout, in `lang`, or null when the
 * general refusal table (and the code box) answers it as before.
 * `newPackage`: the plan bought is one of the catalogue's new packages.
 */
export function membershipRefusal(error: unknown, lang: Lang, newPackage: boolean): MembershipRefusal | null {
  if (!(error instanceof ProblemError)) return null;
  const t = (key: string, params?: Record<string, string | number>) => translate(key, lang, params);
  const reason = error.details.reason;

  if (error.isProblem('membership_requires_adult')) return alert(t('plans.np.err.adult'));
  if (newPackage && error.isProblem('immediate_start_request_required')) return { kind: 'startToday' };
  if (error.isProblem('kling_price_mismatch')) return alert(t('plans.np.err.kling_price'));
  if (error.isProblem('package_launch_unavailable')) return alert(t('plans.np.err.launch_unavailable'));

  if (error.isProblem('product_not_on_sale')) {
    // The cards were drawn from a catalogue up to five minutes old: read it
    // again so a package that went off sale leaves the screen.
    if (reason === 'plan_closed') return alert(t('plans.np.err.plan_closed'), null, true);
    if (reason === 'paused') return alert(t('plans.np.err.paused'), null, true);
    return alert(t('plans.np.err.not_yet_on_sale'), null, true);
  }

  if (newPackage && error.isProblem('subscription_already_exists_for_profile')) {
    if (reason === 'company_free_month' && error.details.endsAt) {
      return alert(t('plans.np.err.free_month', { date: formatDateTemplate(error.details.endsAt, 'dMMMy', lang) }));
    }
    if (reason === 'payment_being_checked') return alert(t('plans.np.err.payment_checked'));
    return alert(t('plans.np.err.has_membership', { address: MerchantInfo.membershipChangesEmail }), 'manageMembership');
  }

  return null;
}
