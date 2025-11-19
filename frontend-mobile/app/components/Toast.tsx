import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type ToastType = 'success' | 'error' | 'info';

export default function Toast({ title, message, type = 'info', onPress }: { title?: string; message?: string; type?: ToastType; onPress?: () => void }) {
  const bgColor = type === 'success' ? '#2ECC71' : type === 'error' ? '#FF6B6B' : '#4DA6FF';
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={[styles.container, { backgroundColor: bgColor, borderRadius: 18 }]}> 
      <View style={styles.inner}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    minWidth: 260,
    maxWidth: 520,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 6,
  },
  inner: {
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
  },
  title: {
    color: '#fff',
    fontWeight: '700',
    marginBottom: 4,
  },
  message: {
    color: '#fff',
    flexShrink: 1,
  },
});
