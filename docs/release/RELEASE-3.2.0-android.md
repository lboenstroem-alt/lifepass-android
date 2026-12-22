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
sheet also shows, in the website's words, "You have a 14-day right of
withdrawal (Terms 6.4)." and, right above Continue to payment, the box "I
ask for my membership to start today (Terms 6.4).", unticked every time the
sheet opens. Continue waits for the tick; the request then carries
`immediateStart: true` (the server refuses a new package without it). No
`commitment`, `trial` or offer field is ever sent.

**Refusals in the website's words**: under 18 (never sends the member to
eID), a package closed, paused or not yet on sale (the catalogue is read
again), "Tick the box", a Kling price problem, "couldn't check which
packages are on sale", a membership already held (with its free-month and
payment-check variants), and the code refusals under the code box. The
legal stamps sent with every purchase are now Terms `2026-12-v15` and
Privacy `2026-12-v27`, what lifepass.is serves since 21 December.

**Members who bought a new package on the website** see what is true of it:
LifePass 6 "Visits 3 of 6"; Daily and Black "Visits this period", today's
visit (available or used) and never the computed monthly number the server
sends older apps; "Change plan" says "Visits 6/mo" or "Every day"; a
12-month or 2-year term shows "Commitment ends {date}", a cancel inside the
term says it stays active and billed to the term's end; the cancel dialog
inside a term and for a free trial uses the website's words. "How LifePass
works" and "How visits work" use the website's questions page, generated from
the same catalogue. At a lagoon or premium venue a group's own place reads
"Your spot: {price}." on a new package, and a boutique class on Daily or
Black says it uses that day's visit plus the studio's fee.

**Venue page.** "Book a class" beside "Scan QR" opens the booking of the one
class a venue has, as a tap on its row does; with two or more it scrolls to
the list as before. On 22 Dec every walk-in venue with something bookable had
exactly one class, so everywhere the button appears it now opens the booking.

## 2. Release notes for Play (owner approves the words)

English, between `<en-GB>` and `</en-GB>`:

```
• The new packages are here: LifePass 6, Daily and Black, month to month
• "Book a class" opens the class straight away when a venue has only one
• On a new package, your visits and commitment show as they do on lifepass.is
```

Icelandic, between `<is-IS>` and `</is-IS>`:

```
• Nýju pakkarnir eru komnir: LifePass 6, Daily og Black, mánuð í senn
• „Bóka tíma“ opnar tímann beint þegar staðurinn er aðeins með einn tíma
• Á nýju pökkunum sérðu heimsóknirnar þínar og binditímann eins og á lifepass.is
```

The Play description's "No commitment, cancel anytime." stays true for the
month-to-month memberships the app sells: no listing change is needed.

## 3. Before building and after the rollout

1. On the day of the build, check that lifepass.is/terms and /privacy still
   serve `2026-12-v15` and `2026-12-v27` (`src/config/merchantInfo.ts`); if
   either moved, stamp what they serve then.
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

## 4. Not in this release

The onboarding slide's "premium spots add a small surcharge" (owner-pinned
copy, his call), the optional legal sentence with Terms and Privacy links in
the payment sheet, the "workout plan and meal log" card row, Black's
boutique-class and free-guest lanes on Plan & usage, the LifePass 6
out-of-visits wording, and the `plan-rules` feature header (the server keeps
sending the shapes the released apps read).
