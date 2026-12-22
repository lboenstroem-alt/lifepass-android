/**
 * A member who holds a new package (LifePass 6, Daily, Black; bought on the
 * website) in Account, Profile and Plan & usage: what is shown must be true.
 * On Daily and Black `usage.network.cap` is a computed number that moves day
 * by day (docs/05 "Usage on the new packages"): it is never printed, never
 * "N left", never "At limit". A 12-month or 2-year term is said, and so is a
 * cancel accepted inside it; the cancel confirm says what will happen.
 */
import { decodeProfile, decodeUsage, type Usage } from '../../../api/profile';
import { decodeSubscription, inTermUntil, isTrialSubscription, type Subscription } from '../../../api/subscriptions';
import { setCurrentLanguage, translate } from '../../../i18n';
import { PRODUCTION_CATALOGUE_JSON } from '@test/fixtures/catalogue';

import { decodePlanCatalog } from '../../plans';
import {
  capsSummary,
  commitmentLine,
  memberCardFootnote,
  planAllowanceDescription,
  type MembershipFacts,
} from '../accountCopy';
import { canCancelSubscription, cancelConfirmCopy } from '../membership/cancelFlow';
import { cancelConfirmationBody } from '../membership/cancelSubscription';
import { packageExplainer, packagePeriod, topUpPrompt } from '../usage/usageModel';

const production = decodePlanCatalog(PRODUCTION_CATALOGUE_JSON);
const en = (key: string, params?: Record<string, string | number>) => translate(key, 'en', params);

/** The usage block as the server sends it for a member on `tier`, with its `plan`. */
function usageOn(tier: 'lifepass-6' | 'daily' | 'all-access', planExtra: Record<string, unknown> = {}): Usage {
  const six = tier === 'lifepass-6';
  return decodeUsage({
    tier,
    // Daily and Black: a computed cap with no resetsAt, always above used.
    network: six ? { used: 3, cap: 6, resetsAt: '2027-01-21T10:00:00.000Z' } : { used: 12, cap: 31, resetsAt: null },
    pools: null,
    daily: { used: 1, cap: 1 },
    concurrent: { open: 1, cap: six ? 2 : 8 },
    topup: { available: false, prices: { gym: 2_490, studio: null, pool: null } },
    passes: [],
    block: { until: null },
    strikes: { active: 0, threshold: 3 },
    plan: {
      monthlyVisits: six ? { limit: 6, used: 3, resetsAt: '2027-01-21T10:00:00.000Z' } : null,
      visitsThisPeriod: { used: six ? 3 : 12, resetsAt: '2027-01-21T10:00:00.000Z' },
      pools: 'included',
      visitsPerDay: 1,
      visitsToday: 1,
      openBookings: { open: 1, limit: six ? 2 : 8 },
      freeBoutiqueClasses: tier === 'all-access' ? { limit: 4, used: 1, resetsAt: '2027-01-21T10:00:00.000Z', scope: 'total' } : null,
      lagoons: tier === 'all-access' ? 'member_price' : 'one_time_price',
      noShowFeeIsk: null,
      guestPass: null,
      ...planExtra,
    },
  });
}

function subscription(extra: Record<string, unknown> = {}): Subscription {
  return decodeSubscription({
    id: '5f0c2a6e-8a51-4e0b-9d7e-2b9a1f3c4d10',
    productSlug: 'plan-daily-24m',
    productName: 'Daily (2 years)',
    status: 'active',
    currentPeriodStartsAt: '2026-12-21T10:14:03.512Z',
    currentPeriodEndsAt: '2027-01-21T10:14:03.512Z',
    cancelAtPeriodEnd: false,
    cancelledAt: null,
    commitmentMonths: 24,
    commitmentEndsAt: '2028-12-21T10:14:03.512Z',
    scheduledCancelAt: null,
    ...extra,
  })!;
}

const facts = (usage: Usage, sub: Subscription = subscription()): MembershipFacts => ({ subscription: sub, usage, passes: [] });

beforeEach(() => setCurrentLanguage('en'));
afterEach(() => setCurrentLanguage('en'));

describe('reading what the server sends', () => {
  it('usage.plan on the new packages; absent elsewhere; an unreadable one never loses the profile', () => {
    expect(usageOn('daily').plan).toEqual(
      expect.objectContaining({ monthlyVisits: null, visitsPerDay: 1, visitsToday: 1, lagoons: 'one_time_price' }),
    );
    expect(usageOn('lifepass-6').plan?.monthlyVisits).toEqual({ limit: 6, used: 3, resetsAt: new Date('2027-01-21T10:00:00.000Z') });
    const usage = {
      tier: 'daily',
      network: null,
      pools: null,
      daily: null,
      concurrent: { open: 0, cap: 4 },
      topup: { available: false, prices: { gym: null, studio: null, pool: null } },
      passes: [],
      block: { until: null },
      strikes: { active: 0, threshold: 3 },
      plan: { visitsToday: 'one' },
    };
    const broken = decodeProfile({ id: '5f0c2a6e-8a51-4e0b-9d7e-2b9a1f3c4d10', kennitalaVerified: true, marketingConsent: false, usage });
    expect(broken.usage?.tier).toBe('daily');
    expect(broken.usage?.plan).toBeUndefined();
  });

  it('the term fields, read only when sent; a trial twin never reads as in a term', () => {
    const sub = subscription();
    expect(sub.commitmentMonths).toBe(24);
    expect(inTermUntil(sub)).toEqual(new Date('2028-12-21T10:14:03.512Z'));
    const wire = { ...JSON.parse(JSON.stringify(sub)) } as Record<string, unknown>;
    delete wire.commitmentMonths;
    delete wire.commitmentEndsAt;
    delete wire.scheduledCancelAt;
    const older = decodeSubscription(wire)!;
    expect('commitmentMonths' in older).toBe(false);
    expect(inTermUntil(older)).toBeNull();
    const trial = subscription({ productSlug: 'plan-daily-24m-trial' });
    expect(isTrialSubscription(trial)).toBe(true);
    expect(inTermUntil(trial)).toBeNull();
    expect(() => decodeSubscription({ ...wire, commitmentMonths: '24' })).toThrow();
  });
});

describe('Account and Profile lines', () => {
  it('the member card: LifePass 6 "Visits 3 of 6"; Daily and Black "Visits this period 12", never the computed number', () => {
    expect(capsSummary(facts(usageOn('lifepass-6')), 'en')).toBe('Visits 3 of 6');
    expect(capsSummary(facts(usageOn('lifepass-6')), 'is')).toBe('Heimsóknir 3 af 6');
    expect(capsSummary(facts(usageOn('daily')), 'en')).toBe('Visits this period 12');
    expect(capsSummary(facts(usageOn('all-access')), 'is')).toBe('Heimsóknir á tímabilinu 12');
    expect(capsSummary(facts(usageOn('daily')), 'en')).not.toMatch(/31/);
  });

  it('"Change plan": the product name and what the website card says', () => {
    const six = subscription({ productSlug: 'plan-lifepass-6', productName: 'LifePass 6', commitmentMonths: 0, commitmentEndsAt: null });
    expect(planAllowanceDescription(six, usageOn('lifepass-6'), 'en')).toBe('LifePass 6 · Visits 6/mo');
    expect(planAllowanceDescription(six, usageOn('lifepass-6'), 'is')).toBe('LifePass 6 · Heimsóknir 6/mán');
    expect(planAllowanceDescription(subscription(), usageOn('daily'), 'en')).toBe('Daily (2 years) · Every day');
    expect(planAllowanceDescription(subscription(), usageOn('all-access'), 'is')).toBe('Daily (2 years) · Alla daga');
  });

  it('the term: "Renews", then "Commitment ends"; a scheduled in-term cancel replaces "Renews"', () => {
    expect(memberCardFootnote(facts(usageOn('daily')), 'en')).toBe('Renews 21 Jan 2027');
    expect(commitmentLine(subscription(), 'en')).toBe('Commitment ends 21 Dec 2028');
    expect(commitmentLine(subscription(), 'is')).toBe('Binditímanum lýkur 21. des. 2028');
    const scheduled = subscription({ scheduledCancelAt: '2028-12-21T10:14:03.512Z' });
    expect(memberCardFootnote(facts(usageOn('daily'), scheduled), 'en')).toBe(
      'Cancellation scheduled: your subscription stays active and billed until 21 Dec 2028, then ends.',
    );
    expect(commitmentLine(scheduled, 'en')).toBeNull();
    // Month to month, or a free trial: no term line.
    expect(commitmentLine(subscription({ commitmentMonths: 0, commitmentEndsAt: null }), 'en')).toBeNull();
    expect(commitmentLine(subscription({ productSlug: 'plan-daily-trial' }), 'en')).toBeNull();
  });
});

describe('cancelling', () => {
  it('inside a term: billed to its end, the release, section 6, "Cancel at end of term"', () => {
    const copy = cancelConfirmCopy(subscription());
    expect(copy.title).toBe(en('account.cancel_sub_title'));
    expect(copy.message).toBe(
      [
        "You're in your commitment period. Your subscription stays active and is billed until 21 Dec 2028, then ends. You won't be charged after that.",
        en('account.np.cancel_in_term_support'),
        'See section 6 of our Terms.',
      ].join('\n\n'),
    );
    expect(copy.confirm).toBe('Cancel at end of term');
    expect(copy.keep).toBe('Keep subscription');
  });

  it('a free trial: it ends now and nothing is charged, never the term words', () => {
    const copy = cancelConfirmCopy(subscription({ productSlug: 'plan-daily-24m-trial' }));
    expect(copy).toEqual({
      title: 'Cancel your free trial?',
      message: "Your trial ends now and you won't be charged.",
      keep: 'Keep my trial',
      confirm: 'Cancel free trial',
    });
    expect(
      cancelConfirmationBody({ status: 'trial_cancelled', endsAt: null, currentPeriodEndsAt: null }, new Date('2027-01-04T00:00:00Z'), 'en'),
    ).toBe('Trial cancelled. You were never charged.');
  });

  it('month to month keeps today\'s words; a scheduled in-term cancel has no Cancel row', () => {
    const monthly = subscription({ productSlug: 'plan-daily', commitmentMonths: 0, commitmentEndsAt: null });
    expect(cancelConfirmCopy(monthly).message).toBe(en('account.cancel_sub_body'));
    expect(canCancelSubscription(monthly)).toBe(true);
    expect(canCancelSubscription(subscription({ scheduledCancelAt: '2028-12-21T10:14:03.512Z' }))).toBe(false);
  });

  it('reads Icelandic', () => {
    setCurrentLanguage('is');
    const copy = cancelConfirmCopy(subscription());
    expect(copy.message.startsWith('Þú ert á binditíma. Áskriftin er virk og innheimt til 21. des. 2028, og lýkur þá.')).toBe(true);
    expect(copy.confirm).toBe('Segja upp við lok binditíma');
  });
});

describe('Plan & usage', () => {
  it('Daily and Black: today\'s visit and this period\'s visits, no monthly number, no top-up', () => {
    expect(packagePeriod(usageOn('daily').plan!)).toEqual({ kind: 'daily', todayUsed: true, visitsThisPeriod: 12, visitsPerDay: 1 });
    expect(packagePeriod(usageOn('daily', { visitsToday: 0 }).plan!)).toEqual(expect.objectContaining({ todayUsed: false }));
    expect(packagePeriod(usageOn('lifepass-6').plan!)).toEqual({ kind: 'monthly' });
    // Even a lane the server says is full offers no top-up on a plan with no monthly number.
    const full = { ...usageOn('daily'), network: { used: 31, cap: 31, resetsAt: null } };
    expect(topUpPrompt(full)).toBeNull();
    const sixOut = { ...usageOn('lifepass-6'), network: { used: 6, cap: 6, resetsAt: null } };
    expect(topUpPrompt(sixOut)).toEqual({ key: 'usage.topup.gym', price: 'ISK 2,490' });
  });

  it('"How visits work": the package\'s own sentence and lagoon rule, the top-up line only on LifePass 6', () => {
    const black = production.membershipPlans[2]!;
    expect(packageExplainer(usageOn('all-access').plan!, black, 'en')).toEqual({
      allowance:
        'Black gives you one visit every day at any gym, studio or pool (up to 4 of them a month can be boutique classes with no studio fee), plus a free guest pass each week and member prices at the lagoons.',
      topup: false,
      premium: 'On Black, lagoons and premium venues are paid per visit and never use a visit. Black pays the member price.',
    });
    expect(packageExplainer(usageOn('lifepass-6').plan!, production.membershipPlans[0]!, 'is')).toEqual({
      allowance:
        'LifePass 6 gefur þér 6 heimsóknir á mánuði í hvaða rækt, stúdíó eða sundlaug sem er, allt að 1 á dag; sundferðir teljast með í þessum 6.',
      topup: true,
      premium:
        'Á LifePass 6 er greitt fyrir hverja heimsókn í lón og á premium-staði, og hún dregst aldrei frá heimsóknum pakkans. LifePass 6 greiðir almennt verð staðarins.',
    });
    // No catalogue: the two lines are left out, never guessed.
    expect(packageExplainer(usageOn('daily').plan!, null, 'en')).toEqual({ allowance: null, topup: false, premium: null });
  });
});
