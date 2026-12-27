// サーバー側のFirebase Admin SDK。IDトークンの検証だけに使う。
//
// 学習ポイント:
//   ブラウザが「ログインしました」と言っても信用しない。
//   Firebaseが発行したIDトークン（JWT）を、サーバーで署名検証して初めて
//   「この人は本当にこのメールアドレスの持ち主だ」と確定できる。
//
// 必要な環境変数（秘密情報。VercelのEnvironment Variablesに登録する）:
//   FIREBASE_ADMIN_PROJECT_ID
//   FIREBASE_ADMIN_CLIENT_EMAIL
//   FIREBASE_ADMIN_PRIVATE_KEY  （改行は \n の文字列として登録し、ここで戻す）
//   ALLOWED_EMAILS              （カンマ区切りの許可メールリスト）

import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function adminConfig() {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim()
    .replace(/^"|"$/g, "") // 貼り付け時に付いたクォートを除去
    .replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) return null;
  return { projectId, clientEmail, privateKey };
}

export function isFirebaseAdminConfigured(): boolean {
  return adminConfig() !== null;
}

let app: App | null = null;

function adminApp(): App | null {
  const cfg = adminConfig();
  if (!cfg) return null;
  if (!app) {
    app = getApps().length
      ? getApps()[0]
      : initializeApp({ credential: cert(cfg) });
  }
  return app;
}

/** 許可メールリストに含まれるか（フェーズ1: 自分だけ） */
export function isAllowedEmail(email: string | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export type VerifiedUser = { uid: string; email: string };

/**
 * IDトークンを検証し、許可メールならユーザー情報を返す。
 * 検証失敗・許可外・未設定はすべて null（安全側）。
 */
export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<VerifiedUser | null> {
  if (!idToken) return null;
  try {
    const a = adminApp();
    if (!a) return null;
    const decoded = await getAuth(a).verifyIdToken(idToken);
    if (!decoded.email || !isAllowedEmail(decoded.email)) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}
