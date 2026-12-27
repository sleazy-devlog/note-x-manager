"use server";

// ログイン／ログアウトのServer Actions。

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SEC,
  checkPassword,
  createSessionToken,
  isAuthConfigured,
} from "@/lib/auth";

export async function login(formData: FormData) {
  // 環境変数が未設定のまま公開されても、誰もログインできない（安全側）
  if (!isAuthConfigured()) redirect("/login?error=config");

  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) {
    // 総当たりを少しでも遅くするため、失敗時は待ってから返す
    await new Promise((resolve) => setTimeout(resolve, 800));
    redirect("/login?error=1");
  }

  const token = await createSessionToken();
  if (!token) redirect("/login?error=config");

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScriptから読めない（XSSで盗まれにくい）
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production", // 本番はHTTPSのみ
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
  redirect("/");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
