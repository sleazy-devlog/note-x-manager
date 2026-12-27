// ブラウザ側のFirebase初期化（Googleログイン用）。
//
// NEXT_PUBLIC_* の値は「どのFirebaseプロジェクトか」を示す識別子で、
// 秘密情報ではない（ブラウザに配られる前提）。本当の防御は、
// サーバー側のIDトークン検証と許可メールリストで行う（lib/firebase-admin.ts）。

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** FirebaseのWeb設定が入っているか（未設定ならGoogleログインは出さない） */
export function isFirebaseClientConfigured(): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

let app: FirebaseApp | null = null;

export function firebaseAuth(): Auth {
  if (!app) {
    app = getApps().length ? getApp() : initializeApp(config);
  }
  return getAuth(app);
}
