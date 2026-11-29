import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  onDismiss: () => void;
  /** Buttons, stacked vertically. */
  actions: ReactNode;
}

/** Cross-platform modal dialog (Alert.alert has no reliable web implementation). */
export function Dialog({ visible, title, message, children, onDismiss, actions }: DialogProps) {
  const { colors } = useTheme();
  const t = useT();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={t.common.closeDialog}
        />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityViewIsModal>
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          {message ? <AppText color="textMuted">{message}</AppText> : null}
          {children}
          <View style={styles.actions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 420, borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl, gap: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
