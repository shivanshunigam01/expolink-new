const env = process.env;
export const isProd = env.NODE_ENV === 'production';

if (isProd) {
  for (const key of ['JWT_SECRET', 'MONGODB_URI']) {
    if (!env[key]) throw new Error(`${key} must be set in production`);
  }
  if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
}

export const config = {
  port: Number(env.PORT) || 4000,
  mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/expolink',
  jwtSecret: env.JWT_SECRET || 'development-only-secret-do-not-deploy',
  cloudinary: env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? { cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET }
    : null,
  razorpay: env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
    ? { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET }
    : null,
  // Unpaid online checkouts release their stock and tickets after this long.
  paymentHoldMinutes: 15,
};

// 'razorpay' | 'test' | null (online payment unavailable)
export const onlineProvider = () => (config.razorpay ? 'razorpay' : isProd ? null : 'test');
