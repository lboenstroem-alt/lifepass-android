/**
 * What the Plan & usage page shows, decided without React: the rules of iOS
 * `CreditsDetailView` (Views/Profile/CreditDetailView.swift), the member's
 * caps and usage dashboard ("This period"), mirroring the web customer
 * dashboard. v1 has no credit wallet: this is where "top-up" lives now.
 *
 * Everything is read from the app store (`GET /profile`'s `usage` block and
 * `GET /subscriptions`); the page asks the server nothing of its own, except
 * the public catalogue for a member on a new package (the explainer's
 * sentences name the package as the website does). A missing usage block
 * (null on the profile) degrades this page only.
 *
 * A MEMBER ON A NEW PACKAGE (`usage.plan`: LifePass 6, Daily, Black). On
 * Daily and Black `usage.network.cap` is not a limit (a computed number that
 * moves day by day), so their page never prints it, never "N left", never
 * "At limit": today's visit and this period's visits instead, in the
 * website dashboard's words. LifePass 6's six are a real limit: its lane
 * reads "Visits", swims included.
 */
import { capitalizedWords } from '../../../api/billing';
import type { Usage, UsageLane, UsagePlan } from '../../../api/profile';
import { isSubscriptionActive, isSubscriptionPastDue, planDisplayName, type Subscription } from '../../../api/subscriptions';
import { formatDatePattern } from '../../../i18n/format';
import { iskPrefix, type Lang } from '../../../i18n';
import { lagoonRule, packageSentence, type MembershipPlan } from '../../plans';

/**
 * "1 Jun 2026" / "1 jún. 2026": iOS pins the pattern "d MMM yyyy" (is_IS or
 * en_GB month words, in the account language), the web's day, short month,
 * year; a pinned pattern puts no dot after the Icelandic day. Read on the
 * Reykjavik calendar (UTC all year), as every server date in the app is.
 */
export function usageDate(date: Date, lang: Lang): string {
  return formatDatePattern(date, 'd MMM yyyy', lang === 'is' ? 'is' : 'en');
}

/** The warning at the top: a live booking block, else active strikes, else none. */
export type UsageBanner =
  | { readonly kind: 'block'; readonly until: Date }
  | { readonly kind: 'strikes'; readonly active: number; readonly threshold: number }
  | null;

/**
 * Only a block whose `until` is still in the future is real: an elapsed block
 * lifts automatically server-side, so a past date is a stale value that must
 * never read as an active ban.
 */
export function usageBanner(usage: Usage | null, now: Date = new Date()): UsageBanner {
  const until = usage?.block.until;
  if (until && until.getTime() > now.getTime()) return { kind: 'block', until };
  const strikes = usage?.strikes;
  if (strikes && strikes.active >= 1) return { kind: 'strikes', active: strikes.active, threshold: strikes.threshold };
  return null;
}

/** "Plan": the subscription's display name while it is live, else the capitalised tier, else a dash. */
export function usagePlanName(subscription: Subscription | null, usage: Usage | null): string {
  if (subscription && isSubscriptionActive(subscription)) {
    const name = planDisplayName(subscription);
    if (name) return name;
  }
  if (usage?.tier !== null && usage?.tier !== undefined) return capitalizedWords(usage.tier);
  return '—';
}

/**
 * The one top-up prompt, in the web's priority: out of gym and studio visits
 * with a gym price, else out of pool visits with a pool price, else none.
 * Never on Daily or Black: they have no monthly visits to run out of.
 */
export function topUpPrompt(usage: Usage): { readonly key: string; readonly price: string } | null {
  if (usage.plan && !usage.plan.monthlyVisits) return null;
  const { network, pools } = usage;
  const { gym, pool } = usage.topup.prices;
  if (network && network.used >= network.cap && gym !== null) return { key: 'usage.topup.gym', price: iskPrefix(gym) };
  if (pools && pools.used >= pools.cap && pool !== null) return { key: 'usage.topup.pool', price: iskPrefix(pool) };
  return null;
}

/** A lane's bar and its words: what is left, whether it is at the limit, how full the bar is. */
export interface LaneMeter {
  readonly remaining: number;
  readonly atLimit: boolean;
  /** 0 to 1; 0 for a zero cap. */
  readonly fraction: number;
}

export function laneMeter(used: number, cap: number): LaneMeter {
  return {
    remaining: Math.max(0, cap - used),
    atLimit: used >= cap,
    fraction: cap > 0 ? Math.min(1, used / cap) : 0,
  };
}

export function meterOf(lane: UsageLane): LaneMeter {
  return laneMeter(lane.used, lane.cap);
}

/**
 * What stands in for the plan when there is no tier and no pass. A past-due
 * membership also reads tier null on `/profile` (access is suspended during
 * dunning): that member still HAS a plan, so they see the payment issue, not
 * the misleading "not on a plan yet".
 */
export function usageEmptyState(
  usage: Usage | null,
  passCount: number,
  subscription: Subscription | null,
): 'pastDue' | 'noPlan' | null {
  if ((usage?.tier ?? null) !== null || passCount > 0) return null;
  return isSubscriptionPastDue(subscription) ? 'pastDue' : 'noPlan';
}

/**
 * What "This period" shows for a member on a new package:
 *   monthly  LifePass 6: the lanes as on any plan, the visits lane named
 *            "Visits" (swims count inside the 6);
 *   daily    Daily, Black: two plain facts in the visits lane's place, today's
 *            visit (available or used, it resets at midnight) and this
 *            period's visits (one a day), then the open bookings.
 */
export type PackagePeriod =
  | { readonly kind: 'monthly' }
  | {
      readonly kind: 'daily';
      readonly todayUsed: boolean;
      readonly visitsThisPeriod: number;
      readonly visitsPerDay: number;
    };

export function packagePeriod(plan: UsagePlan): PackagePeriod {
  if (plan.monthlyVisits) return { kind: 'monthly' };
  return {
    kind: 'daily',
    todayUsed: plan.visitsToday >= plan.visitsPerDay,
    visitsThisPeriod: plan.visitsThisPeriod.used,
    visitsPerDay: plan.visitsPerDay,
  };
}

/**
 * "How visits work" for a member on a new package: the website's sentence
 * for their package in place of the monthly allowance, the top-up line only
 * where there is a monthly number to run out of (LifePass 6), and their
 * package's lagoon rule in place of the premium surcharge. The package's
 * catalogue entry names it; without the catalogue those two lines are left
 * out rather than guessed.
 */
export interface PackageExplainer {
  readonly allowance: string | null;
  readonly topup: boolean;
  readonly premium: string | null;
}

export function packageExplainer(plan: UsagePlan, catalogPlan: MembershipPlan | null, lang: Lang): PackageExplainer {
  const lagoon = catalogPlan ? lagoonRule([catalogPlan], lang) : '';
  return {
    allowance: catalogPlan ? packageSentence(catalogPlan, lang) : null,
    topup: plan.monthlyVisits !== null,
    premium: lagoon === '' ? null : lagoon,
  };
}
