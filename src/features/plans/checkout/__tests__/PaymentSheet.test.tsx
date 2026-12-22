/**
 * The checkout on the Plans screen, through the real screen in a native
 * stack (iOS PlansView's payment sheet, 2.5.2 and 2.5.5): the mandate and the
 * save-card switch per plan, the code box and its refusals (kept open, read
 * out, Clear code), the synchronous double-tap guard, the sheet held while
 * the checkout is created, the order of what follows its close (the page,
 * "Confirming your payment…", the welcome; the payment alert with its next
 * step; the Kenni sheet with the code kept), and the overlay's escape hatch.
 *
 * The stub server answers every call; the Custom Tab is a mock.
 */
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';
import { api, Reply } from '@test/server';
import * as ReactNative from 'react-native';
import { AccessibilityInfo, DeviceEventEmitter, View } from 'react-native';

import { decodeProfile } from '../../../../api/profile';
import { stubApiClientPerTest } from '../../../../api/testing';
import { bottomSheetMock } from '../../../../components/ui/testing/bottomSheetMock';
import { DialogHost } from '../../../../components/ui/Dialog';
import { setCurrentLanguage, translate } from '../../../../i18n';
import type { RootModalProps, RootRoutes } from '../../../../navigation/types';
import { freshPaymentsPerTest, usageJSON } from '../../../../payments/__tests__/paymentsHarness';
import { useAppStore } from '../../../../stores/appStore';
import { MEMBER_A, profileJSON } from '../../../../stores/__tests__/storeHarness';
import { openKenniSheet, type KenniSheetOptions } from '../../../kenni';
import { resetPlanCatalog } from '../../catalogStore';
import { resetPlanChecksForTests } from '../checkoutModel';
import PlansView from '../../PlansView';
import { CATALOGUE_WITHOUT_POOL, PRODUCTION_CATALOGUE } from '../../__tests__/fixtures';

jest.mock('@gorhom/bottom-sheet', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('../../../../components/ui/testing/bottomSheetMock').bottomSheetModule,
);
jest.mock('expo-asset', () => jest.requireActual('expo/node_modules/expo-asset'), { virtual: true });
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('../../../kenni', () => ({ openKenniSheet: jest.fn() }));

stubApiClientPerTest();
freshPaymentsPerTest();
// Each case drives the whole Plans screen in a native stack: on a busy
// machine (the full suite runs its workers in parallel) 5 s is too tight.
jest.setTimeout(20_000);

const openKenni = jest.mocked(openKenniSheet);
const openPage = jest.mocked(WebBrowser.openAuthSessionAsync);
const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);
const setFocus = jest.mocked(AccessibilityInfo.setAccessibilityFocus);
const en = (key: string, params?: Record<string, string | number>) => translate(key, 'en', params);
const is = (key: string, params?: Record<string, string | number>) => translate(key, 'is', params);

const Stack = createNativeStackNavigator<RootRoutes>();
const navigationRef = createNavigationContainerRef<RootRoutes>();
const currentRoute = () => navigationRef.getCurrentRoute()?.name;

const PASS_A = '11111111-1111-4111-8111-111111111111';
const OPENED = Reply.ok({ checkoutUrl: 'https://pay.kling.is/c/cs_1', externalSessionId: 'cs_1' }, 201);

function Underneath() {
  return <View testID="underneath" />;
}

function AccountStandIn() {
  return <View testID="account" />;
}

function signIn(verified = true, passes: string[] = []) {
  const json = profileJSON({ kennitalaVerified: verified, usage: usageJSON(passes.map((id) => ({ id }))) });
  useAppStore.setState({ isAuthenticated: true, isLoading: false, userId: MEMBER_A, profile: decodeProfile(json) });
  api.on('GET', '/profile', Reply.ok(json));
}

async function renderPlans(params?: RootModalProps<'Plans'>['route']['params']) {
  await render(
    <>
      <NavigationContainer
        ref={navigationRef}
        initialState={{ index: 1, routes: [{ name: 'Main' }, { name: 'Plans', params }] }}
      >
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={Underneath} />
          <Stack.Screen name="Plans" component={PlansView} options={{ presentation: 'modal' }} />
          {/* A refusal's "Manage membership" opens Account where Plans can reach it. */}
          <Stack.Screen name={'Account' as keyof RootRoutes} component={AccountStandIn} />
        </Stack.Navigator>
      </NavigationContainer>
      <DialogHost />
    </>,
  );
  await act(async () => undefined);
}

async function pressBack(): Promise<void> {
  await act(async () => {
    DeviceEventEmitter.emit('hardwareBackPress');
  });
}

const continueButton = () => screen.getByTestId('plans.continue');
const payButton = () => screen.getByTestId('plans.mandate.continue');
const codeBox = () => screen.getByTestId('plans.promo.input');
const sheetFor = (slug: string) => screen.queryByTestId(`plans.payment_sheet.${slug}`);
const checkouts = () => api.sentAll('/payments/checkout-sessions', 'POST');
const checkoutBody = (n = 0) => checkouts()[n].body as Record<string, unknown>;
const lastSheet = () => bottomSheetMock.latest();

beforeEach(() => {
  bottomSheetMock.reset();
  resetPlanCatalog();
  resetPlanChecksForTests();
  setCurrentLanguage('en');
  openKenni.mockReset();
  openPage.mockReset();
  announce.mockClear();
  setFocus.mockClear();
  signIn();
  api.on('GET', '/catalog/plans', Reply.ok(CATALOGUE_WITHOUT_POOL));
  api.on('GET', '/subscriptions', Reply.ok(null));
});

afterEach(() => setCurrentLanguage('en'));

describe('the payment sheet', () => {
  it('a pass: the full-height sheet with the pass mandate, the save-card switch ON and the pass hint; nothing sent yet', async () => {
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());

    expect(sheetFor('pass-adventurer')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: en('plans.mandate.title') })).toBeOnTheScreen();
    expect(screen.getByText(en('plans.mandate.pass'))).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: en('plans.mandate.save_card') })).toBeChecked();
    expect(screen.getByText(en('plans.promo.hint_pass'))).toBeOnTheScreen();
    expect(codeBox()).toHaveProp('placeholder', en('plans.promo.placeholder'));
    expect(codeBox()).toHaveProp('autoCapitalize', 'characters');
    expect(codeBox()).toHaveProp('autoCorrect', false);
    expect(codeBox()).toHaveProp('accessibilityLabel', en('plans.promo.label'));
    expect(screen.getByRole('button', { name: en('plans.mandate.continue') })).toBeOnTheScreen();
    expect(lastSheet()?.snapPoints).toEqual(['100%']);
    expect(checkouts()).toHaveLength(0);
  });

  it('a membership: the half-height sheet with the membership mandate, no switch, and the union hint', async () => {
    await renderPlans();
    await fireEvent.press(continueButton());
    expect(sheetFor('plan-plus')).toBeOnTheScreen();
    expect(screen.getByText(en('plans.mandate.subscription'))).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByText(en('plans.promo.hint'))).toBeOnTheScreen();
    expect(lastSheet()?.snapPoints).toEqual(['50%']);
  });

  it('the pass switch turned off sends saveCard:false; the next sheet has it back ON', async () => {
    answerAndReturn(Reply.problem(409, 'order_create_failed'));
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());
    await fireEvent.press(screen.getByRole('switch', { name: en('plans.mandate.save_card') }));
    expect(screen.getByRole('switch', { name: en('plans.mandate.save_card') })).not.toBeChecked();
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(1));
    expect(checkoutBody().saveCard).toBe(false);
    expect(checkoutBody().productSlug).toBe('pass-adventurer');

    // The refusal's alert, answered; a fresh sheet resets the consent.
    await fireEvent.press(await screen.findByRole('button', { name: en('common.ok') }));
    await fireEvent.press(continueButton());
    expect(screen.getByRole('switch', { name: en('plans.mandate.save_card') })).toBeChecked();
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(2));
    expect(checkoutBody(1).saveCard).toBe(true);
  });

  it('a membership sends no save-card flag, and its typed code normalised', async () => {
    answerAndReturn(Reply.problem(409, 'order_create_failed'));
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.changeText(codeBox(), ' sample code10\n');
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(1));
    expect(checkoutBody()).not.toHaveProperty('saveCard');
    expect(checkoutBody().promotionCode).toBe('SAMPLECODE10');
  });

  it('closes by back when nothing is in flight, and nothing is sent', async () => {
    await renderPlans();
    await fireEvent.press(continueButton());
    await pressBack();
    expect(sheetFor('plan-plus')).toBeNull();
    expect(currentRoute()).toBe('Plans');
    expect(checkouts()).toHaveLength(0);
  });

  it('puts TalkBack back on Continue once the sheet has gone (VoiceOver returns to the presenting button)', async () => {
    // The test renderer has no native views: only Continue gets a tag, so a
    // focus call with it can only mean Continue.
    const reactNative: typeof ReactNative = jest.requireActual('react-native');
    const isContinue = (instance: unknown) =>
      (instance as { props?: { testID?: string } } | null)?.props?.testID === 'plans.continue';
    const nodeHandle = jest
      .spyOn(reactNative, 'findNodeHandle')
      .mockImplementation(((instance: unknown) => (isContinue(instance) ? 88 : null)) as typeof ReactNative.findNodeHandle);
    try {
      await renderPlans();
      await fireEvent.press(continueButton());
      expect(sheetFor('plan-plus')).toBeOnTheScreen();
      expect(setFocus).not.toHaveBeenCalledWith(88);

      await pressBack();
      expect(sheetFor('plan-plus')).toBeNull();
      await waitFor(() => expect(setFocus).toHaveBeenCalledWith(88));
    } finally {
      nodeHandle.mockRestore();
    }
  });
});

describe('the discount code', () => {
  it('a refused code is answered under the box: the sheet stays, the code stays, it is read out, and Clear code empties it', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'discount_code_expired'));
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());
    await fireEvent.changeText(codeBox(), 'partner10');
    await fireEvent.press(payButton());

    const message = en('plans.promo.err.expired');
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(sheetFor('pass-adventurer')).toBeOnTheScreen();
    expect(codeBox()).toHaveProp('value', 'partner10');
    expect(codeBox()).toHaveProp('accessibilityHint', message);
    expect(screen.queryByText(en('plans.promo.hint_pass'))).toBeNull();
    expect(screen.queryByText(en('plans.payment_issue'))).toBeNull();
    expect(announce).toHaveBeenCalledWith(message);
    expect(checkouts()).toHaveLength(1);

    // The same refusal again is still news to the listener.
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(2));
    await waitFor(() => expect(announce.mock.calls.filter(([said]) => said === message)).toHaveLength(2));

    // The test renderer has no native views: give the box a tag.
    const reactNative: typeof ReactNative = jest.requireActual('react-native');
    const nodeHandle = jest
      .spyOn(reactNative, 'findNodeHandle')
      .mockImplementation(((instance: unknown) => (instance != null ? 77 : null)) as typeof ReactNative.findNodeHandle);
    setFocus.mockClear();
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByRole('button', { name: en('plans.promo.clear') }));
      expect(codeBox()).toHaveProp('value', '');
      expect(screen.queryByText(message)).toBeNull();
      expect(screen.getByText(en('plans.promo.hint_pass'))).toBeOnTheScreen();
      // TalkBack goes on from the empty box, a moment later.
      expect(setFocus).not.toHaveBeenCalled();
      await act(async () => jest.advanceTimersByTime(150));
      expect(setFocus).toHaveBeenCalledWith(77);
    } finally {
      jest.useRealTimers();
      // The rest of this test (and the next) reads the real views again.
      nodeHandle.mockRestore();
    }

    // Continuing now pays the full price, by the member's choice: no code sent.
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'order_create_failed'));
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(3));
    expect(checkoutBody(2)).not.toHaveProperty('promotionCode');
  });

  it('editing the code withdraws the refusal', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'discount_code_invalid'));
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());
    await fireEvent.changeText(codeBox(), 'PARTNER1O');
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('plans.promo.err.invalid'))).toBeOnTheScreen();
    await fireEvent.changeText(codeBox(), 'PARTNER10');
    expect(screen.queryByText(en('plans.promo.err.invalid'))).toBeNull();
    expect(codeBox().props.accessibilityHint).toBeUndefined();
  });

  it('a malformed code is refused on the phone with no request', async () => {
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());
    await fireEvent.changeText(codeBox(), 'kóði');
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('plans.promo.err.format'))).toBeOnTheScreen();
    expect(checkouts()).toHaveLength(0);
  });

  it('reads Icelandic: the mandate, the switch, the box and the refusal', async () => {
    setCurrentLanguage('is');
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'discount_code_not_valid_for_product'));
    await renderPlans({ segment: 'passes' });
    await fireEvent.press(continueButton());
    expect(screen.getByText(is('plans.mandate.title'))).toBeOnTheScreen();
    expect(screen.getByText(is('plans.mandate.pass'))).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: is('plans.mandate.save_card') })).toBeOnTheScreen();
    expect(screen.getByText(is('plans.promo.hint_pass'))).toBeOnTheScreen();
    await fireEvent.changeText(codeBox(), 'PARTNER10');
    await fireEvent.press(payButton());
    expect(await screen.findByText('Ekki er hægt að nota þennan kóða fyrir þennan passa.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Hreinsa kóða' })).toBeOnTheScreen();
  });
});

describe('while the checkout is created', () => {
  it('two quick taps make one session; the sheet and Plans cannot be closed; the box takes no input', async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    api.on('POST', '/payments/checkout-sessions', async () => {
      await answered;
      return Reply.problem(409, 'order_create_failed');
    });
    await renderPlans();
    await fireEvent.press(continueButton());
    // Two taps in one frame: the second lands before any re-render could hold the button.
    const press = onPressOf(payButton());
    await act(async () => {
      press();
      press();
    });
    await waitFor(() => expect(checkouts()).toHaveLength(1));

    expect(payButton()).toBeDisabled();
    // One name for TalkBack while the spinner shows.
    expect(payButton()).toHaveProp('accessibilityLabel', en('plans.mandate.continue'));
    expect(codeBox()).toHaveProp('editable', false);
    expect(lastSheet()?.enablePanDownToClose).toBe(false);
    await pressBack();
    expect(sheetFor('plan-plus')).toBeOnTheScreen();
    expect(currentRoute()).toBe('Plans');

    await act(async () => answer());
    // Not about the code: the sheet closes first, then the payment alert.
    expect(await screen.findByText(en('plans.payment_issue'))).toBeOnTheScreen();
    expect(screen.getByText(en('error.refusal_fallback'))).toBeOnTheScreen();
    expect(sheetFor('plan-plus')).toBeNull();
    expect(checkouts()).toHaveLength(1);
  });
});

describe('after the sheet', () => {
  it('opens the page, confirms the payment under "Confirming your payment…", and welcomes the member; the welcome closes Plans', async () => {
    api.on('POST', '/payments/checkout-sessions', OPENED);
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    api.on('POST', '/payments/checkout-sessions/confirm', async () => {
      await answered;
      return Reply.ok({ status: 'fulfilled' });
    });
    openPage.mockResolvedValue({ type: 'success', url: 'lifepass://payment-success' } as WebBrowser.WebBrowserAuthSessionResult);
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());

    await waitFor(() => expect(openPage).toHaveBeenCalledWith('https://pay.kling.is/c/cs_1', 'lifepass://payment-', { createTask: false }));
    expect(sheetFor('plan-plus')).toBeNull();
    expect(await screen.findByText(en('plans.confirming'))).toBeOnTheScreen();
    expect(screen.getByText(en('plans.confirming_sub'))).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith(en('plans.confirming'));
    // The Continue cluster gives way to the overlay; Plans stays.
    expect(screen.queryByTestId('plans.continue')).toBeNull();
    await pressBack();
    expect(currentRoute()).toBe('Plans');

    await act(async () => answer());
    expect(await screen.findByText(en('plans.welcome_title'))).toBeOnTheScreen();
    expect(screen.getByText(en('plans.success.subscription', { name: 'Plus' }))).toBeOnTheScreen();
    expect(screen.queryByText(en('plans.confirming'))).toBeNull();
    const reads = api.sentAll('/subscriptions', 'GET').length;
    await fireEvent.press(screen.getByRole('button', { name: en('plans.welcome_cta') }));
    expect(currentRoute()).toBe('Main');
    expect(api.sentAll('/subscriptions', 'GET').length).toBeGreaterThan(reads);
  });

  it('a pass bought is welcomed as a pass, from the profile', async () => {
    signIn(true, [PASS_A]);
    api.on('POST', '/payments/checkout-sessions', OPENED);
    api.on('POST', '/payments/checkout-sessions/confirm', Reply.ok({ status: 'fulfilled' }));
    openPage.mockResolvedValue({ type: 'dismiss' } as WebBrowser.WebBrowserAuthSessionResult);
    await renderPlans({ segment: 'passes' });
    api.on(
      'GET',
      '/profile',
      Reply.ok(profileJSON({ kennitalaVerified: true, usage: usageJSON([{ id: PASS_A }, { id: 'b2b2b2b2-2222-4222-8222-222222222222' }]) })),
    );
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('plans.success.pass', { name: 'Adventurer' }))).toBeOnTheScreen();
    expect(api.sentAll('/payments/status')).toHaveLength(0);
  });

  it('the overlay’s Cancel lets the member go on while the check runs; Continue brings the overlay back, not a second sheet', async () => {
    api.on('POST', '/payments/checkout-sessions', OPENED);
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    api.on('POST', '/payments/checkout-sessions/confirm', async () => {
      await answered;
      return Reply.ok({ status: 'fulfilled' });
    });
    openPage.mockResolvedValue({ type: 'success', url: 'lifepass://payment-success' } as WebBrowser.WebBrowserAuthSessionResult);
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    await screen.findByText(en('plans.confirming'));

    await fireEvent.press(screen.getByRole('button', { name: en('common.cancel') }));
    expect(screen.queryByText(en('plans.confirming'))).toBeNull();
    expect(continueButton()).toBeEnabled();

    await fireEvent.press(continueButton());
    expect(sheetFor('plan-plus')).toBeNull();
    expect(screen.getByText(en('plans.confirming'))).toBeOnTheScreen();

    // Hardware back on the overlay is its Cancel.
    await fireEvent(screen.getByTestId('plans.confirming'), 'requestClose');
    expect(screen.queryByText(en('plans.confirming'))).toBeNull();

    await act(async () => answer());
    expect(await screen.findByText(en('plans.welcome_title'))).toBeOnTheScreen();
    expect(checkouts()).toHaveLength(1);
  });

  it('Plans closed and opened again while the check runs: Continue brings the overlay back, and no second checkout is made', async () => {
    api.on('POST', '/payments/checkout-sessions', OPENED);
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    api.on('POST', '/payments/checkout-sessions/confirm', async () => {
      await answered;
      return Reply.ok({ status: 'fulfilled' });
    });
    openPage.mockResolvedValue({ type: 'success', url: 'lifepass://payment-success' } as WebBrowser.WebBrowserAuthSessionResult);
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    await screen.findByText(en('plans.confirming'));
    await fireEvent.press(screen.getByRole('button', { name: en('common.cancel') }));

    // The member leaves Plans while the check runs on, then comes back to it.
    await pressBack();
    expect(currentRoute()).toBe('Main');
    await act(async () => navigationRef.navigate('Plans', undefined));
    expect(currentRoute()).toBe('Plans');

    await fireEvent.press(continueButton());
    expect(sheetFor('plan-plus')).toBeNull();
    expect(screen.getByText(en('plans.confirming'))).toBeOnTheScreen();

    await act(async () => answer());
    // The first Plans is gone, so the rails say its welcome; the overlay goes with the check.
    expect(await screen.findByText(en('plans.welcome_title'))).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText(en('plans.confirming'))).toBeNull());
    expect(checkouts()).toHaveLength(1);
    expect(openPage).toHaveBeenCalledTimes(1);
  });

  it('a checkout of the same plan that could not be verified is verified on the next Continue, with no second checkout', async () => {
    api.on('POST', '/payments/checkout-sessions', OPENED);
    api.on('POST', '/payments/checkout-sessions/confirm', Reply.ok({ status: 'processing' }));
    api.on('GET', '/payments/status', Reply.raw(504, '<html>504</html>'));
    openPage.mockResolvedValue({ type: 'success', url: 'lifepass://payment-success' } as WebBrowser.WebBrowserAuthSessionResult);
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('error.server'))).toBeOnTheScreen();
    await fireEvent.press(within(alert).getByRole('button', { name: en('common.ok') }));

    // The server answers now: the next Continue checks the earlier payment under its own session.
    api.on('POST', '/payments/checkout-sessions/confirm', Reply.ok({ status: 'fulfilled' }));
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('plans.welcome_title'))).toBeOnTheScreen();
    expect(screen.getByText(en('plans.success.subscription', { name: 'Plus' }))).toBeOnTheScreen();
    expect(sheetFor('plan-plus')).toBeNull();
    expect(screen.queryByText(en('plans.confirming'))).toBeNull();
    expect(checkouts()).toHaveLength(1);
    expect(openPage).toHaveBeenCalledTimes(1);
    expect(api.sent('/payments/checkout-sessions/confirm').body).toEqual({ externalSessionId: 'cs_1' });
  });

  it('a purchase refusal keeps its next step: Manage membership opens Account', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'subscription_already_exists_for_profile'));
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('plans.payment_issue'))).toBeOnTheScreen();
    expect(within(alert).getByText(en('refusal.has_membership'))).toBeOnTheScreen();
    expect(within(alert).queryByText(/409|subscription_already/)).toBeNull();
    await fireEvent.press(within(alert).getByRole('button', { name: en('refusal.cta.manage_membership') }));
    expect(currentRoute()).toBe('Account');
    expect(screen.queryByText(en('plans.payment_issue'))).toBeNull();
  });

  it('a trial that is gone offers no "See plans" here: only OK', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'trial_no_longer_available'));
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('refusal.trial_gone'))).toBeOnTheScreen();
    expect(within(alert).queryByRole('button', { name: en('booking.err.view_plans') })).toBeNull();
    expect(within(alert).getAllByRole('button')).toHaveLength(1);
  });

  it('the server asking for Kenni closes the sheet, parks the SUBMITTED plan with the typed code, and the code is back in the box on resume', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(403, 'kennitala_verification_required'));
    api.on('GET', '/profile', Reply.ok(profileJSON({ kennitalaVerified: false })));
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.changeText(codeBox(), 'samplecode10');
    await fireEvent.press(payButton());
    await waitFor(() => expect(openKenni).toHaveBeenCalledTimes(1));
    expect(sheetFor('plan-plus')).toBeNull();
    expect(screen.queryByText(en('plans.payment_issue'))).toBeNull();

    // Verified in the sheet: the purchase resumes at the payment sheet, code and all, and waits for a tap.
    api.on('GET', '/profile', Reply.ok(profileJSON({ kennitalaVerified: true })));
    const options: KenniSheetOptions = openKenni.mock.calls[0][0];
    await act(async () => options.onClose());
    await waitFor(() => expect(sheetFor('plan-plus')).toBeOnTheScreen());
    expect(codeBox()).toHaveProp('value', 'samplecode10');
    expect(checkouts()).toHaveLength(1);
  });

  it('a pass off sale is the payment alert after the sheet, and its card goes', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(404, 'product_not_on_sale'));
    await renderPlans({ segment: 'passes', slug: 'pass-local' });
    await fireEvent.press(continueButton());
    api.on('GET', '/catalog/plans', Reply.ok({ ...CATALOGUE_WITHOUT_POOL, packs: CATALOGUE_WITHOUT_POOL.packs.filter((p) => p.slug !== 'pass-local') }));
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('plans.err.not_on_sale'))).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByTestId('plans.card.pass-local')).toBeNull());
  });

  it('a page that could not open says so, and nothing is verified', async () => {
    api.on('POST', '/payments/checkout-sessions', OPENED);
    openPage.mockRejectedValue(new Error('no browser'));
    await renderPlans();
    await fireEvent.press(continueButton());
    await fireEvent.press(payButton());
    expect(await screen.findByText(en('payment.err.checkout'))).toBeOnTheScreen();
    expect(api.sentAll('/payments/checkout-sessions/confirm')).toHaveLength(0);
  });
});

/**
 * The press handler behind a host element, as React Native calls it: two calls
 * in one act are two taps in one frame, before any re-render.
 */
function onPressOf(element: unknown): () => void {
  type Fiber = { return: Fiber | null; memoizedProps?: { onPress?: unknown } };
  let fiber = (element as { unstable_fiber?: Fiber }).unstable_fiber ?? null;
  for (; fiber; fiber = fiber.return) {
    const onPress = fiber.memoizedProps?.onPress;
    if (typeof onPress === 'function') return () => (onPress as () => void)();
  }
  throw new Error('no press handler');
}

/** The create answers `reply`; any page that opens is closed at once. */
function answerAndReturn(reply: ReturnType<typeof Reply.ok>): void {
  api.on('POST', '/payments/checkout-sessions', reply);
  openPage.mockResolvedValue({ type: 'dismiss' } as WebBrowser.WebBrowserAuthSessionResult);
}

// ---------------------------------------------------------------------------
// A new package (LifePass 6, Daily, Black): the same sheet, plus the
// withdrawal line and the "start today" box; month to month only.

describe('a new package', () => {
  const box = () => screen.getByRole('checkbox', { name: en('plans.np.start_today') });

  beforeEach(() => {
    api.on('GET', '/catalog/plans', Reply.ok(PRODUCTION_CATALOGUE));
  });

  /** Plans on the new cards, Daily selected, its sheet open. */
  async function openDailySheet() {
    await renderPlans();
    await waitFor(() => expect(screen.getByTestId('plans.card.plan-daily')).toBeSelected());
    await fireEvent.press(continueButton());
    expect(sheetFor('plan-daily')).toBeOnTheScreen();
  }

  it('opens at full height with the mandate, the code box, the withdrawal line and the box unticked; Continue waits for it', async () => {
    await openDailySheet();
    expect(lastSheet()?.snapPoints).toEqual(['100%']);
    expect(screen.getByText(en('plans.mandate.subscription'))).toBeOnTheScreen();
    expect(screen.getByText(en('plans.promo.hint'))).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByTestId('plans.mandate.legal')).toHaveTextContent(
      'By clicking "Continue to payment" you accept the LifePass cancellation policy and terms and conditions, which then form part of your agreement with Sporta ehf.',
    );
    expect(screen.getByRole('link', { name: 'Terms' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toBeOnTheScreen();
    expect(screen.getByTestId('plans.mandate.withdrawal')).toHaveTextContent(en('plans.np.withdrawal'));
    expect(box()).not.toBeChecked();
    expect(payButton()).toBeDisabled();
    // Nothing about a trial, an offer or a longer term.
    expect(screen.queryByText(/trial|12 months|2 years|NYTTAR/i)).toBeNull();

    await fireEvent.press(box());
    expect(box()).toBeChecked();
    expect(payButton()).toBeEnabled();
    await fireEvent.press(box());
    expect(payButton()).toBeDisabled();
  });

  it('ticked: the checkout buys the month-to-month product with immediateStart, the new legal stamps, and nothing web only', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'order_create_failed'));
    await openDailySheet();
    await fireEvent.changeText(codeBox(), ' union 10 ');
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(1));
    const body = checkoutBody();
    expect(body.productSlug).toBe('plan-daily');
    expect(body.immediateStart).toBe(true);
    expect(body.promotionCode).toBe('UNION10');
    expect(body.terms).toEqual(expect.objectContaining({ termsVersion: '2026-12-v16', privacyVersion: '2026-12-v28' }));
    for (const key of ['commitment', 'trial', 'trialDisclosureVersion', 'offerTermsVersion', 'offersNoThanksBox', 'saveCard', 'gift']) {
      expect([key, key in body]).toEqual([key, false]);
    }
  });

  it('the box is unticked again every time the sheet opens', async () => {
    await openDailySheet();
    await fireEvent.press(box());
    expect(box()).toBeChecked();
    await act(async () => lastSheet()?.onDismiss?.());
    await waitFor(() => expect(sheetFor('plan-daily')).toBeNull());
    await fireEvent.press(continueButton());
    expect(box()).not.toBeChecked();
    expect(payButton()).toBeDisabled();
  });

  it("the server's start-today refusal keeps the sheet open and says to tick the box", async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'immediate_start_request_required'));
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    await waitFor(() => expect(announce).toHaveBeenCalledWith(en('plans.np.err.start_today')));
    expect(sheetFor('plan-daily')).toBeOnTheScreen();
    expect(screen.queryByTestId('plans.payment_issue')).toBeNull();
    expect(within(screen.getByTestId('plans.mandate.start_today.problem')).getByText(en('plans.np.err.start_today'))).toBeOnTheScreen();
    // Ticking the box again clears it.
    await fireEvent.press(box());
    await fireEvent.press(box());
    expect(screen.queryByTestId('plans.mandate.start_today.problem')).toBeNull();
  });

  it('while the purchase is being sent the box takes no taps: the request keeps the tick it was sent with', async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    api.on('POST', '/payments/checkout-sessions', async () => {
      await answered;
      return Reply.problem(409, 'order_create_failed');
    });
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(1));

    expect(box()).toBeDisabled();
    await fireEvent.press(box());
    expect(box()).toBeChecked();
    expect(checkoutBody().immediateStart).toBe(true);

    await act(async () => answer());
    expect(await screen.findByText(en('plans.payment_issue'))).toBeOnTheScreen();
    expect(checkouts()).toHaveLength(1);
  });

  it('under 18: the website sentence, never the eID sheet, nothing sent again', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(403, 'membership_requires_adult'));
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('plans.np.err.adult'))).toBeOnTheScreen();
    expect(within(alert).getAllByRole('button')).toHaveLength(1);
    expect(openKenni).not.toHaveBeenCalled();
    expect(checkouts()).toHaveLength(1);
  });

  it.each([
    ['plan_closed', 'plans.np.err.plan_closed'],
    ['paused', 'plans.np.err.paused'],
    ['not_yet_on_sale', 'plans.np.err.not_yet_on_sale'],
    [undefined, 'plans.np.err.not_yet_on_sale'],
  ])('a package off sale (reason %s) is said as a package, never a pass, and the catalogue is read again', async (reason, key) => {
    api.on(
      'POST',
      '/payments/checkout-sessions',
      Reply.problem(404, 'product_not_on_sale', reason ? { reason } : {}),
    );
    await openDailySheet();
    const reads = api.sentAll('/catalog/plans', 'GET').length;
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en(key))).toBeOnTheScreen();
    expect(within(alert).queryByText(en('plans.err.not_on_sale'))).toBeNull();
    await waitFor(() => expect(api.sentAll('/catalog/plans', 'GET').length).toBe(reads + 1));
  });

  it.each([
    [409, 'kling_price_mismatch', 'plans.np.err.kling_price'],
    [503, 'package_launch_unavailable', 'plans.np.err.launch_unavailable'],
  ])('%s %s: the website sentence, nothing charged', async (status, code, key) => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(status, code));
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en(key))).toBeOnTheScreen();
    // The member may tap Continue again.
    await fireEvent.press(within(alert).getByRole('button', { name: en('common.ok') }));
    expect(continueButton()).toBeEnabled();
  });

  it("a membership already held: the website's sentence, and Manage membership opens Account", async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'subscription_already_exists_for_profile'));
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(
      within(alert).getByText(
        "You already have an active membership, so a second one can't be started. To change your membership, contact us at support@lifepass.is and we'll sort it for you.",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(within(alert).getByRole('button', { name: en('refusal.cta.manage_membership') }));
    expect(currentRoute()).toBe('Account');
  });

  it("a membership already held: the website's free-month and payment-check sentences, by reason", async () => {
    api.on(
      'POST',
      '/payments/checkout-sessions',
      Reply.problem(409, 'subscription_already_exists_for_profile', { reason: 'company_free_month', endsAt: '2027-01-15T12:00:00.000Z' }),
    );
    await openDailySheet();
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    let alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('plans.np.err.free_month', { date: '15 Jan 2027' }))).toBeOnTheScreen();
    await fireEvent.press(within(alert).getByRole('button', { name: en('common.ok') }));

    api.on(
      'POST',
      '/payments/checkout-sessions',
      Reply.problem(409, 'subscription_already_exists_for_profile', { reason: 'payment_being_checked' }),
    );
    await fireEvent.press(continueButton());
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('plans.np.err.payment_checked'))).toBeOnTheScreen();
  });

  it('a code for the month-to-month price only, or the January code out of its days, is answered under the box', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'promotion_code_not_valid_for_plan'));
    await openDailySheet();
    await fireEvent.changeText(codeBox(), 'union10');
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    await waitFor(() => expect(screen.getByTestId('plans.promo.problem')).toBeOnTheScreen());
    const problem = () => within(screen.getByTestId('plans.promo.problem'));
    expect(problem().getByText(en('plans.np.err.code_month_only'))).toBeOnTheScreen();
    expect(sheetFor('plan-daily')).toBeOnTheScreen();

    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'promotion_code_not_available', { reason: 'not_running' }));
    await fireEvent.changeText(codeBox(), 'sample1');
    await fireEvent.press(payButton());
    await waitFor(() => expect(problem().getByText("Code SAMPLE1 can't be used right now.")).toBeOnTheScreen());

    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'promotion_code_not_available', { reason: 'not_this_plan' }));
    await fireEvent.changeText(codeBox(), 'sample2');
    await fireEvent.press(payButton());
    await waitFor(() => expect(problem().getByText('Code SAMPLE2 is for LifePass 6, Daily and Black only.')).toBeOnTheScreen());
  });

  it('a code refusal with any other reason is the payment alert, as before', async () => {
    api.on('POST', '/payments/checkout-sessions', Reply.problem(400, 'promotion_code_not_available', { reason: 'not_with_trial' }));
    await openDailySheet();
    await fireEvent.changeText(codeBox(), 'sample3');
    await fireEvent.press(box());
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText(en('error.refusal_fallback'))).toBeOnTheScreen();
  });

  it('reads Icelandic: the line, the box and its refusal', async () => {
    setCurrentLanguage('is');
    api.on('POST', '/payments/checkout-sessions', Reply.problem(403, 'membership_requires_adult'));
    await openDailySheet();
    expect(screen.getByTestId('plans.mandate.withdrawal')).toHaveTextContent(
      'Þú hefur 14 daga rétt til að falla frá samningi (sjá lið 6.4 í skilmálum).',
    );
    expect(screen.getByTestId('plans.mandate.legal')).toHaveTextContent(
      'Með því að smella á „Áfram í greiðslu“ samþykkir þú afpöntunarstefnu og söluskilmála LifePass, sem þar með verða hluti af samningi þínum við Sporta ehf.',
    );
    // A line of its own, so the documents are named in the nominative.
    expect(screen.getByTestId('plans.mandate.legal_links')).toHaveTextContent('Skilmálar og persónuverndarstefna');
    // The Icelandic Terms, in the member's language.
    const openURL = jest.spyOn(ReactNative.Linking, 'openURL').mockResolvedValue(true);
    await fireEvent.press(screen.getByRole('link', { name: 'Skilmálar' }));
    expect(openURL).toHaveBeenCalledWith('https://www.lifepass.is/is/terms');
    await fireEvent.press(screen.getByRole('link', { name: 'persónuverndarstefna' }));
    expect(openURL).toHaveBeenLastCalledWith('https://www.lifepass.is/is/privacy');
    openURL.mockRestore();
    const icelandicBox = screen.getByRole('checkbox', { name: is('plans.np.start_today') });
    expect(icelandicBox).toHaveProp('accessibilityLabel', 'Ég óska eftir að áskriftin hefjist í dag (sjá lið 6.4 í skilmálum).');
    await fireEvent.press(icelandicBox);
    await fireEvent.press(payButton());
    const alert = await screen.findByTestId('plans.payment_issue');
    expect(within(alert).getByText('Aðeins þeir sem hafa náð 18 ára aldri geta keypt áskrift.')).toBeOnTheScreen();
  });

  it('a legacy card (Base, Plus, Max on sale again) has no box and sends no immediateStart', async () => {
    api.on('GET', '/catalog/plans', Reply.ok(CATALOGUE_WITHOUT_POOL));
    api.on('POST', '/payments/checkout-sessions', Reply.problem(409, 'order_create_failed'));
    await renderPlans();
    await fireEvent.press(continueButton());
    expect(sheetFor('plan-plus')).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByTestId('plans.mandate.withdrawal')).toBeNull();
    expect(screen.queryByTestId('plans.mandate.legal')).toBeNull();
    await fireEvent.press(payButton());
    await waitFor(() => expect(checkouts()).toHaveLength(1));
    expect('immediateStart' in checkoutBody()).toBe(false);
  });
});
