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
- パスワード認証: 環境変数 `APP_PASSWORD` でログインし、署名付きhttpOnly cookieでセッションを保持。未ログインではダッシュボードもServer Actionsも使えない

## 技術構成

- Next.js (App Router) / TypeScript
- Prisma（ORM）
- DB: Neon（PostgreSQL、無料枠）。ローカル開発も本番も同じNeonに接続する
- ホスティング想定: Vercel（無料枠は非商用。収益化が見えたら有料化を検討）

## セットアップ（ローカル）

```bash
git pull            # 既にclone済みの場合
npm install
cp .env.example .env   # .envを作り、DATABASE_URLにNeonの接続文字列を設定する
npm run db:setup       # prisma generate + db push + seed（初期データ投入）
npm run dev
```

`.env` の `APP_PASSWORD`（ログイン用パスワード）と `AUTH_SECRET`（cookie署名用の秘密文字列）は、
プレースホルダから自分の値に書き換えること。プレースホルダのまま／未設定だとログインできない
（設定し忘れたまま公開されても誰も入れない、安全側の仕様）。
`AUTH_SECRET` は `openssl rand -hex 32` などで生成した長いランダム文字列がおすすめ。

http://localhost:3000 を開くとログイン画面が出るので、`APP_PASSWORD` を入力する。
追加・移動・削除・チェックはDBに保存され、再読み込みしても残る。

コマンド一覧:

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー起動 |
| `npm run db:setup` | generate + テーブル作成 + 初期データ投入をまとめて実行 |
| `npm run db:push` | スキーマをDBに反映（テーブル作成・変更） |
| `npm run db:seed` | 初期データを投入（既存タイトルはスキップ） |
| `npm run db:studio` | Prisma Studio（DBの中身をブラウザで見る） |

## 本番デプロイ（Vercel + Neon）

DBはNeon（PostgreSQL）接続済みで、ローカル開発も同じNeonを使う。
（SQLiteはファイル保存でVercelのようなサーバーレス環境では残らないため切り替えた。
SQLiteに戻したい場合は `prisma/schema.prisma` の provider を `"sqlite"` に戻し、
`.env` の `DATABASE_URL` を `"file:./dev.db"` にして `npm run db:setup` を実行する。）

1. ローカルの `.env` の `DATABASE_URL` にNeonの接続文字列を設定し、
   `npm run db:push`（テーブル作成）→ `npm run db:seed`（初期データ投入）を実行
2. VercelでGitHubリポジトリをimportし、Environment Variablesに下表の3つを登録してデプロイ
   （`postinstall` で `prisma generate` が走るので、ビルド設定はデフォルトのままでOK）

Vercelに登録する環境変数:

| 変数 | 値 |
| --- | --- |
| `DATABASE_URL` | Neonの接続文字列（`postgresql://...?sslmode=require`） |
| `APP_PASSWORD` | ログイン用パスワード（ローカルとは別の強いもの推奨） |
| `AUTH_SECRET` | cookie署名用の秘密文字列（`openssl rand -hex 32` 等で生成） |

`.env` ファイル自体はgitにもVercelにもアップロードしない（秘密は環境変数で渡す）。

## 開発状況

- 要件定義: 完了（docs/REQUIREMENTS.md）
- ダッシュボード: 実データ化済み（Neon PostgreSQL + Prisma、追加/ステータス変更/削除/チェック切替）
- 認証: 実装済み（パスワード + 署名付きhttpOnly cookie、middleware + Server Actionsで保護）
- DB: Neon（PostgreSQL）へ切り替え済み。次: 閲覧数記録の入力UI、Vercelへのデプロイ
