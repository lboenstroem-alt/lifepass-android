/**
 * The new packages in the app (LifePass 6, Daily, Black): which memberships
 * the tab shows in every catalogue state, each card's rows in English and
 * Icelandic (the website's card, plan-card-v2.tsx), and the questions page's
 * sentences (faq-packages.ts) for "How LifePass works" and the visits
 * explainer, checked against what the website generated from the same
 * catalogue on 22 Dec 2026.
 */
import { decodePlanCatalog, type PlanCatalog } from '../catalog';
import {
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
  type PackageRow,
} from '../newPackages';
import { isNewPackage, isSubscription, SUBSCRIPTION_PLANS } from '../plans';
import { finePrintTermsKey, priceLabel } from '../pricing';
import { CATALOGUE_WITHOUT_POOL, PRODUCTION_CATALOGUE, STAGING_CATALOGUE } from './fixtures';

const production = decodePlanCatalog(PRODUCTION_CATALOGUE);
const staging = decodePlanCatalog(STAGING_CATALOGUE);
const plan = (catalog: PlanCatalog, slug: string) => catalog.membershipPlans.find((p) => p.slug === slug)!;
/** A row as "Label: value", with "**" around a bold one. */
const shown = (rows: PackageRow[]) => rows.map((r) => (r.strong ? `**${r.label}: ${r.value}**` : `${r.label}: ${r.value}`));

describe('which memberships the tab shows', () => {
  it('the new packages, one card each, in the server order: the legacy tiers ignored', () => {
    const tab = membershipsTab(production, null);
    expect(tab.kind).toBe('packages');
    const cards = membershipCards(production);
    expect(cards.map((c) => [c.id, c.name, c.isPopular])).toEqual([
      ['plan-lifepass-6', 'LifePass 6', false],
      ['plan-daily', 'Daily', true],
      ['plan-all-access', 'Black', false],
    ]);
    expect(cards.every((c) => isSubscription(c) && isNewPackage(c) && c.subtitleKey === null)).toBe(true);
    expect(cards[1]!.package).toEqual({ slug: 'daily', rules: plan(production, 'daily').rules, monthlyPriceIsk: 19_900 });
    // Staging lists Base, Plus and Max too: the new cards only, under the server's own name.
    expect(membershipCards(staging).map((c) => c.name)).toEqual(['LifePass 6', 'Daily', 'All Access']);
  });

  it('never sells a 12-month, 2-year or trial product', () => {
    const slugs = packageCards(production).map((c) => c.id);
    expect(slugs.some((s) => /-(12m|24m|trial)$/.test(s))).toBe(false);
  });

  it('only the legacy tiers listed: today\'s built-in Base, Plus and Max', () => {
    const legacy = decodePlanCatalog(CATALOGUE_WITHOUT_POOL);
    expect(membershipsTab(legacy, null)).toEqual({ kind: 'legacy', plans: SUBSCRIPTION_PLANS });
  });

  it('nothing on sale, or no plan with a month-to-month option: no card', () => {
    expect(membershipsTab(decodePlanCatalog({ ...CATALOGUE_WITHOUT_POOL, tiers: [] }), null)).toEqual({ kind: 'none' });
    const termsOnly = decodePlanCatalog({
      ...PRODUCTION_CATALOGUE,
      membershipPlans: (PRODUCTION_CATALOGUE.membershipPlans as { options: { commitmentMonths: number }[] }[]).map((p) => ({
        ...p,
        options: p.options.filter((o) => o.commitmentMonths > 0),
      })),
    });
    expect(membershipsTab(termsOnly, null)).toEqual({ kind: 'none' });
    expect(membershipCards(termsOnly)).toEqual([]);
  });

  it('no answer yet is loading, a failed read its reason: never the built-in cards', () => {
    expect(membershipsTab(null, null)).toEqual({ kind: 'loading' });
    expect(membershipsTab(null, 'error.offline')).toEqual({ kind: 'failed', messageKey: 'error.offline' });
    expect(membershipCards(null)).toEqual([]);
  });

  it('a card shows its month-to-month price and the monthly terms line', () => {
    const [six, daily, black] = membershipCards(production);
    expect([priceLabel(six!, production), priceLabel(daily!, production), priceLabel(black!, null)]).toEqual([
      'ISK 8,900',
      'ISK 19,900',
      'ISK 49,900',
    ]);
    expect(finePrintTermsKey(daily!, production)).toBe('plans.fine.sub_terms_priced');
  });
});

describe('the card rows (the website card, month to month)', () => {
  it('LifePass 6, in English and Icelandic', () => {
    const rules = plan(production, 'lifepass-6').rules;
    expect(shown(packageCardRows(rules, 'en'))).toEqual([
      'Visits: 6/mo',
      'Per-day limit: 1/day',
      'Open bookings: 2',
      'Commitment: None',
    ]);
    expect(shown(packageCardRows(rules, 'is'))).toEqual([
      'Heimsóknir: 6/mán',
      'Hámark á dag: 1/dag',
      'Opnar bókanir: 2',
      'Binding: Engin',
    ]);
  });

  it('Daily, in English and Icelandic', () => {
    const rules = plan(production, 'daily').rules;
    expect(shown(packageCardRows(rules, 'en'))).toEqual(['Gym, pool or studio: Every day', 'Open bookings: 4', 'Commitment: None']);
    expect(shown(packageCardRows(rules, 'is'))).toEqual(['Rækt, sundlaug eða stúdíó: Alla daga', 'Opnar bókanir: 4', 'Binding: Engin']);
  });

  it('Black, with what it adds to Daily in bold, in English and Icelandic', () => {
    const rules = plan(production, 'all-access').rules;
    expect(shown(packageCardRows(rules, 'en'))).toEqual([
      'Everything in Daily: Included',
      '**Boutique classes: 4/mo**',
      '**Lagoons: Member prices**',
      '**Guest: 1 free a week**',
      '**Priority booking: 8 open bookings**',
      'Commitment: None',
    ]);
    expect(shown(packageCardRows(rules, 'is'))).toEqual([
      'Allt sem fylgir Daily: Innifalið',
      '**Boutique-tímar: 4/mán**',
      '**Lón: Meðlimaverð**',
      '**Gestaheimsókn: 1 frí á viku**',
      '**Forgangsbókun: 8 opnar bókanir**',
      'Binding: Engin',
    ]);
  });

  it('a guest pass switched off (staging) has no Guest row', () => {
    const rows = shown(packageCardRows(plan(staging, 'all-access').rules, 'en'));
    expect(rows).toEqual([
      'Everything in Daily: Included',
      '**Boutique classes: 4/mo**',
      '**Lagoons: Member prices**',
      '**Priority booking: 8 open bookings**',
      'Commitment: None',
    ]);
  });

  it('only what the rules say: free classes per studio, or another lagoon rule, get no row', () => {
    const rules = {
      ...plan(production, 'all-access').rules,
      lagoons: 'visit_and_surcharge',
      freeBoutiqueClasses: { perMonth: 4, scope: 'per_studio' },
      guestPassesPerWeek: 0,
    };
    expect(shown(packageCardRows(rules, 'en'))).toEqual([
      'Everything in Daily: Included',
      '**Priority booking: 8 open bookings**',
      'Commitment: None',
    ]);
  });

  it('never a per-venue limit, the no-show fee, a trial, a code or a term price', () => {
    const text = membershipCards(production)
      .flatMap((c) => [...packageCardRows(c.package!.rules, 'en'), ...packageCardRows(c.package!.rules, 'is')])
      .map((r) => `${r.label} ${r.value}`)
      .join(' | ');
    expect(text).not.toMatch(/venue|staður|no-show|trial|prufu|code|kóð|12 month|2 year|ISK/i);
  });
});

describe("the questions page's sentences", () => {
  it('a sentence per package, as the website generated them on 22 Dec 2026 (English)', () => {
    expect(production.membershipPlans.map((p) => packageSentence(p, 'en'))).toEqual([
      'LifePass 6 gives you 6 visits a month at any gym, studio or pool, up to 1 a day; pools count in the 6.',
      'Daily gives you one visit every day at any gym, studio or pool.',
      'Black gives you one visit every day at any gym, studio or pool (up to 4 of them a month can be boutique classes with no studio fee), plus a free guest pass each week and member prices at the lagoons.',
    ]);
  });

  it('the same in Icelandic', () => {
    expect(production.membershipPlans.map((p) => packageSentence(p, 'is'))).toEqual([
      'LifePass 6 gefur þér 6 heimsóknir á mánuði í hvaða rækt, stúdíó eða sundlaug sem er, allt að 1 á dag; sundferðir teljast með í þessum 6.',
      'Daily gefur þér eina heimsókn á hverjum degi í hvaða rækt, stúdíó eða sundlaug sem er.',
      'Black gefur þér eina heimsókn á hverjum degi í hvaða rækt, stúdíó eða sundlaug sem er (allt að 4 af þeim á mánuði mega vera boutique-tímar án stúdíógjalds), og auk þess eina fría gestaheimsókn í hverri viku og meðlimaverð í lónunum.',
    ]);
  });

  it('the guest pass switched off leaves it out of the sentence', () => {
    expect(packageSentence(plan(staging, 'all-access'), 'en')).toBe(
      'All Access gives you one visit every day at any gym, studio or pool (up to 4 of them a month can be boutique classes with no studio fee), plus member prices at the lagoons.',
    );
  });

  it('the lagoon rule for every package, and for one', () => {
    expect(lagoonRule(production.membershipPlans, 'en')).toBe(
      "On LifePass 6, Daily and Black, lagoons and premium venues are paid per visit and never use a visit. LifePass 6 and Daily pay the venue's standard price; Black pays the member price.",
    );
    expect(lagoonRule(production.membershipPlans, 'is')).toBe(
      'Á LifePass 6, Daily og Black er greitt fyrir hverja heimsókn í lón og á premium-staði, og hún dregst aldrei frá heimsóknum pakkans. LifePass 6 og Daily greiða almennt verð staðarins; Black greiðir meðlimaverð.',
    );
    expect(lagoonRule([plan(production, 'daily')], 'en')).toBe(
      "On Daily, lagoons and premium venues are paid per visit and never use a visit. Daily pays the venue's standard price.",
    );
    expect(lagoonRule([plan(production, 'all-access')], 'is')).toBe(
      'Á Black er greitt fyrir hverja heimsókn í lón og á premium-staði, og hún dregst aldrei frá heimsóknum pakkans. Black greiðir meðlimaverð.',
    );
    expect(lagoonRule([], 'en')).toBe('');
  });

  it('the premium answer: the FAQ sentences around the lagoon rule, which is left out without packages', () => {
    expect(premiumAnswer(production.membershipPlans, 'en')).toBe(
      'Premium venues are higher-cost experiences: geothermal lagoons, spas, recovery, and racquet clubs. ' +
        "On LifePass 6, Daily and Black, lagoons and premium venues are paid per visit and never use a visit. LifePass 6 and Daily pay the venue's standard price; Black pays the member price. " +
        'Prices are set per activity, and the booking screen always shows the price before you confirm. ' +
        "If you have Base, Plus or Max, your package keeps its own rule: while you have monthly visits left, a premium visit uses one of them plus the standard surcharge, and after that you pay the venue's one-time visit price.",
    );
    expect(premiumAnswer([], 'is')).toBe(
      'Lúxusstaðir eru dýrari upplifanir: jarðhitalón, heilsulindir, endurheimt og spaðaíþróttir. ' +
        'Verð eru ákveðin fyrir hverja virkni og bókunarskjárinn sýnir alltaf verðið áður en þú staðfestir. ' +
        'Ef þú ert með Base, Plus eða Max gildir regla pakkans þíns áfram: á meðan þú átt mánaðarheimsóknir notar lúxusheimsókn eina þeirra auk hefðbundins álags, og eftir það greiðirðu verð stakrar heimsóknar staðarins.',
    );
  });

  it('names joined the website way', () => {
    expect(joinNames([], 'en')).toBe('');
    expect(joinNames(['Daily'], 'en')).toBe('Daily');
    expect(joinNames(['LifePass 6', 'Daily'], 'is')).toBe('LifePass 6 og Daily');
    expect(joinNames(packageNames(production), 'en')).toBe('LifePass 6, Daily and Black');
    expect(packageNames(null)).toEqual([]);
  });

  it('which sheet: the packages, the legacy tiers, or the answers that need no catalogue', () => {
    expect(infoSheetMode(production)).toBe('packages');
    expect(infoSheetMode(staging)).toBe('packages');
    expect(infoSheetMode(decodePlanCatalog(CATALOGUE_WITHOUT_POOL))).toBe('legacy');
    expect(infoSheetMode(decodePlanCatalog({ ...CATALOGUE_WITHOUT_POOL, tiers: [] }))).toBe('unknown');
    expect(infoSheetMode(null)).toBe('unknown');
  });

  it("a member's package by their usage tier", () => {
    expect(catalogPlanForTier(production, 'all-access')?.name).toBe('Black');
    expect(catalogPlanForTier(production, 'plus')).toBeNull();
    expect(catalogPlanForTier(null, 'daily')).toBeNull();
    expect(catalogPlanForTier(production, null)).toBeNull();
  });

  it('visits a day, with the Icelandic singular for 21', () => {
    expect(visitsADay(1, 'en')).toBe('1 visit a day');
    expect(visitsADay(2, 'en')).toBe('2 visits a day');
    expect(visitsADay(1, 'is')).toBe('1 heimsókn á dag');
    expect(visitsADay(2, 'is')).toBe('2 heimsóknir á dag');
    expect(visitsADay(21, 'is')).toBe('21 heimsókn á dag');
  });
});
