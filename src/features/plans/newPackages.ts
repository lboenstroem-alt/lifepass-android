/* eslint lifepass/no-literal-copy: "error" */
/**
 * The new packages in the app (LifePass 6, Daily, Black; sold since 21
 * December 2026): which memberships the Plans screen shows, what each card
 * says, and the questions page's sentences the app reuses. Pure, so every
 * rule is tested in both languages without rendering.
 *
 * THE OWNER'S DECISION (22 Dec 2026): "Whatever way we sell packages on the
 * app now we continue with just the new packages". So a card is the plan's
 * MONTH-TO-MONTH option and nothing else: 12 months and 2 years are bought on
 * the website only (checkout needs their attested disclosure, which an app
 * cannot show; docs/05 "Commitments"), and the app sells no free trial and
 * promotes no offer. The purchase itself is today's: eID first, the payment
 * sheet with the "start today" box (./checkout), Kling's page.
 *
 * WHICH LIST THE MEMBERSHIPS TAB DRAWS, from the catalogue (`GET
 * /catalog/plans`), on every answer:
 *   membershipPlans listed           the new cards only (legacy `tiers` ignored)
 *   only the legacy tiers listed     today's built-in Base, Plus and Max (before
 *                                    a launch, or after staff take the new
 *                                    packages off sale)
 *   neither                          no card, "No memberships are on sale..."
 *   no answer yet                    loading, never the built-in cards
 *   the read failed                  the reason and "Try again", never the
 *                                    built-in cards (Base, Plus and Max are
 *                                    closed: Continue could only be refused)
 *
 * THE CARD is the website's card (plan-card-v2.tsx `planCardRows`), built
 * from the plan's rules, never from its slug or a hard-coded name, price or
 * rule: the server's name as is ("Black" for `all-access`), its price, "per
 * month, cancel any month", then label and value rows. The rows that show
 * what Black adds to Daily are bold (owner, 21 Dec 2026). Never on a card: a
 * per-venue limit (owner rule), pools, the no-show fee, the trial, a code
 * line, a 12-month or 2-year price, an offer.
 *
 * THE QUESTIONS PAGE'S SENTENCES ("How LifePass works", the visits
 * explainer) are generated from the same rules the website's FAQ generates
 * them from (components/faq/faq-packages.ts `packageSentence`, `lagoonRule`),
 * so the app and the website say the same thing about every package.
 */
import { translate, translatePlural, type Lang } from '../../i18n';

import { monthToMonthOption, type MembershipPlan, type MembershipRules, type PlanCatalog } from './catalog';
import type { CatalogFailureKey } from './catalogStore';
import { SUBSCRIPTION_PLANS, type Plan } from './plans';

// ---------------------------------------------------------------------------
// Which memberships the tab shows

export type MembershipsTab =
  /** No answer yet this visit. */
  | { readonly kind: 'loading' }
  /** The read failed with nothing on screen: the reason, and "Try again". */
  | { readonly kind: 'failed'; readonly messageKey: CatalogFailureKey }
  /** The new packages, one card per plan's month-to-month option, in the server's order. */
  | { readonly kind: 'packages'; readonly plans: readonly Plan[] }
  /** Only the legacy tiers are on sale: today's built-in Base, Plus and Max. */
  | { readonly kind: 'legacy'; readonly plans: readonly Plan[] }
  /** Nothing to sell in the app. */
  | { readonly kind: 'none' };

/** The memberships tab for the catalogue on screen (see the file comment). */
export function membershipsTab(catalog: PlanCatalog | null, failure: CatalogFailureKey | null): MembershipsTab {
  if (!catalog) return failure ? { kind: 'failed', messageKey: failure } : { kind: 'loading' };
  if (catalog.membershipPlans.length > 0) {
    const plans = packageCards(catalog);
    return plans.length > 0 ? { kind: 'packages', plans } : { kind: 'none' };
  }
  if (catalog.tiers.length > 0) return { kind: 'legacy', plans: [...SUBSCRIPTION_PLANS] };
  return { kind: 'none' };
}

/** The cards on the memberships tab (empty while loading, failed or with nothing on sale). */
export function membershipCards(catalog: PlanCatalog | null): Plan[] {
  const tab = membershipsTab(catalog, null);
  return tab.kind === 'packages' || tab.kind === 'legacy' ? [...tab.plans] : [];
}

/**
 * One card per new package that has a month-to-month option, in the
 * server's order. Its id is that option's product slug (what checkout buys,
 * what analytics and the purchase check name); the plan's own slug, which
 * `usage.tier` says, rides in `package`.
 */
export function packageCards(catalog: PlanCatalog): Plan[] {
  return catalog.membershipPlans.flatMap((plan): Plan[] => {
    const option = monthToMonthOption(plan);
    if (!option) return [];
    return [
      {
        id: option.productSlug,
        name: plan.name,
        subtitleKey: null,
        features: [],
        isPopular: plan.popular,
        mode: 'subscription',
        package: { slug: plan.slug, rules: plan.rules, monthlyPriceIsk: option.monthlyPriceIsk },
      },
    ];
  });
}

// ---------------------------------------------------------------------------
// The card

/** One row of a new package's card: a label on the left, its value on the right. */
export interface PackageRow {
  readonly label: string;
  readonly value: string;
  /** What Black has that Daily does not: drawn bold (owner, 21 Dec 2026). */
  readonly strong: boolean;
}

/** The line under the price: what the card sells, month to month. */
export const UNDER_PRICE_KEY = 'plans.np.under_price';

/** The card's rows, in the website's order (plan-card-v2.tsx `planCardRows`, month to month). */
export function packageCardRows(rules: MembershipRules, lang: Lang): PackageRow[] {
  const t = (key: string, params?: Record<string, string | number>) => translate(key, lang, params);
  const row = (label: string, value: string, strong = false): PackageRow => ({ label, value, strong });
  const perMonth = (count: number) => t('plans.np.value.per_month', { count });
  const rows: PackageRow[] = [];
  if (rules.monthlyVisits !== null) {
    rows.push(row(t('plans.np.row.visits'), perMonth(rules.monthlyVisits)));
    rows.push(row(t('plans.np.row.per_day'), t('plans.np.value.per_day', { count: rules.visitsPerDay })));
  } else if (rules.priorityBooking) {
    // Black: everything in Daily, then only what Daily does not have.
    rows.push(row(t('plans.np.row.everything_in_daily'), t('plans.np.value.included')));
  } else {
    rows.push(row(t('plans.np.row.every_day'), t('plans.np.value.every_day')));
  }
  const boutique = rules.freeBoutiqueClasses;
  if (boutique && boutique.scope === 'total' && boutique.perMonth > 0) {
    rows.push(row(t('plans.np.row.boutique'), perMonth(boutique.perMonth), true));
  }
  if (rules.lagoons === 'member_price') {
    rows.push(row(t('plans.np.row.lagoons'), t('plans.np.value.member_prices'), true));
  }
  // 0 is the guest pass switched off: no row.
  if (rules.guestPassesPerWeek > 0) {
    rows.push(row(t('plans.np.row.guest'), t('plans.np.value.guest', { count: rules.guestPassesPerWeek }), true));
  }
  rows.push(
    rules.priorityBooking
      ? row(t('plans.np.row.priority_booking'), t('plans.np.value.open_bookings', { count: rules.openBookings }), true)
      : row(t('plans.np.row.open_bookings'), String(rules.openBookings)),
  );
  // The app sells month to month only.
  rows.push(row(t('plans.np.row.commitment'), t('plans.np.value.none')));
  return rows;
}

// ---------------------------------------------------------------------------
// The questions page's sentences (components/faq/faq-packages.ts)

type Named = Pick<MembershipPlan, 'name' | 'rules'>;

/** "A", "A and B", "A, B and C" / "A, B og C" (lib/plan-names.ts `joinPlanNames`). */
export function joinNames(names: readonly string[], lang: Lang): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${translate('plans.np.faq.and', lang)} ${names[names.length - 1]}`;
}

/**
 * One package in a sentence, the FAQ's "How do the monthly packages work?":
 * "Daily gives you one visit every day at any gym, studio or pool." The
 * pieces that follow the lead carry their own leading space or punctuation
 * ("; pools count in the 6", " (up to 4 ...)", ", plus ..."), as the iOS
 * strings do, so the two apps put them together the same way.
 */
export function packageSentence(plan: Named, lang: Lang): string {
  const t = (key: string, params?: Record<string, string | number>) => translate(key, lang, params);
  const { rules, name } = plan;
  // Free boutique classes are some of the plan's own visits: a clause of the
  // visits, never a "plus".
  const boutique = rules.freeBoutiqueClasses
    ? t('plans.np.faq.boutique', { count: rules.freeBoutiqueClasses.perMonth })
    : '';
  const extras: string[] = [];
  if (rules.guestPassesPerWeek > 0) {
    extras.push(
      rules.guestPassesPerWeek === 1
        ? t('plans.np.faq.guest_single')
        : t('plans.np.faq.guest_several', { count: rules.guestPassesPerWeek }),
    );
  }
  if (rules.lagoons === 'member_price') extras.push(t('plans.np.faq.lagoons_member'));
  const plus = extras.length > 0 ? t('plans.np.faq.plus', { extras: joinNames(extras, lang) }) : '';
  let lead: string;
  if (rules.monthlyVisits !== null) {
    lead = t('plans.np.faq.visits', { name, visits: rules.monthlyVisits, perDay: rules.visitsPerDay });
    if (rules.pools === 'included') lead += t('plans.np.faq.pools_count', { visits: rules.monthlyVisits });
  } else if (rules.visitsPerDay === 1) {
    lead = t('plans.np.faq.one_a_day', { name });
  } else {
    lead = t('plans.np.faq.per_day', { name, perDay: rules.visitsPerDay });
  }
  return `${lead}${boutique}${plus}.`;
}

/**
 * Who pays what at lagoons and premium venues on the packages named (the
 * FAQ's `lagoonRule`): "On LifePass 6, Daily and Black, lagoons and premium
 * venues are paid per visit and never use a visit. LifePass 6 and Daily pay
 * the venue's standard price; Black pays the member price." Empty when no
 * package has a lagoon rule this build knows.
 */
export function lagoonRule(plans: readonly Named[], lang: Lang): string {
  const oneTime = plans.filter((plan) => plan.rules.lagoons === 'one_time_price').map((plan) => plan.name);
  const member = plans.filter((plan) => plan.rules.lagoons === 'member_price').map((plan) => plan.name);
  const parts: string[] = [];
  if (oneTime.length > 0) {
    const key = oneTime.length === 1 ? 'plans.np.faq.lagoon_standard.single' : 'plans.np.faq.lagoon_standard.several';
    parts.push(translate(key, lang, { names: joinNames(oneTime, lang) }));
  }
  if (member.length > 0) {
    const key = member.length === 1 ? 'plans.np.faq.lagoon_member.single' : 'plans.np.faq.lagoon_member.several';
    parts.push(translate(key, lang, { names: joinNames(member, lang) }));
  }
  if (parts.length === 0) return '';
  const lead = translate('plans.np.faq.lagoon_lead', lang, { names: joinNames([...oneTime, ...member], lang) });
  return `${lead} ${parts.join('; ')}.`;
}

/**
 * "What are premium venues?" while the new packages are on sale: the FAQ's
 * answer, its lagoon rule for the packages listed (left out without them),
 * and the rule Base, Plus and Max members keep.
 */
export function premiumAnswer(plans: readonly Named[], lang: Lang): string {
  return [translate('plans.np.info.premium_lead', lang), lagoonRule(plans, lang), translate('plans.np.info.premium_tail', lang)]
    .filter((part) => part !== '')
    .join(' ');
}

/**
 * Which "How LifePass works" the sheet shows:
 *   packages  the new packages are listed: a sentence per package, the FAQ's
 *             answers, and the month-to-month footer;
 *   legacy    only Base, Plus and Max are: today's sheet, with its tier rows;
 *   unknown   no catalogue (not read yet, or failed) or nothing on sale: the
 *             answers that need no catalogue, true whatever is on sale.
 */
export type InfoSheetMode = 'packages' | 'legacy' | 'unknown';

export function infoSheetMode(catalog: PlanCatalog | null): InfoSheetMode {
  if (!catalog) return 'unknown';
  if (catalog.membershipPlans.length > 0) return 'packages';
  if (catalog.tiers.length > 0) return 'legacy';
  return 'unknown';
}

/** The catalogue's package for a member's `usage.tier`, or null. */
export function catalogPlanForTier(catalog: PlanCatalog | null, tier: string | null | undefined): MembershipPlan | null {
  if (!catalog || !tier) return null;
  return catalog.membershipPlans.find((plan) => plan.slug === tier) ?? null;
}

/** The packages a code is for, named the website's way ("LifePass 6, Daily and Black"). */
export function packageNames(catalog: PlanCatalog | null): string[] {
  return catalog ? catalog.membershipPlans.map((plan) => plan.name) : [];
}

/** "1 visit a day" / "2 heimsóknir á dag" (the dashboard's `planVisitsPerDay`). */
export function visitsADay(count: number, lang: Lang): string {
  return translatePlural('usage.np.per_day', count, lang);
}
