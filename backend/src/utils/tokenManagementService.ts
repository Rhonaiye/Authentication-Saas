import crypto from 'crypto';

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const generateToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

export const isTokenRevoked = async (
  tokenHash: string,
  revocationList: any[]
): Promise<boolean> => {
  // revocationList is from TokenRevocationList model
  const revokedEntry = revocationList.find((entry) => entry.token_hash === tokenHash);
  if (!revokedEntry) return false;

  // Check if still valid (not yet expired)
  if (new Date() > revokedEntry.expires_at) {
    // Token expiry time passed, no longer needed in revocation list
    return false;
  }

  return true;
};

export const revokeToken = async (
  tokenHash: string,
  expiresAt: Date,
  revocationListModel: any
): Promise<void> => {
  await revocationListModel.create({
    token_hash: tokenHash,
    expires_at: expiresAt,
  });
};
