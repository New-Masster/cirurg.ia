import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { StyleSheet, View } from 'react-native';

export function Collapsible({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title">{title ?? 'Title'}</ThemedText>
        <IconSymbol name="chevron.right" size={16} color="#000" />
      </View>
      <ThemedView style={styles.content}>{children}</ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  content: { marginTop: 8 },
});
