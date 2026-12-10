import { UAParser } from 'ua-parser-js';
import crypto from 'crypto';

export interface DeviceInfo {
  browser: string;
  os: string;
  osVersion: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  deviceName: string;
  userAgent: string;
}

const parser = new UAParser();

export const detectDevice = (userAgent: string): DeviceInfo => {
  parser.setUA(userAgent);
  const result = parser.getResult();

  const browser = result.browser.name || 'Unknown';
  const os = result.os.name || 'Unknown';
  const osVersion = result.os.version || 'Unknown';

  let deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown' =
    (result.device.type as any) || 'desktop';

  if (!['desktop', 'mobile', 'tablet'].includes(deviceType)) {
    deviceType = 'unknown';
  }

  // Format device name: "Chrome on macOS 12.1"
  const deviceName = `${browser} on ${os} ${osVersion}`;

  return {
    browser,
    os,
    osVersion,
    deviceType,
    deviceName,
    userAgent,
  };
};

export const generateDeviceId = (userAgent: string, ipAddress: string): string => {
  const combined = `${userAgent}${ipAddress}`;
  return crypto.createHash('sha256').update(combined).digest('hex');
};
