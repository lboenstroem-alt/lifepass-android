/**
 * The "Cancel subscription" row of Account's Membership card (iOS
 * `rowLink(account.cancel_sub, subtitle: account.cancel_sub_keep)`). Inside a
 * 12-month or 2-year term its subtitle is when the commitment ends: "Keep
 * until end of period" would promise the membership ends at the period end,
 * when it stays active and billed to the term's end. In a free trial
 * (bought on the website) the row is the website's own control, "Cancel free
 * trial", with no subtitle: a cancelled trial ends at once and is never
 * charged, so "Keep until end of period" would be wrong there too. The
 * website labels the control and its dialog's button with the same words,
 * so the row reads `account.np.cancel_trial_button`.
 *
 * Drawn the way the Account rows are (iOS `AccountRowButton`): a hairline
 * above the row (rows draw their own, so a slot that renders nothing leaves
 * no line behind), 14 pt medium title, 11 pt subtitle, a chevron, padding 16
 * by 14, the whole row the target. ACCT-1's src/features/account/rows.tsx is
 * the shared port of the same primitive; once both have merged this row
 * should draw through its `AccountRowButton` (contract request) instead of
 * this copy of its look.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { LPText } from '../../../components/ui';
import { useT } from '../../../i18n';
import { formatDateTemplate } from '../../../i18n/format';
import { colors, hairline } from '../../../theme';

export interface CancelSubscriptionRowProps {
  readonly onPress: () => void;
  /** The commitment term's end while the member is inside it, else null (or absent). */
  readonly termEnd?: Date | null;
  /** The membership is a free trial (a `*-trial` product). */
  readonly trial?: boolean;
}

export default function CancelSubscriptionRow({ onPress, termEnd = null, trial = false }: CancelSubscriptionRowProps) {
  const { t, language } = useT();
  const title = t(trial ? 'account.np.cancel_trial_button' : 'account.cancel_sub');
  const subtitle = trial
    ? null
    : termEnd
      ? t('account.np.commitment_ends', { date: formatDateTemplate(termEnd, 'dMMMy', language) })
      : t('account.cancel_sub_keep');
  return (
    <View>
      <View style={styles.divider} importantForAccessibility="no" accessibilityElementsHidden />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        testID="account.row.cancelSubscription"
      >
        <View style={styles.words}>
          <LPText size={14} weight="medium" color={colors.paper}>
            {title}
          </LPText>
          {subtitle ? (
            <LPText size={11} color={colors.paper3}>
              {subtitle}
            </LPText>
          ) : null}
        </View>
        <View style={styles.spacer} />
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Ionicons name="chevron-forward" size={13} color={colors.paper3} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { height: hairline, backgroundColor: colors.line, marginHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  words: { flex: 1, gap: 2 },
  spacer: { width: 8 },
  pressed: { opacity: 0.6 },
});
