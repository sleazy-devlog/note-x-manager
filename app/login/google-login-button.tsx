"use client";

// 「Googleでログイン」ボタン。
// FirebaseでGoogleログインし、IDトークンをサーバーへ送ってセッション化する。

import { useState } from "react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase-client";

export default function GoogleLoginButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setBusy(true);
    setError(null);
    try {
      const credential = await signInWithPopup(
        firebaseAuth(),
        new GoogleAuthProvider(),
      );
      const idToken = await credential.user.getIdToken();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(data?.error ?? "ログインできませんでした。");
        setBusy(false);
        return;
      }
      // Cookieが発行されたのでトップへ（フルリロードでmiddlewareを通す）
      window.location.href = "/";
    } catch {
      setError("Googleログインがキャンセルされたか、失敗しました。");
      setBusy(false);
    }
  }

  return (
    <div className="google-login">
      <button
        type="button"
        className="btn-google"
        onClick={onClick}
        disabled={busy}
      >
        {busy ? "ログイン中…" : "Googleでログイン"}
      </button>
      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
