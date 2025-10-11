import React from 'react';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

export default function StatusBar() {
  return <ExpoStatusBar style="dark" backgroundColor="transparent" translucent />;
}