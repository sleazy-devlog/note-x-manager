// サーバー側（Server Component / Server Actions）用の認証ヘルパー。
// cookieの読み取りは next/headers を使うため、middleware用の lib/auth.ts と分けている。

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

/** ログイン済みかどうか */
export async function isLoggedIn(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/**
 * 未ログインならログイン画面へ飛ばす。
 * Server Actionsは middleware でも保護されるが、念のため各Actionの冒頭でも呼ぶ
 * （多層防御。middlewareの設定ミスがあってもデータ操作は守られる）。
 */
export async function requireAuth(): Promise<void> {
  if (!(await isLoggedIn())) redirect("/login");
}
