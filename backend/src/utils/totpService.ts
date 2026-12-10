import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';

export interface TOTPSetupResult {
  secret: string;
  qrCode: string;
  backupCodes: string[];
  manualEntryKey: string;
}

export const generateTOTPSecret = async (
  email: string,
  appName: string = 'CloudSpak'
): Promise<TOTPSetupResult> => {
  const secret = speakeasy.generateSecret({
    name: `${appName} (${email})`,
    issuer: appName,
    length: 32,
  });

  // Generate QR code
  const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');

  // Generate backup codes
  const backupCodes = Array.from({ length: 8 }, () =>
    crypto.randomBytes(4).toString('hex').toUpperCase()
  );

  return {
    secret: secret.base32 || '',
    qrCode,
    backupCodes,
    manualEntryKey: secret.base32 || '',
  };
};

export const verifyTOTPToken = (token: string, secret: string): boolean => {
  try {
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    return verified;
  } catch {
    return false;
  }
};

export const hashBackupCode = (code: string): string => {
  return crypto.createHash('sha256').update(code).digest('hex');
};

export const verifyBackupCode = (code: string, hash: string): boolean => {
  const codeHash = hashBackupCode(code);
  return crypto.timingSafeEqual(
    Buffer.from(codeHash),
    Buffer.from(hash)
  );
};
