/**
 * Account slot (plan 3.0.3, mounted by ACCT-1 in the Membership card under
 * "Change plan"): the membership actions iOS offers there. On iOS 2.5.6 that
 * is one row, "Cancel subscription", shown while the member holds a plan
 * (active or past due) that is not already ending. There is no resume or
 * un-cancel on iOS, so none here. Inside a 12-month or 2-year term its
 * subtitle says when the commitment ends; once an in-term cancel is
 * scheduled the row is gone (the member card says when it ends). In a free
 * trial it is the website's "Cancel free trial".
 */
import { inTermUntil, isTrialSubscription } from '../../../api/subscriptions';
import { useAppStore } from '../../../stores/appStore';
import CancelSubscriptionRow from '../membership/CancelSubscriptionRow';
import { canCancelSubscription, confirmCancelSubscription } from '../membership/cancelFlow';

export default function MembershipActions() {
  const cancellable = useAppStore((state) => canCancelSubscription(state.subscription));
  const termEnd = useAppStore((state) => inTermUntil(state.subscription));
  const trial = useAppStore((state) => state.subscription !== null && isTrialSubscription(state.subscription));
  if (!cancellable) return null;
  return <CancelSubscriptionRow onPress={confirmCancelSubscription} termEnd={termEnd} trial={trial} />;
}
