import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { rw, rh } from '../utils/responsive';

const SPLASH_DURATION_MS = 2500;

type SplashScreenProps = {
  onFinish: () => void;
};

export function SplashScreen({ onFinish }: SplashScreenProps): React.JSX.Element {
  useEffect(() => {
    const t = setTimeout(onFinish, SPLASH_DURATION_MS);
    return () => clearTimeout(t);
  }, [onFinish]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Distance Measure</Text>
        <Text style={styles.subtitle}>Connect to your ESP sensor</Text>
        <ActivityIndicator size="large" color="#2196F3" style={styles.loader} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1B2A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  title: {
    fontSize: rh(28),
    fontWeight: '700',
    color: '#E0E1DD',
    marginBottom: rh(8),
  },
  subtitle: {
    fontSize: rh(16),
    color: '#778DA9',
    marginBottom: rh(32),
  },
  loader: {
    marginTop: rh(16),
  },
});
