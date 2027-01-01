import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "utfs.io", pathname: "/f/**" },
      { protocol: "https", hostname: "*.ufs.sh", pathname: "/f/**" },
    ],
    minimumCacheTTL: 30 * 24 * 60 * 60, // an uploaded file never changes
  },
  // the demo had this address until January 2027
  redirects: async () => [{ source: "/demo", destination: "/", permanent: false }],
};

export default nextConfig;
