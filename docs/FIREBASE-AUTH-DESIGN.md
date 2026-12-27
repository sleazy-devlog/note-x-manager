# Firebase認証 追加開発 要件・設計メモ

作成日: 2026-12-28
目的: 学習目的でFirebase Authenticationを導入する。将来的に複数ユーザーが登録して使える形へ拡張できる設計にする。

## 1. 背景と現状

- 現在の認証は単一パスワード方式（`APP_PASSWORD` 照合 + `AUTH_SECRET` 署名セッションCookie、30日）。
- 自分専用としては十分だが、ユーザー登録・Googleログイン・ユーザーごとのデータ分離はできない。
- 学習テーマ: 「外部の認証基盤（Firebase）でログインした証明（IDトークン）を、自分のアプリのセッションにどう引き継ぐか」。

## 2. 要件

### フェーズ1（今回）: 自分だけがGoogleログインできる

- ログイン画面に「Googleでログイン」ボタンを追加する。
- Firebase Authentication（無料Sparkプラン、クレジットカード登録なし）を使う。
- 許可メールアドレス（環境変数 `ALLOWED_EMAILS`）に含まれるアカウントだけログイン可能。それ以外は拒否する。
- 既存のパスワードログインは予備として残す（Firebase側の障害・設定ミス時の保険）。
- ログアウトは現行どおりセッションCookie削除。Firebase側のサインアウトも行う。

### フェーズ2（将来）: 複数ユーザーが登録できる

- 許可リストを外し、Googleアカウントを持つ誰でも登録・ログインできる。
- ユーザーごとにタスク・チェック項目・閲覧数記録が分離される（他人のデータは見えない・触れない）。
- 初回ログイン時にDBへユーザーレコードを自動作成し、初期チェックリスト付きのサンプルタスクを用意する（任意）。
- アカウント削除（自分のデータ全削除）導線を用意する。

### 非要件（やらないこと）

- 電話番号（SMS）認証: 有料プラン必須のため使わない。
- Firestoreへの移行: DBはNeon（PostgreSQL）のまま。Firebaseは認証だけ使う。
- メール/パスワード登録: まずはGoogleログインのみ。必要になれば後で追加（Firebase側の設定追加で可能）。

## 3. 設計

### 3.1 認証フロー（フェーズ1）

1. ブラウザでFirebase SDKを使い、Googleポップアップでログインする。
2. FirebaseからIDトークン（JWT、有効期限1時間）を受け取る。
3. IDトークンをサーバー（Route Handler `app/api/auth/firebase/route.ts`）へPOSTする。
4. サーバーはFirebase Admin SDKでIDトークンを検証する（署名・有効期限・発行者）。
5. 検証OKかつメールが許可リスト内なら、現行方式と同じ署名セッションCookieを発行する。
6. 以降のリクエストは現行どおりCookieで認証する（middleware・Server Actionsの `requireAuth()` は無変更）。

ポイント: Firebaseのログイン状態をそのまま使うのではなく、サーバーで検証して自前のセッションに変換する。これにより既存の認可ロジックを壊さずに済み、「トークン検証」という認証の核心を学べる。

### 3.2 データモデル変更（フェーズ2で必要、フェーズ1で先行導入可）

現行スキーマにはユーザー概念がない。複数ユーザー対応には以下が必要。

```prisma
model User {
  id        String   @id // Firebaseのuidをそのまま使う
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
  tasks     Task[]
}

model Task {
  // 既存フィールドに加えて
  userId String?
  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

- `Task.userId` を追加し、すべてのクエリに `where: { userId }` を付ける。CheckItem / MetricSnapshot は Task 経由で分離されるため直接の変更は不要。
- 移行手順: まず `userId` を任意（nullable）で追加 → 自分のユーザーレコードを作成し既存タスクに紐付け → 全クエリに所有者条件を追加 → 必須化する。
- セッションCookieには uid を含め、`requireAuth()` が uid を返す形に拡張する。

### 3.3 環境変数

| 変数 | 用途 | 公開可否 |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` ほか Firebase Web設定 | ブラウザ用SDK初期化 | 公開可（識別子であり秘密ではない） |
| `FIREBASE_ADMIN_*`（サービスアカウント） | サーバーでのIDトークン検証 | 秘密。Vercel環境変数のみ |
| `ALLOWED_EMAILS` | フェーズ1の許可リスト | 秘密扱い |
| `APP_PASSWORD` / `AUTH_SECRET` | 現行方式（予備・セッション署名） | 秘密 |

### 3.4 セキュリティ考慮

- IDトークンは必ずサーバーで検証する。ブラウザから送られたメールアドレス等を信用しない。
- 許可リスト判定は検証済みトークンのメールで行う。
- フェーズ2では、Server Actionsすべてで「対象タスクの所有者が自分か」を確認する（IDを指定した他人のデータ操作を防ぐ）。
- FirebaseプロジェクトはSparkプランのままにし、SMS認証は有効化しない（課金事故防止）。

## 4. 実装ステップ（フェーズ1）

1. Firebaseプロジェクト作成、AuthenticationでGoogleログイン有効化、承認済みドメインに `note-x-manager.vercel.app` と `localhost` を登録。
2. `firebase`（クライアント）と `firebase-admin`（サーバー）を導入。
3. ログイン画面にGoogleログインボタン追加。
4. IDトークン検証Route Handlerとセッション発行を実装。
5. ローカルで動作確認（許可アカウントでログイン可、許可外で拒否、パスワードログインも継続可）。
6. Vercelに環境変数を登録してデプロイ、本番確認。
7. 学習メモ（`docs/DB-LEARNING.md` への追記、または新規メモ）を残し、note記事素材にする。

## 5. 料金

- Sparkプラン（無料、カード登録なし）。Googleログインは月間アクティブユーザー5万人まで無料。
- 自分専用〜小規模の複数ユーザー利用では課金は発生しない見込み。SMS認証を使わないことが条件。

## 6. 未決事項

- フェーズ2へ進む時期（発信の型作りが優先。急がない）。
- ユーザー登録時の初期データ（サンプルタスクを入れるか、空で始めるか）。
- パスワードログインをいつ廃止するか（フェーズ2移行時に廃止が自然）。
