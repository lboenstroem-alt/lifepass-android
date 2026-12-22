/**
 * The live, priced catalogue (`GET /catalog/plans`): the SAME reader that
 * backs lifepass.is/plans. The Android port of iOS `PlanCatalog` (Models/
 * Plan.swift) and `PaymentService.fetchPlanCatalog`.
 *
 * WHY THIS EXISTS. The static plan list (./plans.ts) deliberately carries no
 * ISK figure, on the old reasoning that the hosted checkout page owns the
 * price. The result was a member choosing a subscription without ever being
 * shown what it costs. Prices now come from the server so the app and the
 * website cannot disagree: a price that differs between the two would be worse
 * than the app showing none at all.
 *
 * The static list keeps owning the COPY (names, feature lines, which card is
 * "popular") because that is editorial and translated; the catalogue owns the
 * NUMBERS. They are joined on the product slug.
 *
 * THE NEW PACKAGES (LifePass 6, Daily, Black; `membershipPlans`, since API
 * 0.64.0) are the exception: the catalogue owns them whole, name, order,
 * "popular" and rules, and the app draws a card for each one's
 * month-to-month option (./newPackages.ts). It never hard-codes a name, a
 * price or a rule for them.
 *
 * The route is public on the server (choosing a plan precedes having an
 * account); the app asks it like iOS does, as the signed-in member. Callers
 * treat a failure as "no prices available" and still render the cards: a
 * member who cannot see a price is worse off than before, but a member who
 * cannot see the PLANS is worse off still.
 */
import { apiGet } from '../../api';

export interface CatalogTier {
  readonly slug: string;
  readonly name: string;
  readonly priceIsk: number;
  /**
   * The product slug a subscribe button checks out. Null when no active
   * monthly product is bound: the price still renders, but there is nothing
   * to buy.
   */
  readonly productSlug: string | null;
  readonly networkCap: number;
  readonly poolCap: number;
  readonly dailyCap: number;
  readonly popular: boolean;
}

export interface CatalogPassSku {
  readonly slug: string;
  readonly name: string;
  readonly priceIsk: number;
  readonly visits: number;
  readonly validityDays: number;
}

/**
 * What a new package includes (`membershipPlans[].rules`, since API 0.64.0),
 * computed by the server: never the 9,999 it keeps for "no limit", never a
 * per-venue number. The enums stay plain strings, so a value this build does
 * not know (`lagoons: visit_and_surcharge`, `scope: per_studio`, `pools:
 * separate`) never fails the read.
 */
export interface MembershipRules {
  /** Visits a billing month; null: no monthly limit (Daily, Black). */
  readonly monthlyVisits: number | null;
  /** `included` (a swim counts inside the visits) or `separate`. */
  readonly pools: string;
  readonly visitsPerDay: number;
  /** Bookings the member may hold at once. */
  readonly openBookings: number;
  readonly priorityBooking: boolean;
  /** `one_time_price` | `member_price` | `visit_and_surcharge`. */
  readonly lagoons: string;
  /** Free boutique classes a month; `scope` `total` or `per_studio`. Null: none. */
  readonly freeBoutiqueClasses: { readonly perMonth: number; readonly scope: string } | null;
  /** 0 while the guest pass is switched off. */
  readonly guestPassesPerWeek: number;
  /** Null while the no-show fee is switched off. */
  readonly noShowFeeIsk: number | null;
}

/** One commitment length of a new package: its own product. */
export interface MembershipOption {
  /** What checkout buys (`plan-daily`, `plan-daily-12m`, ...). */
  readonly productSlug: string;
  /** 0 (month to month), 12 or 24. The app sells 0 only: the others are web only. */
  readonly commitmentMonths: number;
  readonly monthlyPriceIsk: number;
  readonly termTotalIsk: number | null;
  /** Read, never used: the app sells no free trial. */
  readonly trialAvailable: boolean;
}

/** A new package on sale (LifePass 6, Daily, Black): `membershipPlans[]`. */
export interface MembershipPlan {
  /** The plan's own slug (`lifepass-6`, `daily`, `all-access`), what `usage.tier` says. */
  readonly slug: string;
  /** The server's name, shown as is in both languages ("Black" for `all-access`). */
  readonly name: string;
  readonly popular: boolean;
  readonly rules: MembershipRules;
  readonly options: readonly MembershipOption[];
}

export interface PlanCatalog {
  readonly tiers: readonly CatalogTier[];
  readonly dayPasses: readonly CatalogPassSku[];
  readonly packs: readonly CatalogPassSku[];
  /**
   * The new packages on sale, in the server's order (since API 0.64.0); `[]`
   * before their launch, after they are taken off sale, and from a server
   * that predates them.
   */
  readonly membershipPlans: readonly MembershipPlan[];
}

// ---------------------------------------------------------------------------
// Decoding

/**
 * Strict, as iOS's `Decodable` is: a member that is missing or of the wrong
 * type fails the WHOLE read, so the screen falls back to no catalogue (the
 * built-in passes without those off sale, no prices) rather than drawing
 * cards from half an answer. Members the app does not read (`perVenueCap`,
 * `passType`, `category`, ...) are ignored, so a richer answer still reads.
 */
type Json = Record<string, unknown>;

function object(value: unknown, path: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${path} is not an object`);
  }
  return value as Json;
}

function string(value: unknown, path: string): string {
  if (typeof value !== 'string') throw new TypeError(`${path} is not a string`);
  return value;
}

function integer(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new TypeError(`${path} is not an integer`);
  return value;
}

function boolean(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') throw new TypeError(`${path} is not a boolean`);
  return value;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new TypeError(`${path} is not an array`);
  return value;
}

function decodeTier(value: unknown, path: string): CatalogTier {
  const json = object(value, path);
  const productSlug = json.productSlug;
  return {
    slug: string(json.slug, `${path}.slug`),
    name: string(json.name, `${path}.name`),
    priceIsk: integer(json.priceIsk, `${path}.priceIsk`),
    // Optional on iOS: absent or null is "nothing to buy".
    productSlug: productSlug === undefined || productSlug === null ? null : string(productSlug, `${path}.productSlug`),
    networkCap: integer(json.networkCap, `${path}.networkCap`),
    poolCap: integer(json.poolCap, `${path}.poolCap`),
    dailyCap: integer(json.dailyCap, `${path}.dailyCap`),
    popular: boolean(json.popular, `${path}.popular`),
  };
}

function decodePass(value: unknown, path: string): CatalogPassSku {
  const json = object(value, path);
  return {
    slug: string(json.slug, `${path}.slug`),
    name: string(json.name, `${path}.name`),
    priceIsk: integer(json.priceIsk, `${path}.priceIsk`),
    visits: integer(json.visits, `${path}.visits`),
    validityDays: integer(json.validityDays, `${path}.validityDays`),
  };
}

function nullableInteger(value: unknown, path: string): number | null {
  return value === null ? null : integer(value, path);
}

function decodeRules(value: unknown, path: string): MembershipRules {
  const json = object(value, path);
  const boutique = json.freeBoutiqueClasses;
  let freeBoutiqueClasses: MembershipRules['freeBoutiqueClasses'] = null;
  if (boutique !== null) {
    const classes = object(boutique, `${path}.freeBoutiqueClasses`);
    freeBoutiqueClasses = {
      perMonth: integer(classes.perMonth, `${path}.freeBoutiqueClasses.perMonth`),
      scope: string(classes.scope, `${path}.freeBoutiqueClasses.scope`),
    };
  }
  return {
    monthlyVisits: nullableInteger(json.monthlyVisits, `${path}.monthlyVisits`),
    pools: string(json.pools, `${path}.pools`),
    visitsPerDay: integer(json.visitsPerDay, `${path}.visitsPerDay`),
    openBookings: integer(json.openBookings, `${path}.openBookings`),
    priorityBooking: boolean(json.priorityBooking, `${path}.priorityBooking`),
    lagoons: string(json.lagoons, `${path}.lagoons`),
    freeBoutiqueClasses,
    guestPassesPerWeek: integer(json.guestPassesPerWeek, `${path}.guestPassesPerWeek`),
    noShowFeeIsk: nullableInteger(json.noShowFeeIsk, `${path}.noShowFeeIsk`),
  };
}

function decodeOption(value: unknown, path: string): MembershipOption {
  const json = object(value, path);
  return {
    productSlug: string(json.productSlug, `${path}.productSlug`),
    commitmentMonths: integer(json.commitmentMonths, `${path}.commitmentMonths`),
    monthlyPriceIsk: integer(json.monthlyPriceIsk, `${path}.monthlyPriceIsk`),
    termTotalIsk: nullableInteger(json.termTotalIsk, `${path}.termTotalIsk`),
    trialAvailable: boolean(json.trialAvailable, `${path}.trialAvailable`),
  };
}

/** `value` read by `read`, or null when it does not read: one bad entry is dropped on its own. */
function readOrDrop<T>(value: unknown, path: string, read: (value: unknown, path: string) => T): T | null {
  try {
    return read(value, path);
  } catch {
    return null;
  }
}

function decodeMembershipPlan(value: unknown, path: string): MembershipPlan {
  const json = object(value, path);
  return {
    slug: string(json.slug, `${path}.slug`),
    name: string(json.name, `${path}.name`),
    popular: boolean(json.popular, `${path}.popular`),
    rules: decodeRules(json.rules, `${path}.rules`),
    // A malformed option goes on its own: a bad 2-year row never takes the
    // month-to-month card with it.
    options: array(json.options, `${path}.options`)
      .map((option, i) => readOrDrop(option, `${path}.options[${i}]`, decodeOption))
      .filter((option): option is MembershipOption => option !== null),
  };
}

/**
 * `membershipPlans`, LENIENTLY: absent (a server before 0.64.0) or not a list
 * is `[]`, and a plan that does not read is dropped on its own, so the
 * passes and the other plans still show. Unlike the members iOS shipped with,
 * this one never fails the whole catalogue.
 */
function decodeMembershipPlans(value: unknown): MembershipPlan[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((plan, i) => readOrDrop(plan, `membershipPlans[${i}]`, decodeMembershipPlan))
    .filter((plan): plan is MembershipPlan => plan !== null);
}

/** The envelope's `data` as a catalogue; throws on any shape iOS would refuse. */
export function decodePlanCatalog(data: unknown): PlanCatalog {
  const json = object(data, 'catalog');
  return {
    tiers: array(json.tiers, 'tiers').map((tier, i) => decodeTier(tier, `tiers[${i}]`)),
    dayPasses: array(json.dayPasses, 'dayPasses').map((pass, i) => decodePass(pass, `dayPasses[${i}]`)),
    packs: array(json.packs, 'packs').map((pass, i) => decodePass(pass, `packs[${i}]`)),
    membershipPlans: decodeMembershipPlans(json.membershipPlans),
  };
}

/** `GET /catalog/plans`: the live priced catalogue. Throws the API client's errors; callers swallow them. */
export function fetchPlanCatalog(options: { signal?: AbortSignal } = {}): Promise<PlanCatalog> {
  return apiGet<PlanCatalog>('/catalog/plans', undefined, { decode: decodePlanCatalog, signal: options.signal });
}

// ---------------------------------------------------------------------------
// Reading it

/** Every pass the catalogue sells, day passes and packs alike. */
export function passSlugs(catalog: PlanCatalog): Set<string> {
  return new Set([...catalog.dayPasses, ...catalog.packs].map((pass) => pass.slug));
}

/**
 * The price (ISK) for a `plan-*` or `pass-*` slug, or null when the catalogue
 * has no entry (an unlisted SKU, or a server too old to serve this route).
 * Null must render as "no price shown", never as 0.
 */
export function priceIskForSlug(catalog: PlanCatalog, slug: string): number | null {
  const tier = catalog.tiers.find((t) => t.productSlug === slug);
  if (tier) return tier.priceIsk;
  const option = monthToMonthOptions(catalog).find((o) => o.productSlug === slug);
  if (option) return option.monthlyPriceIsk;
  const pass = [...catalog.dayPasses, ...catalog.packs].find((p) => p.slug === slug);
  return pass ? pass.priceIsk : null;
}

/**
 * The option a new package's card sells in the app: month to month, found by
 * its `commitmentMonths` (never by its place in the list), or null when the
 * plan has none (it then gets no card). The 12-month and 2-year options are
 * bought on the website only: checkout needs their attested disclosure,
 * which the apps cannot show (docs/05, "Commitments").
 */
export function monthToMonthOption(plan: Pick<MembershipPlan, 'options'>): MembershipOption | null {
  return plan.options.find((option) => option.commitmentMonths === 0) ?? null;
}

/** Every package's month-to-month option, in the server's order. */
function monthToMonthOptions(catalog: PlanCatalog): MembershipOption[] {
  return catalog.membershipPlans.flatMap((plan) => {
    const option = monthToMonthOption(plan);
    return option ? [option] : [];
  });
}

/**
 * The tier row backing a `plan-*` slug: the source of the visit-cap facts a
 * card states. The same join as `priceIskForSlug`, so a card can never show a
 * price from one tier and visit counts from another.
 */
export function tierForSlug(catalog: PlanCatalog, slug: string): CatalogTier | null {
  return catalog.tiers.find((t) => t.productSlug === slug) ?? null;
}
