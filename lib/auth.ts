// 簡単なパスワード認証のコア（middlewareでも使えるようWeb Crypto APIのみ使用）。
//
// 仕組み:
//   1. ログイン画面で入力されたパスワードを、環境変数 APP_PASSWORD と照合する
//   2. 合っていたら「セッショントークン」を発行し、httpOnly cookieに入れる
//   3. トークンには AUTH_SECRET で署名（HMAC-SHA256）してあるので、
//      ブラウザ側で勝手に書き換えたり偽造したりできない
//   4. 以後のアクセスでは cookie の署名と有効期限を検証するだけ
//
// APP_PASSWORD / AUTH_SECRET が未設定（または .env.example のプレースホルダのまま）の
// 場合は「認証が設定されていない」扱いにして、ログイン自体を不可にする（安全側）。

export const SESSION_COOKIE = "nxm_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30日

const PLACEHOLDERS = new Set([
  "change-me-please",
  "change-me-to-a-long-random-string",
]);

function appPassword(): string | null {
  const v = process.env.APP_PASSWORD;
  if (!v || PLACEHOLDERS.has(v)) return null;
  return v;
}

function authSecret(): string | null {
  const v = process.env.AUTH_SECRET;
  if (!v || PLACEHOLDERS.has(v)) return null;
  return v;
}

/** APP_PASSWORD と AUTH_SECRET の両方が設定されているか */
export function isAuthConfigured(): boolean {
  return appPassword() !== null && authSecret() !== null;
}

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

/** 長さの違いで判定時間が変わらないよう、ハッシュ化してから全バイト比較する */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** 入力パスワードが APP_PASSWORD と一致するか */
export async function checkPassword(input: string): Promise<boolean> {
  const expected = appPassword();
  if (!expected || !input) return false;
  const [a, b] = await Promise.all([sha256(input), sha256(expected)]);
  return timingSafeEqual(a, b);
}

async function sign(payloadB64: string): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return base64UrlEncode(new Uint8Array(sig));
}

/** 署名付きセッショントークンを発行する（形式: payload.署名） */
export async function createSessionToken(
  subject?: { uid: string; email: string },
): Promise<string | null> {
  const payload = JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
    // Firebaseログイン時は uid/email も入れる（フェーズ2のユーザー分離の土台）
    ...(subject ? { uid: subject.uid, email: subject.email } : {}),
  });
  const payloadB64 = base64UrlEncode(encoder.encode(payload));
  const sig = await sign(payloadB64);
  return sig ? `${payloadB64}.${sig}` : null;
}

/** トークンの署名と有効期限を検証する */
export async function verifySessionToken(
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return false;

  const expectedSig = await sign(payloadB64);
  if (!expectedSig) return false;
  const [a, b] = await Promise.all([sha256(sig), sha256(expectedSig)]);
  if (!timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payloadB64)),
    ) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}
