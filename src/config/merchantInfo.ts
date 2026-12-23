/**
 * Who sells LifePass, and which legal texts a purchase is agreed under: the
 * Android port of iOS `MerchantInfo` (Config/MerchantInfo.swift).
 *
 * Icelandic and EU webshop rules require the payment confirmation to name the
 * merchant (legal name, address, contact), the currency, the terms of sale and
 * the privacy policy. Every checkout surface reads these values from here
 * rather than writing its own, so one edit reaches all of them.
 *
 * THE VERSIONS ARE DISPUTE EVIDENCE. `termsVersion` and `privacyVersion` are
 * stamped on every checkout session and co-pay activation
 * (`terms.termsVersion` / `terms.privacyVersion` on
 * `POST /payments/checkout-sessions` and `POST /company-plans/activate`) and
 * stored on the `terms_acceptances` row, so the server can later prove which
 * document a member agreed to. They must equal what lifepass.is serves
 * (`apps/web/src/lib/legal-versions.ts`) and what iOS stamps. The server
 * stores the string as given and checks it against nothing, so before every
 * Android release check that lifepass.is/terms and lifepass.is/privacy show
 * these versions.
 *
 * - Terms 2026-12-v16: the Terms of the new packages (LifePass 6, Daily and
 *   Black, sold since 21 December 2026) with the stamp card added (4.4.1),
 *   served by lifepass.is since 22 December 2026 20:55 UTC (web PR #548).
 *   Every version since 2026-07-v1 keeps the card-on-file mandate.
 * - Privacy 2026-12-v29: the offers box on purchases made without signing
 *   in, served since 23 December 2026 07:38 UTC (web PR #551).
 * Read on the live /terms and /privacy at 07:43 UTC on 23 December 2026;
 * check again right before this build is uploaded, and stamp what they
 * serve then.
 */

export const MerchantInfo = {
  /** Full legal entity name, as in the company registry. */
  legalName: 'Sporta ehf.',
  /** The company's registration number (kennitala), public in the registry. */
  kennitala: '580524-0660',
  streetAddress: 'Hverfisgata 88',
  cityLine: '101 Reykjavík, Iceland',
  /** Full address on one line (receipts). */
  fullAddress: 'Hverfisgata 88, 101 Reykjavík, Iceland',
  /** Customer support (used in the confirm-timeout copy and the receipts contact). */
  email: 'Contact@sport-a.com',
  /**
   * Where a member writes to change their membership, filled into the app's
   * copy of the website's sentence (`plans.np.err.has_membership`, from
   * `plansCopy.alreadySubscribedError`). The website prints a person's own
   * address there; this repository is public and keeps no personal data, so
   * the app names the support address every other refusal names
   * (`REFUSAL_SUPPORT_URL`). iOS 3.4.0 is set to print the same address (the
   * coordinator's decision, 22 Dec 2026); a change is this one value here.
   */
  membershipChangesEmail: 'support@lifepass.is',
  /** Terms of sale and cancellation policy: one document covers both. */
  termsURL: 'https://lifepass.is/terms',
  privacyURL: 'https://lifepass.is/privacy',
  /** The web account page, where the same deletion control lives (the in-app sheet is ACCT-4's). */
  accountDeletionURL: 'https://www.lifepass.is/profile',
  /** Transaction currency (ISO 4217). */
  currency: 'ISK',
  /**
   * In-app hosted checkout (true) or the web-first fallback
   * (`webCheckoutURL`). An initial purchase is fulfilled by a verified pull
   * on return (`POST /payments/checkout-sessions/confirm`); false is the
   * escape hatch if the in-app rail ever has to be switched off.
   */
  inAppKlingCheckout: true,
  /** Terms version stamped with every checkout and co-pay activation. */
  termsVersion: '2026-12-v16',
  /** Privacy policy version stamped beside it. */
  privacyVersion: '2026-12-v29',
} as const;

/**
 * The Terms in the member's language: the Icelandic page for an Icelandic
 * reader (iOS `MerchantInfo.termsURL(language:)`), linked beside the new
 * packages' Continue to payment.
 */
export function termsUrlFor(lang: 'en' | 'is'): string {
  return lang === 'is' ? 'https://www.lifepass.is/is/terms' : MerchantInfo.termsURL;
}

/** The Privacy Policy in the member's language (iOS `MerchantInfo.privacyURL(language:)`). */
export function privacyUrlFor(lang: 'en' | 'is'): string {
  return lang === 'is' ? 'https://www.lifepass.is/is/privacy' : MerchantInfo.privacyURL;
}

/**
 * The web plans page with the app's product preselected, for the web-first
 * fallback checkout. A partner discount code (already normalised) rides as
 * `?promo=` only when there is one.
 */
export function webCheckoutURL(productSlug: string, promotionCode?: string | null): string {
  let url = `https://www.lifepass.is/plans?completePurchase=${encodeURIComponent(productSlug)}`;
  if (promotionCode) url += `&promo=${encodeURIComponent(promotionCode)}`;
  return url;
}
