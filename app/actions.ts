"use server";

// Server Actions: ブラウザのフォーム送信を、サーバー側の関数で直接受ける仕組み。
// ここでPrisma経由でDBに保存し、revalidatePathで画面を最新データに描き直す。

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-server";
import {
  DEFAULT_CHECK_LABELS,
  isMedium,
  isStatus,
} from "@/lib/constants";

/** タスクを新規追加する（チェックリスト5項目も一緒に作る） */
export async function createTask(formData: FormData) {
  await requireAuth(); // 未ログインでは操作させない（middlewareと二重に保護）
  const title = String(formData.get("title") ?? "").trim();
  const medium = String(formData.get("medium") ?? "NOTE");
  const status = String(formData.get("status") ?? "IDEA");
  const memo = String(formData.get("memo") ?? "").trim();
  if (!title || !isMedium(medium) || !isStatus(status)) return;

  await prisma.task.create({
    data: {
      title,
      medium,
      status,
      memo: memo || null,
      checkItems: {
        create: DEFAULT_CHECK_LABELS.map((label, i) => ({
          label,
          sortOrder: i,
        })),
      },
    },
  });
  revalidatePath("/");
}

/** ステータスを変更する（ネタ→下書き→確認待ち→投稿済み） */
export async function updateTaskStatus(formData: FormData) {
  await requireAuth(); // 未ログインでは操作させない（middlewareと二重に保護）
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !isStatus(status)) return;

  await prisma.task.update({
    where: { id },
    data: {
      status,
      // 投稿済みにした時刻を記録（戻したときは消す）
      publishedAt: status === "PUBLISHED" ? new Date() : null,
    },
  });
  revalidatePath("/");
}

/** タスクを削除する（チェック項目・閲覧数記録もCascadeで一緒に消える） */
export async function deleteTask(formData: FormData) {
  await requireAuth(); // 未ログインでは操作させない（middlewareと二重に保護）
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.task.delete({ where: { id } });
  revalidatePath("/");
}

/** チェック項目のON/OFFを切り替える */
export async function toggleCheckItem(formData: FormData) {
  await requireAuth(); // 未ログインでは操作させない（middlewareと二重に保護）
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const item = await prisma.checkItem.findUnique({ where: { id } });
  if (!item) return;
  await prisma.checkItem.update({
    where: { id },
    data: { done: !item.done },
  });
  revalidatePath("/");
}
