import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function CatchAll() {
  const router = useRouter();
  useEffect(() => {
    // Redirect any unmatched route to root
    try {
      router.replace('/');
    } catch (e) {
      // fallback: navigate to root via simple replace
      // noop
    }
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
