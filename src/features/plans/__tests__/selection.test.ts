/**
 * Which card is selected (iOS PlansView's `selectedPlanIndex` and its
 * `onChange` handlers): the popular card on each segment, and the selected
 * card kept when the catalogue changes the list under it. The memberships
 * come from the catalogue: the new packages while it lists them, today's
 * Base, Plus and Max while it lists only those, none before it answers.
 */
import { decodePlanCatalog } from '../catalog';
import { SUBSCRIPTION_PLANS } from '../plans';
import { displayedPlans, initialSegment, keptSelection, popularSlug, selectedPlanIn } from '../selection';
import { catalogue, CATALOGUE_WITHOUT_POOL, pass, PRODUCTION_CATALOGUE } from './fixtures';

const production = decodePlanCatalog(PRODUCTION_CATALOGUE);

describe('the selected card', () => {
  it('each segment starts on its popular card: Daily (the server says so), Adventurer', () => {
    expect(popularSlug(displayedPlans('monthly', production))).toBe('plan-daily');
    expect(popularSlug(displayedPlans('passes', null))).toBe('pass-adventurer');
    expect(popularSlug([])).toBeNull();
  });

  it('the memberships come from the catalogue: none before it answers, the new packages, or the legacy cards', () => {
    expect(displayedPlans('monthly', null)).toEqual([]);
    expect(displayedPlans('monthly', production).map((p) => p.id)).toEqual(['plan-lifepass-6', 'plan-daily', 'plan-all-access']);
    // Only the legacy tiers listed (before a launch, or taken off sale): today's three built-in cards.
    expect(displayedPlans('monthly', decodePlanCatalog(CATALOGUE_WITHOUT_POOL))).toEqual(SUBSCRIPTION_PLANS);
    expect(popularSlug(displayedPlans('monthly', decodePlanCatalog(CATALOGUE_WITHOUT_POOL)))).toBe('plan-plus');
  });

  it('with no package popular, the first card is selected', () => {
    const none = decodePlanCatalog({
      ...PRODUCTION_CATALOGUE,
      membershipPlans: (PRODUCTION_CATALOGUE.membershipPlans ?? []).map((plan) => ({ ...plan, popular: false })),
    });
    expect(popularSlug(displayedPlans('monthly', none))).toBe('plan-lifepass-6');
  });

  it('a selected pass stays selected when a catalogue load reorders the list under it', () => {
    const before = displayedPlans('passes', decodePlanCatalog(CATALOGUE_WITHOUT_POOL));
    expect(before.map((p) => p.id).indexOf('pass-day-studio')).toBe(4);
    const after = displayedPlans(
      'passes',
      decodePlanCatalog(catalogue({ packs: [pass('pass-local', 28_900, 12, 90)] })),
    );
    expect(after.map((p) => p.id)).toEqual(['pass-local', 'pass-day-gym', 'pass-day-studio']);
    expect(keptSelection(after, 'pass-day-studio')).toBe('pass-day-studio');
    expect(selectedPlanIn(after, 'pass-day-studio')?.id).toBe('pass-day-studio');
  });

  it('a selected card that is gone falls back to the popular one, else the first', () => {
    const passes = displayedPlans('passes', decodePlanCatalog(CATALOGUE_WITHOUT_POOL));
    expect(keptSelection(passes, 'pass-day-pool')).toBe('pass-adventurer');
    const noPopular = displayedPlans('passes', decodePlanCatalog(catalogue({ packs: [pass('pass-local', 28_900, 12, 90)] })));
    expect(keptSelection(noPopular, 'pass-explorer')).toBe('pass-local');
    // A closed Base asked for while the new packages are on sale: Daily.
    expect(keptSelection(displayedPlans('monthly', production), 'plan-base')).toBe('plan-daily');
    expect(selectedPlanIn([], null)).toBeNull();
  });

  it('with no card yet, the card asked for is kept until the cards arrive', () => {
    expect(keptSelection([], 'plan-all-access')).toBe('plan-all-access');
    expect(keptSelection([], null)).toBeNull();
    expect(keptSelection(displayedPlans('monthly', production), 'plan-all-access')).toBe('plan-all-access');
  });

  it('opens on the segment asked for, or the one the asked-for card is on', () => {
    expect(initialSegment(undefined, undefined)).toBe('monthly');
    expect(initialSegment('passes', undefined)).toBe('passes');
    expect(initialSegment(undefined, 'pass-local')).toBe('passes');
    expect(initialSegment(undefined, 'plan-max')).toBe('monthly');
    expect(initialSegment('monthly', 'pass-local')).toBe('monthly');
  });
});
