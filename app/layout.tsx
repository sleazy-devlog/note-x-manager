import type { Metadata } from "next";
import type { ReactNode } from "react";
import { isLoggedIn } from "@/lib/auth-server";
import { logout } from "./auth-actions";
import "./globals.css";

export const metadata: Metadata = {
  title: "note-x-manager",
  description: "noteとXの発信タスク・閲覧数を管理する個人開発アプリ",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const loggedIn = await isLoggedIn();
  return (
    <html lang="ja">
      <body>
        <header className="app-header">
          <span className="app-title">note-x-manager</span>
          <span className="app-subtitle">note・X発信タスク管理</span>
          {loggedIn && (
            <form action={logout} className="logout-form">
              <button type="submit" className="btn-ghost">
                ログアウト
              </button>
            </form>
          )}
        </header>
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}
