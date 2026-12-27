// DBに保存する値と画面表示の対応表。
// SQLiteはenumを持てないため、medium/statusは文字列で保存し、ここで一元管理する。

export const MEDIUMS = [
  { value: "NOTE", label: "note", icon: "📝" },
  { value: "X", label: "X", icon: "𝕏" },
] as const;

export type MediumValue = (typeof MEDIUMS)[number]["value"];

export const STATUSES = [
  { value: "IDEA", label: "ネタ", icon: "💡", hint: "これから書く", badgeClass: "badge badge-idea" },
  { value: "DRAFT", label: "下書き", icon: "✏️", hint: "執筆中", badgeClass: "badge badge-draft" },
  { value: "REVIEW", label: "確認待ち", icon: "👀", hint: "あなたの確認待ち", badgeClass: "badge badge-review" },
  { value: "PUBLISHED", label: "投稿済み", icon: "🎉", hint: "公開済み", badgeClass: "badge badge-published" },
] as const;

export type StatusValue = (typeof STATUSES)[number]["value"];

export function isMedium(v: string): v is MediumValue {
  return MEDIUMS.some((m) => m.value === v);
}

export function isStatus(v: string): v is StatusValue {
  return STATUSES.some((s) => s.value === v);
}

// 新規タスクに自動で付く投稿前チェックリスト
export const DEFAULT_CHECK_LABELS = [
  "対象読者を決めた",
  "結論を一文で言える",
  "図解を用意した",
  "告知文を用意した",
  "ハッシュタグを付けた",
] as const;
