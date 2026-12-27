# note-x-manager

noteとXの発信タスク・閲覧数を管理する個人開発アプリ。
記事・投稿のネタから投稿後の振り返りまでを一元管理し、SIerの要件定義・チェックリストの知見で「投稿前に確認すべきこと」の漏れを防ぐ。

要件定義: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)

## 機能（MVP）

- 発信タスク管理: 媒体（note / X）、ステータス（ネタ → 下書き → 確認待ち → 投稿済み）、期限・メモ・投稿URL、絞り込み、「次にやること」表示
- 投稿前チェックリスト: 対象読者 / 一文の結論 / 図解 / 告知文 / ハッシュタグ など、タスクごとに完了管理
- 閲覧数の記録: 日付付きでインプレッション・PV・スキ/いいね・コメントを手入力し、履歴と前回差分を表示

## 技術構成

- Next.js (App Router) / TypeScript
- Prisma / PostgreSQL
- ホスティング想定: Vercel（無料枠は非商用。収益化が見えたら有料化を検討）
- DB想定: Neon または Prisma Postgres の無料枠

## セットアップ

```bash
npm install
cp .env.example .env   # DATABASE_URL を自分のPostgreSQLに書き換える
npm run db:generate
npm run db:migrate
npm run dev
```

http://localhost:3000 でダッシュボードが開く。

## 開発状況

- 要件定義: 完了（docs/REQUIREMENTS.md）
- 初期構成: Next.js / Prisma スキーマ / ダッシュボード骨格（仮データ表示）
- 次: DB接続、タスクCRUD、チェックリスト操作、閲覧数記録の実装
