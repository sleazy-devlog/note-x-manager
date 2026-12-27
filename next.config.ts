import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Neonサーバーレスドライバ（WebSocket）はバンドルせずNode.js側で読み込む
  serverExternalPackages: ["ws", "@neondatabase/serverless", "https-proxy-agent"],
};

export default nextConfig;
