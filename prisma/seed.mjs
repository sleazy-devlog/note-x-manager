// 初期データ（seed）: 現在の発信状況をそのまま入れる。
// 実行: npm run db:seed
// 何度実行しても重複しないよう、タイトルが同じタスクは作り直さない。
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";

// アプリ本体（lib/prisma.ts）と同じくNeonサーバーレスドライバで接続する
const proxy = process.env.https_proxy ?? process.env.HTTPS_PROXY;
class NeonWebSocket extends ws {
  constructor(url, protocols) {
    super(url, protocols, proxy ? { agent: new HttpsProxyAgent(proxy) } : undefined);
  }
}
neonConfig.webSocketConstructor = NeonWebSocket;
const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const CHECK_LABELS = [
  "対象読者を決めた",
  "結論を一文で言える",
  "図解を用意した",
  "告知文を用意した",
  "ハッシュタグを付けた",
];

// doneCount: チェック済みにしておく項目数（上から順）
const TASKS = [
  {
    title: "APIとは？レストランの注文で考えると一瞬でわかる",
    medium: "NOTE",
    status: "PUBLISHED",
    publishedUrl: "https://note.com/slow_and_easy00/n/n3a5d212c57ff",
    publishedAt: new Date("2026-12-27T07:34:00+09:00"),
    memo: "シリーズ1本目。公開済み。",
    doneCount: 5,
  },
  {
    title: "サーバーとは？スマホとの違いで考えると一瞬でわかる",
    medium: "NOTE",
    status: "DRAFT",
    memo: "月曜 20:00 投稿予定",
    doneCount: 4,
  },
  {
    title: "クラウドとは？他人のサーバーを借りるってどういうこと？",
    medium: "NOTE",
    status: "DRAFT",
    memo: "水曜 20:00 投稿予定",
    doneCount: 4,
  },
  {
    title: "REST APIとは？URLと動詞でお願いする約束",
    medium: "NOTE",
    status: "DRAFT",
    memo: "金曜 20:00 投稿予定",
    doneCount: 4,
  },
  {
    title: "JSONとは？データの受け渡しメモ",
    medium: "NOTE",
    status: "IDEA",
    memo: "REST APIの次回予告で告知済み",
    doneCount: 0,
  },
  {
    title: "技術トレンド投稿（候補から選択）",
    medium: "X",
    status: "REVIEW",
    memo: "毎朝 候補提示。選んで承認後に投稿",
    doneCount: 2,
  },
];

async function main() {
  for (const t of TASKS) {
    const existing = await prisma.task.findFirst({ where: { title: t.title } });
    if (existing) {
      console.log(`skip (既存): ${t.title}`);
      continue;
    }
    const { doneCount, ...data } = t;
    await prisma.task.create({
      data: {
        ...data,
        checkItems: {
          create: CHECK_LABELS.map((label, i) => ({
            label,
            done: i < doneCount,
            sortOrder: i,
          })),
        },
      },
    });
    console.log(`created: ${t.title}`);
  }
  const count = await prisma.task.count();
  console.log(`タスク合計: ${count}件`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
