import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { View, Animated, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import Toast from './Toast';

type ToastOptions = {
  title?: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number; // ms
};

type ToastContextValue = {
  showToast: (opts: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [payload, setPayload] = useState<ToastOptions | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef<number | null>(null);

  const showToast = useCallback((opts: ToastOptions) => {
    setPayload(opts);
    setVisible(true);
    Animated.timing(anim, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current as unknown as number);
    }
    timeoutRef.current = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
        setVisible(false);
        setPayload(null);
      });
    }, opts.duration ?? 3000) as unknown as number;
  }, [anim]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current as unknown as number);
    };
  }, []);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] });
  const opacity = anim;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {visible && payload ? (
        <View pointerEvents="box-none" style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {
            Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
              setVisible(false);
              setPayload(null);
            });
          }}>
            <Animated.View style={[styles.wrapper, { transform: [{ translateY }], opacity }]}>
              <Toast title={payload.title} message={payload.message} type={payload.type} />
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 120,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  wrapper: {
    paddingHorizontal: 12,
  },
});

export default ToastProvider;
