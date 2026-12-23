# LifePass for Android 3.2.0

**Why 3.2.0.** Since 21 December 2026 lifepass.is sells the new packages
(LifePass 6, Daily and Black) and Base, Plus and Max are closed to new
members. Android 3.1.0 knows only Base, Plus and Max: its plans screen shows
them without a price and every purchase ends in "This pass isn't on sale
right now". 3.2.0 sells the new packages the way the app already sells
packages. The owner's words (22 Dec 2026): "Whatever way we sell packages on
the app now we continue with just the new packages", "if the venue has more
than one to book then it should just scroll down", "Yes both apps should go
up asap".

**Branch:** `feat/new-packages-app` in `lifepass-android`, from `origin/main`
`9872dbd` (the live 3.1.0). `app.json` and `package.json` say **3.2.0**. The
versionCode is not in the repo: EAS keeps it remotely and adds one on every
production build (`eas.json`: `appVersionSource: remote`, `autoIncrement:
true`). The live build is 101, so the next production build is 102 if EAS's
counter still stands at 101; check with `eas build:version:get -p android`
before building. Nothing has been built on EAS, uploaded or submitted.

## 1. What changes for members

**Plans.** The Memberships tab shows LifePass 6, Daily and Black from the
live catalogue (`GET /catalog/plans`, `membershipPlans`), in the server's
order, with the server's names and prices, Daily marked "Most popular" and
selected. Each card is the website's card: the price, "per month, cancel any
month", rows built from the package's rules (what Black adds to Daily in
bold) and the eID line. Only the month-to-month option is sold in the app:
12 months and 2 years are bought on the website only (their disclosure is
the website's to show), there is no free trial in the app, and no offer or
code is promoted. The visitor passes are unchanged (the Studio Day Pass, off
sale since 28 October, is now left out of the list shown without a
catalogue, as the Pool Day Pass already was).

What the tab shows by catalogue state: the new cards while they are listed;
today's Base, Plus and Max while only those are listed (before a launch, or
after staff take the new packages off sale); "No memberships are on sale
right now..." when nothing is; a spinner until the catalogue answers; and if
the read fails, why (offline, network, our side) with "Try again". Never the
closed Base, Plus and Max when the catalogue cannot be read.

**Buying.** The same steps as today: the card, Continue, Icelandic eID first
when the member is not verified, the payment sheet ("Payment card on file",
the discount-code box), Kling's page inside the app. For a new package the
sheet opens at full height and also shows, in the website's words:
- the sentence that quotes the button, *By clicking "Continue to payment"
  you accept the LifePass cancellation policy and terms and conditions,
  which then form part of your agreement with Sporta ehf.* (in Icelandic
  the button is quoted „Áfram í greiðslu“), with links to the Terms and the
  Privacy Policy under it, in the member's language (the Icelandic line
  reads "Skilmálar og persónuverndarstefna"); optional, see section 5;
- "You have a 14-day right of withdrawal (Terms 6.4).";
- right above Continue to payment, the box "I ask for my membership to
  start today (Terms 6.4).", unticked every time the sheet opens and locked
  while the purchase is being sent.

Continue waits for the tick; the request then carries `immediateStart: true`
(the server refuses a new package without it). No `commitment`, `trial` or
offer field is ever sent.

**Refusals in the website's words**: under 18 (never sends the member to
eID), a package closed, paused or not yet on sale (the catalogue is read
again), "Tick the box", a Kling price problem, "couldn't check which
packages are on sale", a membership already held (its sentence names
support@lifepass.is, in both apps; with its free-month and payment-check
variants), and the code refusals under the code box. The legal stamps sent
with every purchase are now Terms `2026-12-v16` and Privacy `2026-12-v29`:
what lifepass.is/terms and /privacy served when read at 07:43 UTC on 23
December 2026 (Terms live since web PR #548 at 20:55 UTC on 22 December,
Privacy since web PR #551 at 07:38 UTC on 23 December). The
coordinator reads them again right before the upload (section 3).

**Members who bought a new package on the website** see what is true of it:
LifePass 6 "Visits 3 of 6"; Daily and Black "Visits this period", today's
visit (available or used) and never the computed monthly number the server
sends older apps; "Change plan" says "Visits 6/mo" or "Every day"; a
12-month or 2-year term shows "Commitment ends {date}", a cancel inside the
term says it stays active and billed to the term's end; the cancel dialog
inside a term and for a free trial uses the website's words, and a free
trial's cancel row reads "Cancel free trial" (the website's label), never
"Keep until end of period". "How LifePass works" and "How visits work" use
the website's questions page, generated from the same catalogue. At a lagoon
or premium venue a group's own place reads "Your spot: {price}." on a new
package, and a boutique class on Daily or Black says it uses that day's
visit plus the studio's fee.

**Venue page.** "Book a class" beside "Scan QR" opens the booking straight
away when a venue has only one thing to book, as a tap on its row does; with
two or more it scrolls to the list as before. On 22 Dec every walk-in venue
with something bookable had exactly one, so everywhere the button appears it
now opens the booking.

**Coach.** The free Coach's "Get a membership" button opens the app's
Memberships tab. Since 21 December the server answers it with
`action: "web"` and lifepass.is/plans (built for apps that could only sell
the closed Base, Plus and Max), and 3.1.0 opens that page, which also sells
the trial and the 12-month and 2-year terms. This build sells the packages
itself, so it opens its own tab for that answer too.

## 2. Release notes for Play (owner approves the words)

The same three lines as iOS 3.4.0's What's New (lifepass-ios
`RELEASE-3.4.0.md`), so the owner approves one set; new sentences, and the
Icelandic needs a native read.

English, between `<en-GB>` and `</en-GB>`:

```
• Choose LifePass 6, Daily or Black in the app, paid month to month
• Book a class opens the booking straight away when a venue has only one thing to book
• Members on the new packages see their visits and their commitment the right way
```

Icelandic, between `<is-IS>` and `</is-IS>`:

```
• Veldu LifePass 6, Daily eða Black í appinu, greitt mánuð í senn
• „Bóka tíma“ opnar bókunina beint þegar aðeins eitt er hægt að bóka á staðnum
• Meðlimir á nýju pökkunum sjá nú réttar upplýsingar um heimsóknir og binditíma
```

The Play description's "No commitment, cancel anytime." stays true for the
month-to-month memberships the app sells: no listing change is needed.

## 3. Before building and after the rollout

1. Legal stamps: this build stamps Terms `2026-12-v16` and Privacy
   `2026-12-v29` (`src/config/merchantInfo.ts`), read on the live
   www.lifepass.is/terms and /privacy ("Version 2026-12-vNN") at 07:43 UTC
   on 23 December 2026. **The coordinator reads both pages again right
   before the upload.** If either has moved, change the two values, their header
   comment and the tests that pin them (`merchantInfo.test.ts`,
   `planCheckout.test.ts`, `companyPlans.test.ts`, `PaymentSheet.test.tsx`)
   to what the pages serve then, and run those tests.
2. versionCode above 101 (section above), then build and submit as in
   `RELEASE-3.1.0-android.md` sections 4 and 5. For the review notes: if
   the review account holds a membership (the App Store's review account
   holds a complimentary Base membership until 2027-03-16), a purchase there
   ends in "You already have an active membership..." by design.
3. After a 100% rollout, set `APP_LATEST_VERSION_ANDROID=3.2.0` on Vercel
   Production so 3.1.0 phones are told a new version is available. Blocking
   3.1.0 (`APP_MIN_VERSION_ANDROID`) is the owner's call.
4. Web follow-up (coordinator): docs/05 and docs/03 say no released app can
   sell the new packages; update them once this version is live.
5. The API contract the tests check requests against,
   `test/contract/openapi.json`, is left as it is (0.34.0, as on main). When
   this build was made the web repo's `openapi.yaml` (0.69.0, origin/main
   83016d7) did not parse, so `scripts/vendor-openapi.mjs` could not copy
   it; the coordinator got it fixed in the web repo (PR #549, live 21:35 UTC
   on 22 Dec). The review checked the new `immediateStart` field against the
   0.67.0 contract in a scratch copy and every affected suite passed. Copying
   the contract again is the coordinator's step, with the full suite after
   it.

## 4. Matching iOS 3.4.0

Both builds come from one spec and use the same string keys and words
(`src/i18n/android/NEWPKG-1.ts`; iOS `Localization.swift`). After the
review of 22 December these points are settled the same way in both apps;
the coordinator is giving iOS 3.4.0 the same changes:

1. **The address in "You already have an active membership..."**
   (`plans.np.err.has_membership`): support@lifepass.is in both apps
   (`MerchantInfo.membershipChangesEmail` here), the address every other
   refusal names. The website's own sentence names another address.
2. **"How LifePass works" before the catalogue has answered, or when it
   failed.** The old Base, Plus and Max sheet only while the catalogue lists
   those tiers and no new package. With no catalogue, or nothing on sale,
   only the answers that need none (the in-bundle answer, the premium answer
   without the lagoon rule, and the month-to-month footer). With the new
   packages listed both apps show the same sheet.
3. **The Coach's "Get a membership"** opens the app's Memberships tab, also
   when the server answers `action: "web"`.
4. **A free trial's cancel row** reads "Cancel free trial" / "Hætta við
   prufutímann", the website's label.
5. **The start-today box** takes no taps while the purchase is being sent
   (Android did this already; now pinned by a test).
6. **The Icelandic link line** under the legal sentence reads "Skilmálar og
   persónuverndarstefna", and the sentence quotes the button as „Áfram í
   greiðslu“.

## 5. Optional items built to match iOS (the owner can turn them down)

The spec made these optional. They are in this build because iOS 3.4.0 has
them and the two apps should match; if the owner turns one down, it comes
out of both apps.

- **The legal sentence with Terms and Privacy links** in the payment sheet
  of a new package: *By clicking "Continue to payment" you accept the
  LifePass cancellation policy and terms and conditions, which then form
  part of your agreement with Sporta ehf.*, then links to the Terms and the
  Privacy Policy in the member's language (`PaymentSheet.tsx`). Before this
  release the app showed no Terms link at purchase.
- **Black's boutique-class lane on Plan & usage**: "Boutique classes, no
  fee", used of the month's free classes, with its reset date
  (`PlanUsageScreen.tsx`, `usage.lane.boutique`).

## 6. Not in this release

The onboarding slide's "premium spots add a small surcharge" (owner-pinned
copy, his call), the "workout plan and meal log" card row, Black's
free-guest lane on Plan & usage, the LifePass 6 out-of-visits wording, and
the `plan-rules` feature header (the server keeps sending the shapes the
released apps read).

Left as it was, for the coordinator or the owner: when the server says an
account may start a free trial, the Plan tab's "Try it free" still opens the
website's trial page (lifepass.is/{language}/plans?trial=1), as in 3.1.0.
The app sells no trial, and the spec keeps existing links as they are.
