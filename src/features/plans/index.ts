/**
 * Plans and passes (PLANS-1): the public surface for other features and for
 * the checkout (PLANS-2, src/features/plans/checkout).
 *
 * The screen itself is the root modal `Plans`: open it with
 * `navigation.navigate('Plans')` (optionally `{ segment: 'passes' }` or
 * `{ slug }` to open on a card), never by importing it.
 *
 * - The plans and passes, and their copy: ./plans.ts.
 * - The priced catalogue (`GET /catalog/plans`) and how it joins the cards:
 *   ./catalog.ts, ./pricing.ts.
 * - The catalogue the screen is showing: ./catalogStore.ts. A checkout that
 *   is refused `product_not_on_sale` calls `loadPlanCatalog()` so the card
 *   goes (iOS `catalogRefresh`).
 * - The new packages (LifePass 6, Daily, Black): their cards, and the
 *   questions page's sentences the account screens reuse: ./newPackages.ts.
 */
export {
  decodePlanCatalog,
  fetchPlanCatalog,
  monthToMonthOption,
  passSlugs,
  priceIskForSlug,
  tierForSlug,
  type CatalogPassSku,
  type CatalogTier,
  type MembershipOption,
  type MembershipPlan,
  type MembershipRules,
  type PlanCatalog,
} from './catalog';
export {
  currentPlanCatalog,
  currentPlanCatalogFailure,
  loadPlanCatalog,
  resetPlanCatalog,
  retryPlanCatalog,
  usePlanCatalog,
  usePlanCatalogFailure,
  type CatalogFailureKey,
} from './catalogStore';
export {
  catalogPlanForTier,
  infoSheetMode,
  joinNames,
  lagoonRule,
  membershipCards,
  membershipsTab,
  packageCardRows,
  packageCards,
  packageNames,
  packageSentence,
  premiumAnswer,
  visitsADay,
  type InfoSheetMode,
  type MembershipsTab,
  type PackageRow,
} from './newPackages';
export {
  ALL_PLANS,
  continueName,
  copyKeys,
  displayName,
  fallbackVisitorPasses,
  featureLines,
  featureText,
  isDayPass,
  isNewPackage,
  isSubscription,
  OFF_SALE_SLUGS,
  planForSlug,
  SUBSCRIPTION_PLANS,
  subtitle,
  VISITOR_PACKAGES,
  visitorPasses,
  type PackageFacts,
  type Plan,
  type PlanFeature,
  type PlanMode,
} from './plans';
export { cardFeatureLines, finePrintTermsKey, priceLabel, tierFacts } from './pricing';
