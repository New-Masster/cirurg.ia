import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type ToastProps = {
  title?: string;
  message: string;
  type?: 'success' | 'error' | 'info';
};

export default function Toast({ title, message, type = 'info' }: ToastProps) {
  const backgroundColor = type === 'success' ? '#2ECC71' : type === 'error' ? '#E74C3C' : '#3498DB';
  return (
    <View style={[styles.container, { backgroundColor }]}> 
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 180,
    maxWidth: 360,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 4,
  },
  message: {
    color: '#FFFFFF',
  },
});
