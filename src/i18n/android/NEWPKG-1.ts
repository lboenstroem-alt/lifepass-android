// Android copy for NEWPKG-1: the new packages (LifePass 6, Daily, Black) in
// the app, December 2026. The owner's decisions of 22 Dec 2026: sell them the
// way the app sells packages today (month to month only, eID first, the
// payment sheet, Kling's page), and "Book a class" opens the one class a
// venue has.
//
// AHEAD OF iOS, NOT ANDROID ONLY. The iOS build of the same release
// (lifepass-ios 5ba1e8c, iOS 3.4.0) adds these keys to its Localization.swift
// with these words, from one spec for both apps. Once that iOS release has
// shipped and the tables are generated again (scripts/import-ios-strings.py),
// every key here is in the generated tables and the packs test names it:
// delete it from this pack then.
//
// THE ADDRESS IN `plans.np.err.has_membership`. The website's sentence names
// a person's own address; this repository is public and keeps no personal
// data, so the app fills `{address}` from `MerchantInfo.membershipChangesEmail`
// (support@lifepass.is), the address every other refusal names. iOS 3.4.0
// is set to print the same address (the coordinator's decision, 22 Dec 2026),
// so tables regenerated from iOS say the same.
//
// THE WORDS ARE THE WEBSITE'S, word for word (monorepo origin/main
// 12138130b), except `plans.np.none_on_sale`, which is new and waits for the
// owner's OK, and two Icelandic details settled for both apps on 22 Dec 2026:
// `plans.np.legal` quotes the button „like this“, as Icelandic does, and
// `plans.np.legal_links`, a line of its own under that sentence, names the
// documents in the nominative ("Skilmálar og persónuverndarstefna"; inside
// the website's sentence they are objects, "skilmála og
// persónuverndarstefnu"):
//   plans.np.under_price ... plans.np.value.none   plansCopy.newPackages / plansCopy.rows
//                                                  (components/plans/plans-copy.ts, the card)
//   plans.np.legal, plans.np.legal_links            plansCopy.modalLegalStart/End, legal links
//   plans.np.withdrawal                             plansCopy.membershipWithdrawal
//   plans.np.start_today                            COMMITMENT_DISCLOSURE_COPY.startNow
//                                                  (lib/commitment-disclosure.ts)
//   plans.np.err.*                                  plansCopy.newPackages.errors and the
//                                                  checkout errors (alreadySubscribed, ...)
//   plans.np.faq.*, plans.np.info.*                 the FAQ's generated answers
//                                                  (components/faq/faq-packages.ts)
//   consent.group_own_new_plan                      groupOwnNoVisit (activity-booking-launcher.tsx)
//   consent.surcharge_boutique_day_visit            surchargeBoutiqueDayVisit
//                                                  (booking-charge-disclosure.ts)
//   consent.walkin_*                                scanner.charge.* (common.{en,is}.json)
//   usage.np.*, account.np.*                        customerCopy dashboard and cancel words
//                                                  (components/customer/customer-data.ts) and
//                                                  common.subscription.cancel.trialCancelled
//
// The rules for a pack are in ./pack.ts.
import { definePack } from './pack';

export default definePack({
  en: {
    // The card (plans-copy.ts newPackages and rows).
    'plans.np.under_price': 'per month, cancel any month',
    'plans.np.row.visits': 'Visits',
    'plans.np.value.per_month': '{count}/mo',
    'plans.np.row.per_day': 'Per-day limit',
    'plans.np.value.per_day': '{count}/day',
    'plans.np.row.every_day': 'Gym, pool or studio',
    'plans.np.value.every_day': 'Every day',
    'plans.np.row.everything_in_daily': 'Everything in Daily',
    'plans.np.value.included': 'Included',
    'plans.np.row.boutique': 'Boutique classes',
    'plans.np.row.lagoons': 'Lagoons',
    'plans.np.value.member_prices': 'Member prices',
    'plans.np.row.guest': 'Guest',
    'plans.np.value.guest': '{count} free a week',
    'plans.np.row.open_bookings': 'Open bookings',
    'plans.np.row.priority_booking': 'Priority booking',
    'plans.np.value.open_bookings': '{count} open bookings',
    'plans.np.row.commitment': 'Commitment',
    'plans.np.value.none': 'None',

    // NEW (owner's OK pending): the memberships tab when nothing is on sale.
    'plans.np.none_on_sale': 'No memberships are on sale right now. Memberships you already have still work.',

    // The payment sheet: the sentence that quotes the button (modalLegalStart/End), the Terms and Privacy links, the withdrawal line, the start-today box.
    'plans.np.legal':
      'By clicking "{button}" you accept the LifePass cancellation policy and terms and conditions, which then form part of your agreement with Sporta ehf.',
    'plans.np.legal_links': '[Terms]({terms}) and [Privacy Policy]({privacy})',
    'plans.np.withdrawal': 'You have a 14-day right of withdrawal (Terms 6.4).',
    'plans.np.start_today': 'I ask for my membership to start today (Terms 6.4).',
    'plans.np.err.start_today': 'Tick the box to start your membership today, then continue.',

    // Checkout's refusals of a membership.
    'plans.np.err.adult': 'A membership can only be bought by someone aged 18 or over.',
    'plans.np.err.plan_closed':
      'This package is closed to new members. If you already have it, nothing changes for you. Choose one of the packages below.',
    'plans.np.err.paused': "This package isn't on sale right now, and nothing has been charged.",
    'plans.np.err.not_yet_on_sale': "That package isn't on sale yet, and nothing has been charged.",
    'plans.np.err.kling_price':
      "This package can't be bought right now, and nothing has been charged. Please try again later or contact support@lifepass.is.",
    'plans.np.err.launch_unavailable':
      "We couldn't check which packages are on sale just now, and nothing has been charged. Try again in a moment.",
    'plans.np.err.has_membership':
      "You already have an active membership, so a second one can't be started. To change your membership, contact us at {address} and we'll sort it for you.",
    'plans.np.err.free_month': 'Your free month runs until {date}. You can choose a package after it ends.',
    'plans.np.err.payment_checked':
      "We're checking whether your last payment went through. You can choose a package as soon as we know.",
    'plans.np.err.code_month_only': 'This code applies to the month-to-month price only.',
    'plans.np.err.code_not_running': "Code {code} can't be used right now.",
    'plans.np.err.code_not_this_plan': 'Code {code} is for {packages} only.',

    // "How LifePass works" (the FAQ's generated answers, faq-packages.ts, split at the generator's own seams: a piece that follows another carries its own leading space or punctuation).
    'plans.np.faq.visits': '{name} gives you {visits} visits a month at any gym, studio or pool, up to {perDay} a day',
    'plans.np.faq.pools_count': '; pools count in the {visits}',
    'plans.np.faq.one_a_day': '{name} gives you one visit every day at any gym, studio or pool',
    'plans.np.faq.per_day': '{name} gives you {perDay} visits a day at any gym, studio or pool',
    'plans.np.faq.boutique': ' (up to {count} of them a month can be boutique classes with no studio fee)',
    'plans.np.faq.guest_single': 'a free guest pass each week',
    'plans.np.faq.guest_several': '{count} free guest passes each week',
    'plans.np.faq.lagoons_member': 'member prices at the lagoons',
    'plans.np.faq.plus': ', plus {extras}',
    'plans.np.faq.and': 'and',
    'plans.np.faq.lagoon_lead': 'On {names}, lagoons and premium venues are paid per visit and never use a visit.',
    'plans.np.faq.lagoon_standard.single': "{names} pays the venue's standard price",
    'plans.np.faq.lagoon_standard.several': "{names} pay the venue's standard price",
    'plans.np.faq.lagoon_member.single': '{names} pays the member price',
    'plans.np.faq.lagoon_member.several': '{names} pay the member price',
    'plans.np.info.inbundle_body':
      "Gyms, studios and pools are included in your package; each class at a boutique studio uses a visit plus the studio's fee; lagoons and premium venues are paid per visit at prices shown before you confirm.",
    'plans.np.info.premium_lead':
      'Premium venues are higher-cost experiences: geothermal lagoons, spas, recovery, and racquet clubs.',
    'plans.np.info.premium_tail':
      "Prices are set per activity, and the booking screen always shows the price before you confirm. If you have Base, Plus or Max, your package keeps its own rule: while you have monthly visits left, a premium visit uses one of them plus the standard surcharge, and after that you pay the venue's one-time visit price.",
    'plans.np.info.footer':
      'Month to month memberships can be cancelled any month and end at the end of the paid month. Visitor passes are prepaid visits with no subscription.',

    // Booking and walk-in charge lines on the new packages.
    'consent.group_own_new_plan': 'Your spot: {price}.',
    'consent.surcharge_boutique_day_visit':
      'This is a boutique studio: the booking uses your visit for that day plus a fee of {price}, charged when you confirm.',
    'consent.walkin_boutique_day_visit':
      "This is a boutique studio: checking in uses today's visit plus a fee of {price}, charged when you confirm.",
    'consent.walkin_premium_plan_price':
      'Lagoons and premium venues are paid per visit on your package: one visit here costs {price}, no visit used. Charged when you confirm.',

    // A member on a new package: visits (customer-data.ts dashboard).
    'usage.np.visits': 'Visits',
    'usage.np.visits_this_period': 'Visits this period',
    'usage.np.todays_visit': "Today's visit",
    'usage.np.available': 'Available',
    'usage.np.used': 'Used',
    'usage.np.resets_midnight': 'Resets at midnight',
    'usage.np.per_day.one': '{count} visit a day',
    'usage.np.per_day.many': '{count} visits a day',
    'usage.np.boutique': 'Boutique classes, no fee',

    // The term, and cancelling inside it or in a free trial (customer-data.ts; common.subscription.cancel.trialCancelled).
    'account.np.commitment_ends': 'Commitment ends {date}',
    'account.np.cancel_scheduled':
      'Cancellation scheduled: your subscription stays active and billed until {date}, then ends.',
    'account.np.cancel_in_term_body':
      "You're in your commitment period. Your subscription stays active and is billed until {date}, then ends. You won't be charged after that.",
    'account.np.cancel_in_term_support':
      'If a serious illness or injury, or pregnancy, stops you from training, or you move away from the area our network covers, we release you from the commitment from the end of the paid month: contact support@lifepass.is before you cancel (Terms 6.6).',
    'account.np.cancel_in_term_terms': 'See section 6 of our Terms.',
    'account.np.cancel_in_term_button': 'Cancel at end of term',
    'account.np.cancel_trial_title': 'Cancel your free trial?',
    'account.np.cancel_trial_body': "Your trial ends now and you won't be charged.",
    'account.np.cancel_trial_button': 'Cancel free trial',
    'account.np.cancel_trial_keep': 'Keep my trial',
    'account.np.trial_cancelled': 'Trial cancelled. You were never charged.',
  },
  is: {
    'plans.np.under_price': 'á mánuði, uppsegjanlegt hvenær sem er',
    'plans.np.row.visits': 'Heimsóknir',
    'plans.np.value.per_month': '{count}/mán',
    'plans.np.row.per_day': 'Hámark á dag',
    'plans.np.value.per_day': '{count}/dag',
    'plans.np.row.every_day': 'Rækt, sundlaug eða stúdíó',
    'plans.np.value.every_day': 'Alla daga',
    'plans.np.row.everything_in_daily': 'Allt sem fylgir Daily',
    'plans.np.value.included': 'Innifalið',
    'plans.np.row.boutique': 'Boutique-tímar',
    'plans.np.row.lagoons': 'Lón',
    'plans.np.value.member_prices': 'Meðlimaverð',
    'plans.np.row.guest': 'Gestaheimsókn',
    'plans.np.value.guest': '{count} frí á viku',
    'plans.np.row.open_bookings': 'Opnar bókanir',
    'plans.np.row.priority_booking': 'Forgangsbókun',
    'plans.np.value.open_bookings': '{count} opnar bókanir',
    'plans.np.row.commitment': 'Binding',
    'plans.np.value.none': 'Engin',
    'plans.np.none_on_sale': 'Engar áskriftir eru til sölu eins og er. Áskriftir sem þú ert nú þegar með gilda áfram.',
    'plans.np.legal':
      'Með því að smella á „{button}“ samþykkir þú afpöntunarstefnu og söluskilmála LifePass, sem þar með verða hluti af samningi þínum við Sporta ehf.',
    'plans.np.legal_links': '[Skilmálar]({terms}) og [persónuverndarstefna]({privacy})',
    'plans.np.withdrawal': 'Þú hefur 14 daga rétt til að falla frá samningi (sjá lið 6.4 í skilmálum).',
    'plans.np.start_today': 'Ég óska eftir að áskriftin hefjist í dag (sjá lið 6.4 í skilmálum).',
    'plans.np.err.start_today': 'Hakaðu í reitinn til að hefja áskriftina í dag og haltu svo áfram.',
    'plans.np.err.adult': 'Aðeins þeir sem hafa náð 18 ára aldri geta keypt áskrift.',
    'plans.np.err.plan_closed':
      'Þessi pakki er lokaður nýjum meðlimum. Ef þú ert með hann breytist ekkert hjá þér. Veldu einn af pökkunum hér fyrir neðan.',
    'plans.np.err.paused': 'Þessi pakki er ekki í sölu eins og er og ekkert hefur verið gjaldfært.',
    'plans.np.err.not_yet_on_sale': 'Sá pakki er ekki kominn í sölu og ekkert hefur verið gjaldfært.',
    'plans.np.err.kling_price':
      'Ekki er hægt að kaupa þennan pakka eins og er og ekkert hefur verið gjaldfært. Reyndu aftur síðar eða hafðu samband við support@lifepass.is.',
    'plans.np.err.launch_unavailable':
      'Ekki tókst að athuga hvaða pakkar eru í sölu og ekkert hefur verið gjaldfært. Reyndu aftur eftir smástund.',
    'plans.np.err.has_membership':
      'Þú ert nú þegar með virka áskrift og því er ekki hægt að hefja aðra. Til að breyta áskriftinni hafðu samband við {address} og við reddum því.',
    'plans.np.err.free_month': 'Ókeypis mánuðurinn þinn gildir til {date}. Þú getur valið pakka þegar honum lýkur.',
    'plans.np.err.payment_checked':
      'Við erum að kanna hvort síðasta greiðslan þín hafi farið í gegn. Þú getur valið pakka um leið og við vitum meira.',
    'plans.np.err.code_month_only': 'Þessi kóði gildir aðeins um verðið mánuð í senn.',
    'plans.np.err.code_not_running': 'Kóðinn {code} gildir ekki núna.',
    'plans.np.err.code_not_this_plan': 'Kóðinn {code} gildir aðeins fyrir {packages}.',
    'plans.np.faq.visits':
      '{name} gefur þér {visits} heimsóknir á mánuði í hvaða rækt, stúdíó eða sundlaug sem er, allt að {perDay} á dag',
    'plans.np.faq.pools_count': '; sundferðir teljast með í þessum {visits}',
    'plans.np.faq.one_a_day': '{name} gefur þér eina heimsókn á hverjum degi í hvaða rækt, stúdíó eða sundlaug sem er',
    'plans.np.faq.per_day': '{name} gefur þér {perDay} heimsóknir á dag í hvaða rækt, stúdíó eða sundlaug sem er',
    'plans.np.faq.boutique': ' (allt að {count} af þeim á mánuði mega vera boutique-tímar án stúdíógjalds)',
    'plans.np.faq.guest_single': 'eina fría gestaheimsókn í hverri viku',
    'plans.np.faq.guest_several': '{count} fríar gestaheimsóknir í hverri viku',
    'plans.np.faq.lagoons_member': 'meðlimaverð í lónunum',
    'plans.np.faq.plus': ', og auk þess {extras}',
    'plans.np.faq.and': 'og',
    'plans.np.faq.lagoon_lead':
      'Á {names} er greitt fyrir hverja heimsókn í lón og á premium-staði, og hún dregst aldrei frá heimsóknum pakkans.',
    'plans.np.faq.lagoon_standard.single': '{names} greiðir almennt verð staðarins',
    'plans.np.faq.lagoon_standard.several': '{names} greiða almennt verð staðarins',
    'plans.np.faq.lagoon_member.single': '{names} greiðir meðlimaverð',
    'plans.np.faq.lagoon_member.several': '{names} greiða meðlimaverð',
    'plans.np.info.inbundle_body':
      'Ræktir, stúdíó og sundlaugar eru innifalin í pakkanum þínum; hver tími í boutique-stúdíói notar heimsókn og gjald stúdíósins bætist við; lón og premium-staðir eru greidd fyrir hverja heimsókn á verði sem birtist áður en þú staðfestir.',
    'plans.np.info.premium_lead':
      'Lúxusstaðir eru dýrari upplifanir: jarðhitalón, heilsulindir, endurheimt og spaðaíþróttir.',
    'plans.np.info.premium_tail':
      'Verð eru ákveðin fyrir hverja virkni og bókunarskjárinn sýnir alltaf verðið áður en þú staðfestir. Ef þú ert með Base, Plus eða Max gildir regla pakkans þíns áfram: á meðan þú átt mánaðarheimsóknir notar lúxusheimsókn eina þeirra auk hefðbundins álags, og eftir það greiðirðu verð stakrar heimsóknar staðarins.',
    'plans.np.info.footer':
      'Áskrift mánuð í senn má segja upp hvenær sem er og henni lýkur í lok greidds mánaðar. Gestapassar eru fyrirframgreiddar heimsóknir án áskriftar.',
    'consent.group_own_new_plan': 'Þitt sæti: {price}.',
    'consent.surcharge_boutique_day_visit':
      'Þetta er boutique-stúdíó: bókunin notar heimsókn þess dags auk {price} gjalds, sem er greitt þegar þú staðfestir.',
    'consent.walkin_boutique_day_visit':
      'Þetta er boutique-stúdíó: innskráningin notar heimsókn dagsins auk {price} gjalds, sem er greitt þegar þú staðfestir.',
    'consent.walkin_premium_plan_price':
      'Lón og lúxusstaðir eru greidd fyrir hverja heimsókn á pakkanum þínum: ein heimsókn hér kostar {price} og notar enga heimsókn. Greitt þegar þú staðfestir.',
    'usage.np.visits': 'Heimsóknir',
    'usage.np.visits_this_period': 'Heimsóknir á tímabilinu',
    'usage.np.todays_visit': 'Heimsókn dagsins',
    'usage.np.available': 'Laus',
    'usage.np.used': 'Notuð',
    'usage.np.resets_midnight': 'Endurnýjast á miðnætti',
    'usage.np.per_day.one': '{count} heimsókn á dag',
    'usage.np.per_day.many': '{count} heimsóknir á dag',
    'usage.np.boutique': 'Boutique-tímar án gjalds',
    'account.np.commitment_ends': 'Binditímanum lýkur {date}',
    'account.np.cancel_scheduled': 'Uppsögn skráð: áskriftin er virk og innheimt til {date} og lýkur þá.',
    'account.np.cancel_in_term_body':
      'Þú ert á binditíma. Áskriftin er virk og innheimt til {date}, og lýkur þá. Þú verður ekki rukkuð/aður eftir það.',
    'account.np.cancel_in_term_support':
      'Ef alvarleg veikindi eða meiðsli, eða meðganga, koma í veg fyrir að þú getir æft, eða þú flytur út fyrir það svæði sem netið okkar nær til, leysum við þig undan binditímanum frá lokum greidds mánaðar: hafðu samband við support@lifepass.is áður en þú segir upp (grein 6.6 í skilmálum).',
    'account.np.cancel_in_term_terms': 'Sjá 6. lið skilmálanna.',
    'account.np.cancel_in_term_button': 'Segja upp við lok binditíma',
    'account.np.cancel_trial_title': 'Hætta við fría prufutímann?',
    'account.np.cancel_trial_body': 'Prufutímanum lýkur strax og kortið þitt er ekki skuldfært.',
    'account.np.cancel_trial_button': 'Hætta við prufutímann',
    'account.np.cancel_trial_keep': 'Halda prufutímanum',
    'account.np.trial_cancelled': 'Prufuáskrift felld niður. Ekkert var skuldfært.',
  },
});
