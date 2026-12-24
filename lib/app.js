// The app's own address. Test versions use their own address, so a test never goes through the real app.
export const APP = process.env.VERCEL_ENV === 'preview'
  ? 'https://' + (process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL)
  : 'https://ouryorkie-portraits.vercel.app';
