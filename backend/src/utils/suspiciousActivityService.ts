export enum SuspiciousActivityType {
  NEW_COUNTRY = 'new_country',
  NEW_IP = 'new_ip',
  IMPOSSIBLE_TRAVEL = 'impossible_travel',
  RAPID_SESSIONS = 'rapid_sessions',
  MULTIPLE_FAILED_ATTEMPTS = 'multiple_failed_attempts',
  UNUSUAL_TIME = 'unusual_time',
}

export enum SuspiciousActivitySeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface SuspiciousActivityDetection {
  type: SuspiciousActivityType;
  severity: SuspiciousActivitySeverity;
  description: string;
  recommendation: 'allow' | 'challenge' | 'block';
}

export const detectSuspiciousActivity = (
  loginHistory: any[],
  currentLogin: {
    ip: string;
    country: string;
    timestamp: Date;
    location: { latitude: number; longitude: number };
  }
): SuspiciousActivityDetection[] => {
  const activities: SuspiciousActivityDetection[] = [];

  if (loginHistory.length === 0) {
    return activities; // First login, nothing suspicious
  }

  const lastLogin = loginHistory[0];
  const now = currentLogin.timestamp.getTime();
  const lastLoginTime = new Date(lastLogin.timestamp).getTime();
  const timeDiffMinutes = (now - lastLoginTime) / (1000 * 60);

  // Check for new country
  if (lastLogin.country !== currentLogin.country) {
    activities.push({
      type: SuspiciousActivityType.NEW_COUNTRY,
      severity: SuspiciousActivitySeverity.MEDIUM,
      description: `Login from new country: ${currentLogin.country}`,
      recommendation: 'challenge',
    });
  }

  // Check for new IP
  if (lastLogin.ip !== currentLogin.ip) {
    activities.push({
      type: SuspiciousActivityType.NEW_IP,
      severity: SuspiciousActivitySeverity.LOW,
      description: `Login from new IP address: ${currentLogin.ip}`,
      recommendation: 'allow',
    });
  }

  // Check for impossible travel (>500 mph)
  if (
    lastLogin.location &&
    currentLogin.location &&
    timeDiffMinutes < 60
  ) {
    const R = 3959; // Earth radius in miles
    const lat1 = (lastLogin.location.latitude * Math.PI) / 180;
    const lat2 = (currentLogin.location.latitude * Math.PI) / 180;
    const deltaLat =
      ((currentLogin.location.latitude - lastLogin.location.latitude) *
        Math.PI) /
      180;
    const deltaLon =
      ((currentLogin.location.longitude - lastLogin.location.longitude) *
        Math.PI) /
      180;

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(deltaLon / 2) *
        Math.sin(deltaLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    const requiredMph = distance / (timeDiffMinutes / 60);

    if (requiredMph > 500) {
      activities.push({
        type: SuspiciousActivityType.IMPOSSIBLE_TRAVEL,
        severity: SuspiciousActivitySeverity.CRITICAL,
        description: `Impossible travel detected: ${distance.toFixed(0)} miles in ${timeDiffMinutes.toFixed(0)} minutes`,
        recommendation: 'block',
      });
    }
  }

  // Check for rapid sessions (multiple logins within 5 minutes)
  const recentLogins = loginHistory.filter(
    (login) =>
      (now - new Date(login.timestamp).getTime()) / (1000 * 60) < 5
  );
  if (recentLogins.length > 2) {
    activities.push({
      type: SuspiciousActivityType.RAPID_SESSIONS,
      severity: SuspiciousActivitySeverity.HIGH,
      description: `${recentLogins.length} login attempts in 5 minutes`,
      recommendation: 'challenge',
    });
  }

  return activities;
};
