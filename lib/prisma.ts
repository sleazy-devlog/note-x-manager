import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";

// Neon（PostgreSQL）へはサーバーレスドライバ（WebSocket）経由で接続する。
// Vercelのようなサーバーレス環境でも接続を張りっぱなしにせず使える。
// プロキシ環境（https_proxy が設定されている場合）では、そのプロキシを通す。
const proxy = process.env.https_proxy ?? process.env.HTTPS_PROXY;

class NeonWebSocket extends ws {
  constructor(url: string, protocols?: string | string[]) {
    super(
      url,
      protocols,
      proxy ? { agent: new HttpsProxyAgent(proxy) } : undefined,
    );
  }
}

neonConfig.webSocketConstructor = NeonWebSocket;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaNeon({
    connectionString: process.env.DATABASE_URL,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
