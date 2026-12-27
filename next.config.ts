import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Neonサーバーレスドライバとfirebase-adminはバンドルせずNode.js側で読み込む
  // （firebase-adminの依存 jwks-rsa→jose でESM競合が起きるため）
  serverExternalPackages: ["ws", "@neondatabase/serverless", "https-proxy-agent", "firebase-admin"],
};

export default nextConfig;
