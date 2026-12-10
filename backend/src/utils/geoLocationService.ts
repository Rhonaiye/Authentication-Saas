import ipaddr from 'ipaddr.js';

export interface GeolocationData {
  country: string;
  countryCode: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const isIPAllowed = (
  ip: string,
  allowlist: { type: 'cidr' | 'exact'; value: string }[]
): boolean => {
  if (allowlist.length === 0) return true;

  try {
    const ipAddress = ipaddr.process(ip);

    return allowlist.some((item) => {
      try {
        if (item.type === 'exact') {
          return ip === item.value;
        } else if (item.type === 'cidr') {
          const [range] = item.value.split('/');
          const prefix = parseInt(item.value.split('/')[1], 10);
          const rangeAddress = ipaddr.process(range);
          return ipAddress.match(rangeAddress, prefix);
        }
        return false;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
};

export const isCountryBlocked = (
  countryCode: string,
  blocklist: string[]
): boolean => {
  return blocklist.includes(countryCode.toUpperCase());
};

export const getGeolocation = async (
  ip: string
): Promise<GeolocationData | null> => {
  try {
    // This is a placeholder - integrate with MaxMind GeoIP2, IP2Location, or similar
    // Example with maxmind:
    // const geoip = require('geoip-lite');
    // const geo = geoip.lookup(ip);
    // return { country: geo.country, city: geo.city, ... }

    // For now, return null to indicate not implemented
    return null;
  } catch {
    return null;
  }
};

export const detectImpossibleTravel = (
  previousLocation: { latitude: number; longitude: number; timestamp: Date },
  currentLocation: { latitude: number; longitude: number; timestamp: Date },
  maxSpeedMph: number = 500
): boolean => {
  // Haversine formula to calculate distance between two coordinates
  const R = 3959; // Earth radius in miles
  const lat1 = (previousLocation.latitude * Math.PI) / 180;
  const lat2 = (currentLocation.latitude * Math.PI) / 180;
  const deltaLat =
    ((currentLocation.latitude - previousLocation.latitude) * Math.PI) / 180;
  const deltaLon =
    ((currentLocation.longitude - previousLocation.longitude) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  const timeDiffMinutes =
    (currentLocation.timestamp.getTime() -
      previousLocation.timestamp.getTime()) /
    (1000 * 60);

  const requiredMph = distance / (timeDiffMinutes / 60);

  return requiredMph > maxSpeedMph;
};
