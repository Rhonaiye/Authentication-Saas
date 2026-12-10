import mongoose from 'mongoose';

let platformDbConnection: mongoose.Connection | null = null;

export const connectPlatformDB = async (): Promise<mongoose.Connection> => {
  try {
    if (platformDbConnection) {
      return platformDbConnection;
    }

    const platformUri = process.env.PLATFORM_MONGODB_URI || 'mongodb://localhost:27017/cloudspak_platform';

    await mongoose.connect(platformUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    platformDbConnection = mongoose.connection;
    console.log('✓ Platform MongoDB connected successfully');
    return platformDbConnection;
  } catch (error) {
    console.error('✗ Platform MongoDB connection failed:', error instanceof Error ? error.message : String(error));
    throw error;
  }
};

export const getPlatformDBConnection = (): mongoose.Connection | null => {
  return platformDbConnection;
};

export default connectPlatformDB;
