/**
 * The legal versions this build stamps on every checkout and co-pay
 * activation: the port of iOS MerchantInfoTests.
 *
 * Terms 2026-12-v16 (served since 22 December 2026 20:55 UTC: the new
 * packages' Terms with the stamp card added) and Privacy 2026-12-v29 (served
 * since 23 December 2026 07:38 UTC) are what lifepass.is serves; read on the
 * live pages at 07:43 UTC on 23 December 2026. The health
 * CONSENT text is deliberately untouched: a new consent version would cancel
 * every member's consent at once.
 */
import { lookup } from '../../i18n';
import { MerchantInfo, webCheckoutURL } from '../merchantInfo';

describe('MerchantInfo', () => {
  it('the privacy policy version is the one lifepass.is serves since 22 December 2026', () => {
    expect(MerchantInfo.privacyVersion).toBe('2026-12-v29');
  });

  it('the terms are the new packages\' edition with the stamp card', () => {
    expect(MerchantInfo.termsVersion).toBe('2026-12-v16');
  });

  it('the consent text still promises what the target weight relies on', () => {
    expect(lookup('healthconsent.store.goals', 'en')).toBe('Your goals and plan answers');
    expect(lookup('healthconsent.ai.never_numbers', 'en')).toBe(
      'Never your exact weight, height or age, only ranges such as 25 to 34',
    );
  });

  it('names the merchant as the registry and the receipts do', () => {
    expect(MerchantInfo.legalName).toBe('Sporta ehf.');
    expect(MerchantInfo.email).toBe('Contact@sport-a.com');
    expect(MerchantInfo.membershipChangesEmail).toBe('support@lifepass.is');
    expect(MerchantInfo.fullAddress).toBe(`${MerchantInfo.streetAddress}, ${MerchantInfo.cityLine}`);
    expect(MerchantInfo.termsURL).toBe('https://lifepass.is/terms');
    expect(MerchantInfo.privacyURL).toBe('https://lifepass.is/privacy');
    expect(MerchantInfo.accountDeletionURL).toBe('https://www.lifepass.is/profile');
    expect(MerchantInfo.currency).toBe('ISK');
    expect(MerchantInfo.inAppKlingCheckout).toBe(true);
  });

  it('the web checkout carries ?promo only when there is a code', () => {
    expect(webCheckoutURL('plan-plus')).toBe('https://www.lifepass.is/plans?completePurchase=plan-plus');
    expect(webCheckoutURL('plan-plus', '')).toBe('https://www.lifepass.is/plans?completePurchase=plan-plus');
    expect(webCheckoutURL('plan-plus', null)).toBe('https://www.lifepass.is/plans?completePurchase=plan-plus');
    expect(webCheckoutURL('pass-explorer', 'PARTNER10')).toBe(
      'https://www.lifepass.is/plans?completePurchase=pass-explorer&promo=PARTNER10',
    );
  });
});
