// FirebaseのIDトークンを受け取り、検証できたら自前のセッションCookieを発行する。
//
// 流れ:
//   ブラウザ: Googleログイン → IDトークン取得 → ここへPOST
//   サーバー: Admin SDKで検証 → 許可メール確認 → セッションCookie発行
// 以後はパスワードログインと同じCookie認証で動く。

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, createSessionToken } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  let idToken = "";
  try {
    const body = (await request.json()) as { idToken?: unknown };
    if (typeof body.idToken === "string") idToken = body.idToken;
  } catch {
    // JSONでなければ下で拒否される
  }

  const user = await verifyFirebaseIdToken(idToken);
  if (!user) {
    return NextResponse.json(
      { error: "ログインできませんでした。許可されたアカウントか確認してください。" },
      { status: 401 },
    );
  }

  const token = await createSessionToken(user);
  if (!token) {
    return NextResponse.json(
      { error: "認証の設定に問題があります。" },
      { status: 500 },
    );
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
  return NextResponse.json({ ok: true });
}
