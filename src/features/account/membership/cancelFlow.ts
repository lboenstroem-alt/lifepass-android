/**
 * The cancel-subscription conversation (iOS AccountView's
 * `showCancelConfirm` alert, `cancelSubscription()`, and the
 * `cancelConfirmation` / `cancelError` alerts):
 *
 *   "Cancel subscription" ............ the confirm: Keep subscription | Cancel
 *   Cancel ........................... POST /subscriptions/cancel (a fresh key),
 *                                      then the membership is read again
 *   "Cancellation registered" ........ committed-term or scheduled copy, with the end date
 *   "Something went wrong" ........... the error in the member's words
 *
 * Once the cancellation is scheduled the membership reads
 * `cancelAtPeriodEnd` (or, inside a term, `scheduledCancelAt`), and the row is
 * gone (there is no un-cancel).
 *
 * THE CONFIRM SAYS WHAT WILL HAPPEN (the website's words):
 *   inside a 12-month or 2-year term   active and billed until the term's end,
 *                                      then ends; the release from the term
 *                                      (illness, injury, pregnancy, moving away)
 *                                      and Terms section 6; "Cancel at end of term"
 *   a free trial (`*-trial`)           it ends now and nothing is charged
 *   anything else                      today's words: active to the period end
 */
import { errorMessage, isCancellation, newIdempotencyKey } from '../../../api';
import { inTermUntil, isSubscriptionActive, isTrialSubscription, type Subscription } from '../../../api/subscriptions';
import { showDialog } from '../../../components/ui/Dialog';
import { currentLanguage, t } from '../../../i18n';
import { formatDateTemplate } from '../../../i18n/format';
import { useAppStore } from '../../../stores/appStore';

import { cancelConfirmationBody, cancelSubscription } from './cancelSubscription';

/** The row's rule (iOS): a plan the member holds (active or past due) that is not already ending. */
export function canCancelSubscription(subscription: Subscription | null): boolean {
  return (
    subscription !== null &&
    isSubscriptionActive(subscription) &&
    subscription.cancelAtPeriodEnd !== true &&
    !subscription.scheduledCancelAt
  );
}

/** The confirm's words for `subscription` (exported for tests). */
export function cancelConfirmCopy(subscription: Subscription): {
  readonly title: string;
  readonly message: string;
  readonly keep: string;
  readonly confirm: string;
} {
  if (isTrialSubscription(subscription)) {
    return {
      title: t('account.np.cancel_trial_title'),
      message: t('account.np.cancel_trial_body'),
      keep: t('account.np.cancel_trial_keep'),
      confirm: t('account.np.cancel_trial_button'),
    };
  }
  const termEnd = inTermUntil(subscription);
  if (termEnd) {
    const date = formatDateTemplate(termEnd, 'dMMMy', currentLanguage());
    return {
      title: t('account.cancel_sub_title'),
      message: [
        t('account.np.cancel_in_term_body', { date }),
        t('account.np.cancel_in_term_support'),
        t('account.np.cancel_in_term_terms'),
      ].join('\n\n'),
      keep: t('account.cancel_sub_keep_b'),
      confirm: t('account.np.cancel_in_term_button'),
    };
  }
  return {
    title: t('account.cancel_sub_title'),
    message: t('account.cancel_sub_body'),
    keep: t('account.cancel_sub_keep_b'),
    confirm: t('common.cancel'),
  };
}

/** A cancel on its way: a second confirm while it runs sends nothing. */
let cancelling = false;

function signedInMember(): string | null {
  const { isAuthenticated, userId, profile } = useAppStore.getState();
  if (!isAuthenticated) return null;
  const id = userId ?? profile?.id ?? null;
  return id ? id.toLowerCase() : null;
}

/** Asks first (iOS `.alert(account.cancel_sub_title)`): "Keep subscription" is the cancel role, "Cancel" the destructive one. */
export function confirmCancelSubscription(): void {
  const subscription = useAppStore.getState().subscription;
  if (!subscription || !canCancelSubscription(subscription)) return;
  const copy = cancelConfirmCopy(subscription);
  showDialog({
    title: copy.title,
    message: copy.message,
    buttons: [
      { label: copy.keep, role: 'cancel', testID: 'cancelSub.keep' },
      { label: copy.confirm, role: 'destructive', onPress: () => void cancelMembership(), testID: 'cancelSub.confirm' },
    ],
    testID: 'cancelSub.confirmDialog',
  });
}

/**
 * Sends the cancel for the plan the phone holds now, reads the membership
 * again, and says which cancellation it was. Nothing is said to a member who
 * signed out (or was signed out) while it ran.
 */
export async function cancelMembership(): Promise<void> {
  const subscription = useAppStore.getState().subscription;
  const memberId = signedInMember();
  if (!subscription || !memberId || cancelling) return;
  cancelling = true;
  try {
    const result = await cancelSubscription(subscription.id, newIdempotencyKey());
    await useAppStore.getState().loadSubscription();
    if (signedInMember() !== memberId) return;
    showDialog({
      title: t('account.cancel_done_title'),
      message: cancelConfirmationBody(result, subscription.currentPeriodEndsAt, currentLanguage()),
      buttons: [{ label: t('common.ok') }],
      testID: 'cancelSub.done',
    });
  } catch (error) {
    if (isCancellation(error) || signedInMember() !== memberId) return;
    showDialog({
      title: t('account.cancel_failed_title'),
      message: errorMessage(error),
      buttons: [{ label: t('common.ok') }],
      testID: 'cancelSub.failed',
    });
  } finally {
    cancelling = false;
  }
}
