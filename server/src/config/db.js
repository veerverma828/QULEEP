import mongoose from 'mongoose';

// Fail fast instead of queueing queries while the database is unreachable.
mongoose.set('bufferCommands', false);

export async function connectDatabase(uri) {
  if (!uri) {
    console.warn('MONGODB_URI is not set. Uploads work, saved views are disabled.');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('MongoDB connected');
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
  }
}

export const isDatabaseReady = () => mongoose.connection.readyState === 1;
