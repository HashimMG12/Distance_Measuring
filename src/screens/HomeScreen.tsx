import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  connectAndFetchDistance,
  scanAndConnect,
  type DistanceData,
  type ESPConnectionState,
} from '../services/espService';
import { ESP_DEFAULT_IP } from '../constants/esp';
import { rw, rh } from '../utils/responsive';

const POLL_INTERVAL_MS = 1500;
const BASE_URL = `http://${ESP_DEFAULT_IP}`;

export function HomeScreen(): React.JSX.Element {
  const [state, setState] = useState<ESPConnectionState>('idle');
  const [distanceData, setDistanceData] = useState<DistanceData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    stopPolling();
    const poll = async () => {
      try {
        const data = await connectAndFetchDistance(BASE_URL);
        setDistanceData(data);
      } catch {
        setState('error');
        setErrorMessage('Connection lost');
        stopPolling();
      }
    };
    poll();
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS);
  }, [stopPolling]);

  const onConnect = useCallback(async () => {
    setErrorMessage(null);
    setDistanceData(null);
    setState('scanning');

    try {
      const reached = await scanAndConnect(BASE_URL);
      if (!reached) {
        setState('error');
        setErrorMessage(
          'ESP not found at ' +
            ESP_DEFAULT_IP +
            '. Connect your phone to the ESP WiFi hotspot first (Settings → WiFi), then try again.'
        );
        return;
      }

      setState('connected');
      const data = await connectAndFetchDistance(BASE_URL);
      setDistanceData(data);
      startPolling();
    } catch (e) {
      setState('error');
      const msg = e instanceof Error ? e.message : 'Connection failed';
      setErrorMessage(
        'Could not reach ESP at ' + ESP_DEFAULT_IP + '. ' + msg
      );
    }
  }, [startPolling]);

  const onDisconnect = useCallback(() => {
    stopPolling();
    setState('idle');
    setDistanceData(null);
    setErrorMessage(null);
  }, [stopPolling]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>ESP Distance</Text>
        <Text style={styles.hint}>
          Connect to ESP hotspot in WiFi settings, then tap Connect.
        </Text>

        {state === 'idle' && (
          <TouchableOpacity
            style={styles.button}
            onPress={onConnect}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Connect</Text>
          </TouchableOpacity>
        )}

        {state === 'scanning' && (
          <View style={styles.status}>
            <ActivityIndicator size="large" color="#2196F3" />
            <Text style={styles.statusText}>Scanning for ESP at 192.168.4.1…</Text>
          </View>
        )}

        {state === 'connected' && (
          <>
            <View style={styles.distanceCard}>
              <Text style={styles.distanceLabel}>Distance</Text>
              <Text style={styles.distanceValue}>
                {distanceData?.distance != null
                  ? `${distanceData.distance} ${distanceData.unit ?? 'cm'}`
                  : '—'}
              </Text>
              {distanceData?.status ? (
                <Text style={styles.distanceStatus}>{distanceData.status}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={onDisconnect}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Disconnect</Text>
            </TouchableOpacity>
          </>
        )}

        {state === 'error' && (
          <>
            <Text style={styles.error}>{errorMessage}</Text>
            <TouchableOpacity
              style={styles.button}
              onPress={onConnect}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Try again</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1B2A',
  },
  content: {
    flex: 1,
    paddingHorizontal: rw(24),
    paddingTop: rh(24),
  },
  title: {
    fontSize: rh(26),
    fontWeight: '700',
    color: '#E0E1DD',
    marginBottom: rh(8),
  },
  hint: {
    fontSize: rh(14),
    color: '#778DA9',
    marginBottom: rh(32),
  },
  button: {
    backgroundColor: '#2196F3',
    paddingVertical: rh(16),
    paddingHorizontal: rw(32),
    borderRadius: rw(12),
    alignItems: 'center',
  },
  buttonSecondary: {
    backgroundColor: '#415A77',
    marginTop: rh(16),
  },
  buttonText: {
    fontSize: rh(18),
    fontWeight: '600',
    color: '#E0E1DD',
  },
  status: {
    alignItems: 'center',
    marginTop: rh(24),
  },
  statusText: {
    marginTop: rh(16),
    fontSize: rh(16),
    color: '#778DA9',
  },
  distanceCard: {
    backgroundColor: '#1B263B',
    borderRadius: rw(16),
    paddingVertical: rh(32),
    paddingHorizontal: rw(32),
    alignItems: 'center',
    marginTop: rh(24),
  },
  distanceLabel: {
    fontSize: rh(16),
    color: '#778DA9',
    marginBottom: rh(8),
  },
  distanceValue: {
    fontSize: rh(42),
    fontWeight: '700',
    color: '#E0E1DD',
  },
  distanceStatus: {
    fontSize: rh(14),
    color: '#778DA9',
    marginTop: rh(8),
  },
  error: {
    fontSize: rh(15),
    color: '#E07A5F',
    marginBottom: rh(24),
    textAlign: 'center',
  },
});
