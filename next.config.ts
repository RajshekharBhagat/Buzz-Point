import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // the demo had this address until January 2027
  redirects: async () => [{ source: "/demo", destination: "/", permanent: false }],
};

export default nextConfig;
