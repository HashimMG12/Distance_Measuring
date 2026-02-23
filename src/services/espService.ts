import { ESP_DEFAULT_IP, ESP_CONNECT_TIMEOUT_MS } from '../constants/esp';

export type ESPConnectionState = 'idle' | 'scanning' | 'connected' | 'error';

/** Matches ESP32 response from GET /api/distance */
export interface ESPDistanceResponse {
  cm?: number;
  in?: number;
  status?: string;
  status_class?: string;
  time?: string;
  sensor_status?: string;
}

export interface DistanceData {
  distance?: number;
  unit?: string;
  /** Status message from ESP e.g. "Getting closer", "Normal range" */
  status?: string;
  raw?: string;
}

/**
 * Fetch distance from ESP at its default AP IP.
 * Uses GET /api/distance (JSON: cm, in, status, sensor_status).
 * Fallback: GET /api/raw (JSON: { d: number }).
 */
export async function connectAndFetchDistance(
  baseUrl: string = `http://${ESP_DEFAULT_IP}`
): Promise<DistanceData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ESP_CONNECT_TIMEOUT_MS);

  try {
    // Primary: /api/distance (full JSON from your ESP)
    try {
      const res = await fetch(`${baseUrl}/api/distance`, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as ESPDistanceResponse;
          const cm =
            typeof data.cm === 'number'
              ? data.cm
              : typeof data.cm === 'string'
                ? parseFloat(data.cm)
                : undefined;
          const distance =
            cm != null && Number.isFinite(cm) && cm >= 0 ? cm : undefined;
          return {
            distance,
            unit: 'cm',
            status: data.status,
            raw: JSON.stringify(data),
          };
        }
      }
    } catch {
      // continue to fallback
    }

    // Fallback: /api/raw -> {"d": 25.3}
    try {
      const res = await fetch(`${baseUrl}/api/raw`, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as { d?: number };
          const d =
            typeof data.d === 'number'
              ? data.d
              : typeof data.d === 'string'
                ? parseFloat(data.d)
                : undefined;
          const distance =
            d != null && Number.isFinite(d) && d >= 0 ? d : undefined;
          return {
            distance,
            unit: 'cm',
            raw: JSON.stringify(data),
          };
        }
      }
    } catch {
      // ignore
    }

    return { raw: 'No JSON endpoint found' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Check if the ESP at default IP is reachable (scan/connect step).
 * Uses GET /api/distance so we confirm the API is up.
 */
export async function scanAndConnect(
  baseUrl: string = `http://${ESP_DEFAULT_IP}`
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ESP_CONNECT_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl}/api/distance`, {
      method: 'GET',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
