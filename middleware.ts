// 全ページ・全Server Actionsの手前でログイン状態をチェックする門番。
// 未ログイン（cookieなし／署名不正／期限切れ）ならログイン画面へリダイレクトする。
// ログイン画面自体と静的ファイルだけは通す。

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    // /login、Next.jsの静的アセット、アイコン以外すべてを保護する
    "/((?!login|_next/static|_next/image|favicon.ico|icon.svg).*)",
  ],
};
