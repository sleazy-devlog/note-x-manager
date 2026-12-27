# note-x-manager

noteとXの発信タスク・閲覧数を管理する個人開発アプリ。
記事・投稿のネタから投稿後の振り返りまでを一元管理し、SIerの要件定義・チェックリストの知見で「投稿前に確認すべきこと」の漏れを防ぐ。

- 要件定義: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- DB学習メモ: [docs/DB-LEARNING.md](docs/DB-LEARNING.md)

## 機能（MVP）

- 発信タスク管理: 媒体（note / X）、ステータス（ネタ → 下書き → 確認待ち → 投稿済み）、期限・メモ・投稿URL、「次にやること」表示
- タスクの追加・ステータス変更・削除（Server Actions + PrismaでDBに保存）
- 投稿前チェックリスト: 対象読者 / 結論一文 / 図解 / 告知文 / ハッシュタグ。新規タスクに自動で5項目が付き、ON/OFFできる
- 閲覧数の記録: 日付付きでインプレッション・PV・スキ/いいね・コメントを手入力し、履歴と前回差分を表示（テーブル設計済み、入力UIは次ステップ）

## 技術構成

- Next.js (App Router) / TypeScript
- Prisma（ORM）
- ローカルDB: SQLite（`prisma/dev.db` ファイル1つ。Docker不要）
- 本番DB想定: Neon / Prisma Postgres の無料枠（PostgreSQL）
- ホスティング想定: Vercel（無料枠は非商用。収益化が見えたら有料化を検討）

## セットアップ（ローカル）

```bash
git pull            # 既にclone済みの場合
npm install
cp .env.example .env   # ローカルはそのままでOK（SQLite）
npm run db:setup       # prisma generate + db push + seed（初期データ投入）
npm run dev
```

http://localhost:3000 でダッシュボードが開く。
追加・移動・削除・チェックはDBに保存され、再読み込みしても残る。

コマンド一覧:

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー起動 |
| `npm run db:setup` | generate + テーブル作成 + 初期データ投入をまとめて実行 |
| `npm run db:push` | スキーマをDBに反映（テーブル作成・変更） |
| `npm run db:seed` | 初期データを投入（既存タイトルはスキップ） |
| `npm run db:studio` | Prisma Studio（DBの中身をブラウザで見る） |

## 本番（Neon等のPostgreSQL）への移行

SQLiteはファイルなので、Vercelのようなサーバーレス環境では使えない（ファイルが残らない）。
公開するときはPostgreSQLに切り替える。スキーマはDB固有の型（enum等）を使っていないので、変更は2か所だけ。

1. [Neon](https://neon.tech) 等で無料プロジェクトを作り、接続文字列（`postgresql://...`）を取得
2. `prisma/schema.prisma` の `provider = "sqlite"` を `provider = "postgresql"` に変更
3. `.env`（本番はVercelの環境変数）の `DATABASE_URL` を接続文字列に変更
4. `npx prisma migrate dev --name init`（または `npm run db:push`）でテーブル作成
5. `npm run db:seed` で初期データ投入

## 開発状況

- 要件定義: 完了（docs/REQUIREMENTS.md）
- ダッシュボード: 実データ化済み（SQLite + Prisma、追加/ステータス変更/削除/チェック切替）
- 次: 閲覧数記録の入力UI、認証、Vercel + Neonへのデプロイ
