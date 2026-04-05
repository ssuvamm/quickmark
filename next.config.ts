import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Allow cross-origin preview access
  allowedDevOrigins: [
    "https://preview-chat-a65fc497-affb-4650-af79-b130ac0dccd8.space.z.ai",
  ],
};

export default nextConfig;
