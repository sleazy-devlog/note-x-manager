// ログイン画面。パスワードは環境変数 APP_PASSWORD と照合する（app/auth-actions.ts）。

import { redirect } from "next/navigation";
import { isAuthConfigured } from "@/lib/auth";
import { isLoggedIn } from "@/lib/auth-server";
import { login } from "../auth-actions";
import { isFirebaseClientConfigured } from "@/lib/firebase-client";
import GoogleLoginButton from "./google-login-button";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isLoggedIn()) redirect("/");

  const { error } = await searchParams;
  const configured = isAuthConfigured();

  return (
    <div className="login-wrap">
      <section className="login-card">
        <p className="hero-label">🔐 ログイン</p>
        <h2 className="login-title">note-x-manager</h2>
        <p className="login-hint">
          自分専用の管理画面です。パスワードを入力してください。
        </p>

        {!configured && (
          <p className="login-error" role="alert">
            ⚠️ 認証が設定されていません。環境変数 APP_PASSWORD と AUTH_SECRET
            を設定してください（.env.example 参照）。設定するまでログインできません。
          </p>
        )}
        {configured && error === "1" && (
          <p className="login-error" role="alert">
            パスワードが違います。もう一度入力してください。
          </p>
        )}
        {configured && error === "config" && (
          <p className="login-error" role="alert">
            認証の設定に問題があります。環境変数を確認してください。
          </p>
        )}

        {isFirebaseClientConfigured() && (
          <>
            <GoogleLoginButton />
            <p className="login-divider">またはパスワードで</p>
          </>
        )}

        <form action={login} className="login-form">
          <input
            type="password"
            name="password"
            required
            autoFocus
            autoComplete="current-password"
            placeholder="パスワード"
            className="input login-input"
            disabled={!configured}
          />
          <button type="submit" className="btn-primary login-button" disabled={!configured}>
            ログイン
          </button>
        </form>
      </section>
    </div>
  );
}
