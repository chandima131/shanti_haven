import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    '/api/bookings': ['./assets/forms/Shanti_Haven_Pressotherapy_Consent_Form.docx'],
  },
};

export default nextConfig;
